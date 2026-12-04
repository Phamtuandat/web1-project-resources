const authErrors = {
  invalid_credentials: 'The email or password is incorrect.',
  email_not_confirmed: 'This account is still pending. Contact the site administrator.',
  email_address_invalid: 'Enter a valid email address.',
  user_already_exists: 'An account already exists for this email. Sign in instead.',
  weak_password: 'Choose a stronger password.',
  over_request_rate_limit: 'Too many attempts. Try again later.',
  signup_disabled: 'Registration is currently unavailable.',
};

export function initAuth(auth, { document, location } = window) {
  const profileEditor = initProfileEditor(auth, document);
  const signup = document.getElementById('signup-form');
  const form = signup || document.getElementById('login-form');
  const showToast = document.defaultView.showToast;
  const logoutButtons = [];

  async function logout(focusTarget) {
    logoutButtons.forEach(button => { button.disabled = true; });
    try {
      const { error } = await auth.signOut({ scope: 'local' });
      if (error) throw error;
      showToast('success', 'You have signed out.');
      focusTarget.focus();
    } catch {
      showToast('error', 'Could not sign out. Try again.');
    } finally {
      logoutButtons.forEach(button => { button.disabled = false; });
    }
  }

  if (!form) {
    const loginLinks = [...document.querySelectorAll('header a[href="login.html"], footer a[href="login.html"]')];
    const registerLinks = document.querySelectorAll('header a[href="register.html"], footer a[href="register.html"]');
    for (const link of loginLinks) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = link.className + ' font-heading w-full text-left cursor-pointer';
      button.textContent = 'Logout';
      button.hidden = true;
      button.addEventListener('click', () => logout(link));
      link.after(button);
      logoutButtons.push(button);
    }
    registerLinks.forEach(link => link.addEventListener('click', event => {
      if (link.textContent === 'Profile') {
        event.preventDefault();
        profileEditor.open();
      }
    }));

    auth.onAuthStateChange((_event, session) => {
      profileEditor.setSession(session);
      for (const link of registerLinks) {
        link.href = session ? 'login.html' : 'register.html';
        link.textContent = session ? 'Profile' : 'Register';
      }
      loginLinks.forEach(link => { link.hidden = Boolean(session); });
      logoutButtons.forEach(button => { button.hidden = !session; });
    });
    return;
  }

  const submit = form.querySelector('button[type="submit"]');
  const profile = document.getElementById('profile-panel');
  const profileName = document.getElementById('profile-name');
  const profileEmail = document.getElementById('profile-email');
  const nameField = form.elements.namedItem('name');
  nameField?.addEventListener('input', () => nameField.setCustomValidity(''));

  const password = form.elements.password;
  const confirmation = form.elements.namedItem('confirm-password');
  function validateConfirmation() {
    confirmation?.setCustomValidity(confirmation.value === password.value ? '' : 'Passwords must match.');
  }
  if (confirmation) {
    password.addEventListener('input', validateConfirmation);
    confirmation.addEventListener('input', validateConfirmation);
  }

  const url = new URL(location.href);
  let returnUrl = new URL('blogs.html', url);
  if (document.referrer) {
    const previous = new URL(document.referrer);
    if (previous.origin === url.origin && !/\/(login|register)\.html$/.test(previous.pathname)) returnUrl = previous;
  }
  auth.onAuthStateChange((event, session) => {
    profileEditor.setSession(session);
    if (event === 'INITIAL_SESSION') submit.disabled = false;
    if (profile) {
      form.hidden = Boolean(session);
      profile.hidden = !session;
      document.getElementById('auth-heading').textContent = session ? 'Profile' : 'Sign in to your account';
      const name = session?.user.user_metadata?.name;
      profileName.textContent = typeof name === 'string' ? name.trim() : '';
      profileName.hidden = !profileName.textContent;
      profileEmail.textContent = session?.user.email ?? '';
    } else if (session && !submit.disabled) {
      location.replace(new URL('login.html', url));
    }
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled || form.hidden) return;

    const name = nameField?.value.trim();
    nameField?.setCustomValidity(name ? '' : 'Enter your name.');
    validateConfirmation();
    if (!form.reportValidity()) return;

    const credentials = {
      email: form.elements.email.value.trim(),
      password: password.value,
    };

    submit.disabled = true;
    try {
      const { data, error } = signup
        ? await auth.signUp({ ...credentials, options: { data: { name } } })
        : await auth.signInWithPassword(credentials);
      if (error) throw error;

      if (!data.session) {
        showToast('error', 'Could not start your session. Please try signing in.');
        return;
      }
      form.reset();
      location.replace(returnUrl);
    } catch (error) {
      showToast('error', authErrors[error.code] ?? (signup
        ? 'Could not create your account. Try again.'
        : 'Could not sign in. Try again.'));
    } finally {
      submit.disabled = false;
    }
  });

  const logoutButton = document.getElementById('profile-logout');
  if (logoutButton) {
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.textContent = 'Update Your Profile';
    edit.className = logoutButton.className;
    edit.addEventListener('click', () => profileEditor.open());
    logoutButton.before(edit);
    logoutButtons.push(logoutButton);
    logoutButton.addEventListener('click', () => logout(form.elements.email));
  }
}

function initProfileEditor(auth, document) {
  const dialog = document.createElement('dialog');
  dialog.className = 'profile-dialog';
  dialog.setAttribute('aria-labelledby', 'profile-editor-heading');
  dialog.innerHTML = `<form id="profile-form">
    <div class="flex items-center justify-between border-b border-default pb-4"><h2 id="profile-editor-heading" class="text-lg font-medium text-heading">Update Your Profile</h2><button type="button" id="profile-close" aria-label="Close modal">×</button></div>
    <label for="user-email">Your email</label>
    <input id="user-email" type="email" readonly>
    <label for="user-name">Your name</label>
    <input id="user-name" required maxlength="100" autocomplete="name">
    <p id="user-message" role="alert"></p>
    <div class="flex gap-4 mt-4"><button type="submit">Update</button><button type="button" id="profile-cancel">Cancel</button></div>
  </form>`;
  document.body.append(dialog);
  let session;
  let trigger;
  const form = dialog.querySelector('form');
  const name = dialog.querySelector('#user-name');
  const message = dialog.querySelector('#user-message');
  const close = () => { dialog.close(); trigger?.focus(); };
  dialog.querySelector('#profile-cancel').addEventListener('click', close);
  dialog.querySelector('#profile-close').addEventListener('click', close);
  dialog.addEventListener('click', event => { if (event.target === dialog) close(); });
  name.addEventListener('input', () => name.setCustomValidity(''));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const value = name.value.trim();
    name.setCustomValidity(value ? '' : 'Enter your name.');
    if (!session || !form.reportValidity()) return;
    const button = form.querySelector('[type="submit"]');
    if (button.disabled) return;
    button.disabled = true;
    message.textContent = '';
    try {
      const { error } = await auth.updateUser({ data: { name: value } });
      if (error) throw error;
      const display = document.getElementById('profile-name');
      if (display) { display.textContent = value; display.hidden = false; }
      close();
      document.defaultView.showToast('success', 'Your profile has been updated.');
    } catch {
      message.textContent = 'Could not update your profile. Try again.';
    } finally { button.disabled = false; }
  });
  return {
    setSession(value) { session = value; if (!session && dialog.open) close(); },
    open() {
      if (!session) return;
      trigger = document.activeElement;
      dialog.querySelector('#user-email').value = session.user.email ?? '';
      name.value = session.user.user_metadata?.name ?? '';
      message.textContent = '';
      dialog.showModal();
    },
  };
}
