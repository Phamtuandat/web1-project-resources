import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { JSDOM, ResourceLoader, VirtualConsole } from 'jsdom';
import { initAuth } from '../public/js/auth.js';
const root = resolve(import.meta.dirname, '..');
let server, base;
const windows = [];
before(async () => {
  server = spawn(process.execPath, ['src/server.mjs'], { cwd: root, env: { ...process.env, PORT: '0' }, stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((resolve, reject) => {
    server.stdout.on('data', chunk => { const match = /localhost:(\d+)/.exec(String(chunk)); if (match) { base = `http://127.0.0.1:${match[1]}`; resolve(); } });
    server.on('exit', code => reject(new Error(`Server exited: ${code}`)));
  });
});
after(async () => { windows.forEach(w => w.close()); server.kill(); await once(server, 'exit'); });
class Resources extends ResourceLoader {
  fetch(url, options) {
    if (!options.element && url.startsWith(base)) return super.fetch(url, options);
    if (url === 'https://flowbite.com/docs/flowbite.min.js') {
      const result = Promise.resolve(readFileSync(join(root, 'test/fixtures/flowbite.min.js'))); result.abort = () => {}; return result;
    }
    if (!url.startsWith(base) || !url.endsWith('.js') || url.endsWith('/map.js')) return null;
    return super.fetch(url, options);
  }
}
async function page(path) {
  const errors = [], console = new VirtualConsole();
  console.on('jsdomError', error => errors.push(error.message));
  const dom = await JSDOM.fromURL(base + path, {
    runScripts: 'dangerously', resources: new Resources(), pretendToBeVisual: true, virtualConsole: console,
    beforeParse(w) {
      w.fetch = () => { throw new Error('Static pages must not fetch data'); };
      w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    },
  });
  windows.push(dom.window);
  if (dom.window.document.readyState !== 'complete') await once(dom.window, 'load');
  assert.deepEqual(errors, [], path);
  return dom.window;
}
test('ten pages contain their content in source and all local resources resolve', async () => {
  const pages = readdirSync(join(root, 'public')).filter(f => f.endsWith('.html'));
  assert.equal(pages.length, 10);
  for (const name of pages) {
    const response = await fetch(`${base}/${name}`); assert.equal(response.status, 200);
    const source = await response.text();
    assert.ok(!/js\/(api|templates|helpers|pages)\//.test(source), name);
    assert.ok(!/handlebars\.min\.js|recaptcha\/enterprise/.test(source), name);
    assert.ok(!source.includes('preloader.gif'), name);
    const dom = new JSDOM(source, { url: `${base}/${name}` });
    if (['login.html', 'register.html'].includes(name)) assert.match(source, /import\('\.\/js\/23880218\.js'\)/, name);
    for (const el of dom.window.document.querySelectorAll('[src],link[href],a[href]')) {
      const ref = el.getAttribute('src') || el.getAttribute('href');
      if (!ref || /^(#|https?:|mailto:|tel:)/.test(ref)) continue;
      assert.equal((await fetch(new URL(ref, `${base}/${name}`), { method: 'HEAD' })).status, 200, `${name}: ${ref}`);
    }
    dom.window.close();
  }
  const source = readFileSync(join(root, 'public/index.html'), 'utf8');
  assert.ok(source.includes('products-template'));
  assert.equal((await fetch(base + '/data/content.json')).status, 404);
  assert.equal((await fetch(base + '/api/content')).status, 404);
});
function authPage(w, methods, initialSession = null) {
  let onSession;
  const redirects = [];
  initAuth({
    onAuthStateChange(callback) { onSession = callback; },
    ...methods,
  }, {
    document: w.document,
    location: { href: w.location.href, replace(url) { redirects.push(url.pathname); } },
  });
  onSession('INITIAL_SESSION', initialSession);
  return { redirects, onSession };
}

const session = { user: { email: 'Member@example.com', user_metadata: { name: 'Example Member' } } };
const password = 'ExamplePassword123';
const finishSubmit = () => new Promise(resolve => setImmediate(resolve));

test('registration validates the form and opens blogs with an active session', async () => {
  const w = await page('/register.html');
  const form = w.document.querySelector('#signup-form');
  const button = form.querySelector('button[type="submit"]');
  const calls = [];
  const { redirects, onSession } = authPage(w, {
    async signUp(credentials) {
      calls.push(credentials);
      onSession('SIGNED_IN', session);
      return { data: { session }, error: null };
    },
  });
  form.elements.email.value = session.user.email;
  form.elements.name.value = '   ';
  form.elements.password.value = password;
  const confirmation = form.elements.namedItem('confirm-password');
  confirmation.value = password;
  const terms = form.elements.namedItem('terms');
  terms.checked = true;
  button.click();
  assert.equal(form.elements.name.validationMessage, 'Enter your name.');
  assert.equal(calls.length, 0);

  form.elements.name.value = '  Example Member  ';
  form.elements.name.dispatchEvent(new w.Event('input'));
  confirmation.value = 'Different123';
  confirmation.dispatchEvent(new w.Event('input'));
  button.click();
  assert.equal(confirmation.validationMessage, 'Passwords must match.');
  assert.equal(calls.length, 0);

  confirmation.value = password;
  confirmation.dispatchEvent(new w.Event('input'));
  terms.checked = false;
  button.click();
  assert.ok(terms.validity.valueMissing);
  assert.equal(calls.length, 0);

  terms.checked = true;
  button.click();
  assert.equal(button.disabled, true);
  button.click();
  await finishSubmit();
  assert.deepEqual(calls, [{
    email: session.user.email,
    password,
    options: { data: { name: 'Example Member' } },
  }]);
  assert.equal(form.elements.password.value, '');
  assert.equal(confirmation.value, '');
  assert.deepEqual(redirects, ['/blogs.html']);
});

test('login reports errors and redirects to blogs after a successful retry', async () => {
  const w = await page('/login.html');
  const doc = w.document;
  const form = doc.getElementById('login-form');
  const button = form.querySelector('button[type="submit"]');
  let firstAttempt = true;
  const { redirects, onSession } = authPage(w, {
    async signInWithPassword(credentials) {
      assert.deepEqual(credentials, { email: session.user.email, password });
      if (firstAttempt) {
        firstAttempt = false;
        return { error: { code: 'invalid_credentials' } };
      }
      onSession('SIGNED_IN', session);
      return { data: { session }, error: null };
    },
  });
  form.elements.email.value = session.user.email;
  form.elements.password.value = password;
  button.click();
  await finishSubmit();
  assert.match(doc.querySelector('#toast-danger:not(.hidden) .toast-message').textContent, /incorrect/);
  assert.equal(button.disabled, false);
  button.click();
  await finishSubmit();
  assert.deepEqual(redirects, ['/blogs.html']);
  assert.equal(form.elements.password.value, '');
});

test('existing sessions show Profile and Logout in the original menu slots', async () => {
  const home = await page('/');
  const loginLinks = [...home.document.querySelectorAll('header a[href="login.html"], footer a[href="login.html"]')];
  const registerLinks = [...home.document.querySelectorAll('header a[href="register.html"], footer a[href="register.html"]')];
  assert.equal(loginLinks.length, 2);
  assert.equal(registerLinks.length, 2);

  const homeAuth = authPage(home, {
    async signOut(options) {
      assert.deepEqual(options, { scope: 'local' });
      homeAuth.onSession('SIGNED_OUT', null);
      return { error: null };
    },
  }, session);
  const logoutButtons = loginLinks.map(link => link.nextElementSibling);
  assert.ok(registerLinks.every(link => link.textContent === 'Profile' && link.getAttribute('href') === 'login.html'));
  assert.ok(loginLinks.every(link => link.hidden));
  assert.ok(logoutButtons.every(button => button.textContent === 'Logout' && !button.hidden));
  logoutButtons[0].click();
  await finishSubmit();
  assert.ok(registerLinks.every(link => link.textContent === 'Register' && link.getAttribute('href') === 'register.html'));
  assert.ok(loginLinks.every(link => !link.hidden && link.textContent === 'Login'));
  assert.ok(logoutButtons.every(button => button.hidden));
  assert.equal(home.document.activeElement, loginLinks[0]);
});

test('the Profile view displays the name and email and can log out', async () => {
  const w = await page('/login.html');
  const doc = w.document;
  const { onSession } = authPage(w, {
    async signOut(options) {
      assert.deepEqual(options, { scope: 'local' });
      onSession('SIGNED_OUT', null);
      return { error: null };
    },
  }, session);
  assert.equal(doc.getElementById('auth-heading').textContent, 'Profile');
  assert.equal(doc.getElementById('profile-panel').hidden, false);
  assert.equal(doc.getElementById('profile-name').textContent, session.user.user_metadata.name);
  assert.equal(doc.getElementById('profile-email').textContent, session.user.email);
  assert.equal(doc.getElementById('login-form').hidden, true);
  doc.getElementById('profile-logout').click();
  await finishSubmit();
  assert.equal(doc.getElementById('profile-panel').hidden, true);
  assert.equal(doc.getElementById('auth-heading').textContent, 'Sign in to your account');
  assert.equal(doc.getElementById('login-form').hidden, false);
  assert.match(doc.querySelector('#toast-success:not(.hidden) .toast-message').textContent, /signed out/);
});
test('menu, carousel and toast are interactive', async () => {
  const w = await page('/'), doc = w.document;
  const button = doc.querySelector('[data-collapse-toggle]'), previous = button.getAttribute('aria-expanded');
  button.click(); assert.notEqual(button.getAttribute('aria-expanded'), previous);
  const active = () => doc.querySelector('[data-carousel-slide-to][aria-current="true"]').dataset.carouselSlideTo;
  const initial = active(); doc.querySelector('[data-carousel-next]').click(); assert.notEqual(active(), initial);
  w.showToast('error', '<b>Plain text</b>', 0); assert.equal(doc.querySelector('#toast-danger .toast-message').textContent, '<b>Plain text</b>');
  doc.querySelector('#toast-danger button').click(); assert.ok(doc.getElementById('toast-danger').classList.contains('hidden'));
  w.close();
});

test('toast closes success automatically and keeps warnings and errors until dismissed', async () => {
  const w = await page('/');
  const success = w.document.getElementById('toast-success');
  const danger = w.document.getElementById('toast-danger');

  w.showToast('success', 'Saved', 20);
  assert.equal(success.classList.contains('hidden'), false);
  await new Promise(resolve => setTimeout(resolve, 60));
  assert.equal(success.classList.contains('hidden'), true);

  w.showToast('success', 'Saved again', 1000);
  success.querySelector('button').click();
  assert.equal(success.classList.contains('hidden'), true);

  w.showToast('warning', 'Warning', 20);
  w.showToast('error', 'Error', 20);
  await new Promise(resolve => setTimeout(resolve, 60));
  assert.equal(danger.classList.contains('hidden'), false);
  assert.equal(danger.querySelector('.toast-message').textContent, 'Warning');
  danger.querySelector('button').click();
  assert.equal(danger.querySelector('.toast-message').textContent, 'Error');
  await new Promise(resolve => setTimeout(resolve, 60));
  assert.equal(danger.classList.contains('hidden'), false);
  danger.querySelector('button').click();
  assert.equal(danger.classList.contains('hidden'), true);
  w.close();
});

test('Profile opens from the menu and saves the name, with retry after an error', async () => {
  const w = await page('/index.html');
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  w.HTMLDialogElement.prototype.close = function () { this.open = false; };
  const calls = [];
  authPage(w, {
    async updateUser(payload) {
      calls.push(payload);
      return { error: calls.length === 1 ? new Error('offline') : null };
    },
  }, session);
  const profileLink = [...w.document.querySelectorAll('header a')].find(a => a.textContent === 'Profile');
  profileLink.click();
  const dialog = w.document.querySelector('.profile-dialog');
  assert.equal(dialog.open, true);
  assert.equal(dialog.querySelector('#user-email').value, session.user.email);
  const name = dialog.querySelector('#user-name');
  assert.equal(name.value, 'Example Member');
  name.value = '  Updated Member  ';
  const button = dialog.querySelector('[type="submit"]');
  button.click();
  await finishSubmit();
  assert.equal(dialog.open, true);
  assert.match(dialog.querySelector('[role="alert"]').textContent, /Could not update/);
  assert.equal(button.disabled, false);
  button.click();
  await finishSubmit();
  assert.deepEqual(calls[1], { data: { name: 'Updated Member' } });
  assert.equal(dialog.open, false);
});

test('login returns to a same-site article and ignores an external referrer', async () => {
  for (const [referrer, expected] of [[base + '/blog-details.html?id=35', '/blog-details.html'], ['https://example.invalid/', '/blogs.html']]) {
    const w = await page('/login.html');
    Object.defineProperty(w.document, 'referrer', { value: referrer });
    const { redirects } = authPage(w, { async signInWithPassword() { return { data: { session }, error: null }; } });
    const form = w.document.querySelector('#login-form');
    form.elements.email.value = session.user.email;
    form.elements.password.value = password;
    form.querySelector('[type="submit"]').click();
    await finishSubmit();
    assert.deepEqual(redirects, [expected]);
  }
});

test('blog navigation keeps category and keyword in pagination', async () => {
  const w = await page('/blogs.html?category=31&keyword=coffee&page=2');
  const views = {};
  let options;
  w.fetchBlogPage = async value => {
    options = value;
    return { categories: [{ id: 31, type: 'blogs', name: 'Coffee' }], information: [{ id: 4 }, { id: 3 }], page: 2, total: 3 };
  };
  w.renderView = (_template, element, data) => { views[element] = data; };
  const script = [...w.document.querySelectorAll('script[type="module"]')].find(s => s.textContent.includes('fetchBlogPage')).textContent;
  w.eval(script.replace(/^import .*;$/m, ''));
  await finishSubmit();
  assert.equal(options.category, '31');
  assert.equal(options.keyword, 'coffee');
  assert.equal(options.page, '2');
  assert.deepEqual(Array.from(views.blogs.items, i => i.id), [4, 3]);
  for (const item of views.pagination.items) {
    const url = new URL(item.url, base);
    assert.equal(url.searchParams.get('category'), '31');
    assert.equal(url.searchParams.get('keyword'), 'coffee');
  }
  assert.ok(views.pagination.items.some(item => item.number === 'Previous'));
  assert.ok(views.pagination.items.some(item => item.number === 'Next'));
});
