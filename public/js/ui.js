// Shared navigation and form interactions.
const pageName = location.pathname.split('/').pop() || 'index.html';

document.querySelectorAll('header a, footer a').forEach(link => {
  if (link.getAttribute('href') === pageName || (pageName === 'blog-details.html' && link.getAttribute('href') === 'blogs.html')) {
    link.classList.add('active'); link.setAttribute('aria-current', 'page');
  }
});
// Remaining forms demonstrate layout and validation.
document.querySelectorAll('form').forEach(form => {
  if (/search\.html$/.test(form.getAttribute('action') || '')) return;
  if (['subscribe-form', 'contact-form', 'form-add-comment'].includes(form.id)) {
    form.addEventListener('submit', event => event.preventDefault());
    return;
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    showToast('info', 'Static preview: this form is not connected yet. Nothing has been submitted.');
  });
});
const password = document.getElementById('password');
const confirmPassword = document.getElementById('confirm-password');
if (password && confirmPassword) {
  const validate = () => confirmPassword.setCustomValidity(password.value === confirmPassword.value ? '' : 'Passwords must match!');
  password.addEventListener('input', validate); confirmPassword.addEventListener('input', validate);
}
document.getElementById('products')?.addEventListener('mouseover', event => {
  if (event.target.tagName === 'IMG') { event.target.dataset.originalSrc ||= event.target.getAttribute('src'); event.target.src = event.target.dataset.originalSrc.replace(/\.png$/, '-active.png'); }
});
document.getElementById('products')?.addEventListener('mouseout', event => {
  if (event.target.dataset.originalSrc) event.target.src = event.target.dataset.originalSrc;
});
