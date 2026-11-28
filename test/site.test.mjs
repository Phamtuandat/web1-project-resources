import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { JSDOM, ResourceLoader, VirtualConsole } from 'jsdom';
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
    if (['login.html', 'register.html'].includes(name)) assert.equal(dom.window.document.querySelectorAll('script[type="module"][src="js/23880218.js"]').length, 1, name);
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
test('forms remain preview-only and password confirmation validates', async () => {
  for (const [path, selector] of [['/login.html', '#login-form'], ['/register.html', '#signup-form']]) {
    const w = await page(path), form = w.document.querySelector(selector);
    assert.ok(form, path);
    const event = new w.Event('submit', { bubbles: true, cancelable: true }); form.dispatchEvent(event);
    assert.ok(event.defaultPrevented, path);
    assert.match(w.document.querySelector('#toast-danger .toast-message').textContent, /Static preview/);
    assert.equal(w.localStorage.length, 0); assert.equal(w.sessionStorage.length, 0);
    if (path === '/register.html') {
      w.document.getElementById('password').value = 'ExamplePassword123';
      const confirm = w.document.getElementById('confirm-password'); confirm.value = 'Different123'; confirm.dispatchEvent(new w.Event('input'));
      assert.ok(confirm.validity.customError);
      confirm.value = 'ExamplePassword123'; confirm.dispatchEvent(new w.Event('input')); assert.ok(!confirm.validity.customError);
    }
    w.close();
  }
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
