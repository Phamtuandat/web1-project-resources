let toastTimer;
let activeToast = null;
const toastQueue = [];

function hideToast() {
  clearTimeout(toastTimer);
  if (activeToast) activeToast.classList.add('hidden');
  activeToast = null;
  showNextToast();
}

function showNextToast() {
  if (activeToast || !toastQueue.length) return;
  const { type, message, duration } = toastQueue.shift();
  const toast = document.getElementById(type === 'success' ? 'toast-success' : 'toast-danger');
  if (!toast) return;
  activeToast = toast;
  toast.querySelector('.toast-message').textContent = message;
  toast.classList.remove('hidden');
  if (type === 'success' && duration > 0) toastTimer = setTimeout(hideToast, duration);
}

function showToast(type, message, duration = 4000) {
  toastQueue.push({ type, message, duration });
  showNextToast();
}
document.querySelectorAll('#toast-success button, #toast-danger button').forEach(button => {
  button.addEventListener('click', hideToast);
});
