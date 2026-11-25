(() => {
  const dialog = document.querySelector('.ad-dialog');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const image = dialog.querySelector('img');
  const title = dialog.querySelector('.ad-dialog-title');
  let previous;
  document.querySelectorAll('[data-ad-full]').forEach(button => {
    button.addEventListener('click', () => {
      previous = button;
      image.src = button.dataset.adFull;
      image.alt = button.dataset.adTitle;
      title.textContent = button.dataset.adTitle;
      dialog.showModal();
      document.documentElement.classList.add('ad-view-open');
      dialog.querySelector('.ad-dialog-scroll').scrollTo(0, 0);
    });
  });
  dialog.querySelector('.ad-dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('ad-view-open');
    previous?.focus({ preventScroll: true });
  });
})();
