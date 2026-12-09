'use strict';

const storeLink = document.querySelector('[data-stores]');
const menuButton = document.querySelector('[data-menu]');
const storeSheet = document.querySelector('.store-sheet');
const menuSheet = document.querySelector('.menu-sheet');

if (storeLink && storeSheet && typeof storeSheet.showModal === 'function') {
  storeLink.setAttribute('aria-haspopup', 'dialog');
  storeLink.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    storeSheet.showModal();
  });
  storeSheet.addEventListener('close', () => storeLink.focus());
}

if (menuButton && menuSheet && typeof menuSheet.showModal === 'function') {
  menuButton.hidden = false;
  menuButton.addEventListener('click', () => menuSheet.showModal());
  menuSheet.addEventListener('close', () => menuButton.focus());
  menuSheet.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => menuSheet.close());
  });
  matchMedia('(min-width: 768px)').addEventListener('change', event => {
    if (event.matches && menuSheet.open) menuSheet.close();
  });
}
