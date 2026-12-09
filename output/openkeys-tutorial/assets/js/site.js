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

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (!reducedMotion.matches && entry.boundingClientRect.top > 100) entry.target.classList.add('entering');
      observer.unobserve(entry.target);
    }
  }, { threshold: .25 });
  document.querySelectorAll('.chapter-block:not(#hero) .chapter-headline').forEach(heading => observer.observe(heading));
}

for (const carousel of document.querySelectorAll('.carousel')) {
  const track = carousel.querySelector('.carousel-track');
  const slides = [...track.children];
  const controls = carousel.querySelector('.carousel-controls');
  const pause = controls.querySelector('[data-pause]');
  let index = 0;
  let paused = false;
  let visible = false;
  let timer;

  function syncPlayback() {
    clearInterval(timer);
    pause.hidden = reducedMotion.matches;
    pause.textContent = paused ? 'Play' : 'Pause';
    if (visible && !document.hidden && !reducedMotion.matches && !paused &&
        !carousel.matches(':focus-within, :hover')) timer = setInterval(() => go(index + 1), 6500);
  }
  function go(next) {
    index = (next + slides.length) % slides.length;
    track.scrollTo({ left: slides[index].offsetLeft - slides[0].offsetLeft,
      behavior: 'auto' });
    updateDots();
  }
  function updateDots() {
    dots.forEach((dot, number) => dot.setAttribute('aria-current', String(number === index)));
  }
  const dots = slides.map((slide, number) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('aria-label', slide.querySelector('figcaption').textContent);
    dot.addEventListener('click', () => go(number));
    controls.querySelector('.carousel-dots').append(dot);
    return dot;
  });
  track.addEventListener('scroll', () => {
    const offset = slides[0].offsetLeft;
    const rightEdge = track.scrollWidth - track.clientWidth;
    if (track.scrollLeft >= rightEdge - 2) index = slides.length - 1;
    else index = slides.reduce((closest, slide, number) =>
      Math.abs(slide.offsetLeft - offset - track.scrollLeft) <
      Math.abs(slides[closest].offsetLeft - offset - track.scrollLeft) ? number : closest, 0);
    updateDots();
  }, { passive: true });
  controls.querySelector('[data-prev]').addEventListener('click', () => go(index - 1));
  controls.querySelector('[data-next]').addEventListener('click', () => go(index + 1));
  pause.addEventListener('click', () => { paused = !paused; syncPlayback(); });
  for (const event of ['focusin', 'focusout', 'mouseenter', 'mouseleave']) {
    carousel.addEventListener(event, () => requestAnimationFrame(syncPlayback));
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; syncPlayback(); },
      { threshold: .35 }).observe(carousel);
  }
  reducedMotion.addEventListener('change', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);
  updateDots();
  controls.hidden = false;
  syncPlayback();
}

const nativePreviews = [...document.querySelectorAll('.tile audio[data-preview]')];
nativePreviews.forEach(audio => audio.addEventListener('play', () => {
  nativePreviews.forEach(other => { if (other !== audio) other.pause(); });
}));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) nativePreviews.forEach(audio => { audio.pause(); });
});
