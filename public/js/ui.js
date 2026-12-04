// Shared navigation and form interactions.
const pageName = location.pathname.split('/').pop() || 'index.html';

document.querySelectorAll('header a, footer a').forEach(link => {
  if (link.getAttribute('href') === pageName || (pageName === 'blog-details.html' && link.getAttribute('href') === 'blogs.html')) {
    link.classList.add('active'); link.setAttribute('aria-current', 'page');
  }
});
// JavaScript handles these forms without submitting to the static server.
document.querySelectorAll('#subscribe-form, #contact-form, #form-add-comment').forEach(form => {
  form.addEventListener('submit', event => event.preventDefault());
});
document.getElementById('products')?.addEventListener('mouseover', event => {
  if (event.target.tagName === 'IMG') { event.target.dataset.originalSrc ||= event.target.getAttribute('src'); event.target.src = event.target.dataset.originalSrc.replace(/\.png$/, '-active.png'); }
});
document.getElementById('products')?.addEventListener('mouseout', event => {
  if (event.target.dataset.originalSrc) event.target.src = event.target.dataset.originalSrc;
});
