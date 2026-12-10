/* ============================================================================
   Layered scroll hero — prototype only (openkeys.pro)
   ----------------------------------------------------------------------------
   One passive scroll listener, one requestAnimationFrame per frame, and only
   CSS custom properties are written. The CSS animates transform and opacity
   from those properties, so this works in Safari and Chrome (no library, no
   scroll-timeline support required).

   Geometry is measured once on load and on resize; the scroll handler never
   reads layout, so it cannot force a synchronous reflow while scrolling.

   Two independent jobs:
     1. photo polish — fade each hero photo in once it has decoded, so the
        CSS-drawn stage is what you see while the photos load (no layout shift,
        nothing goes blank if a photo never arrives).
     2. motion — the scroll choreography.

   With prefers-reduced-motion: reduce the scroll part does nothing at all and
   the CSS baseline stays: a composed still frame with headline, iPad on the
   keyboard, keyboard on the floor and badges visible. The same happens with
   JavaScript disabled.
   ========================================================================== */

(() => {
  'use strict';

  const root = document.documentElement;
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Runs in <head>, before <body> exists: flag the page so the first paint
     uses the scroll start state (and the photo fade) instead of flashing the
     still frame. */
  root.classList.add('js-polish');
  if (!motionQuery.matches) root.classList.add('js-motion');

  const PROPS = [
    '--bg-scale', '--bg-y',
    '--head-y', '--head-scale', '--head-op',
    '--kbd-y', '--kbd-op',
    '--pad-y', '--pad-scale', '--pad-op',
    '--fg-x', '--fg-y', '--fg-op',
    '--end-y', '--end-op'
  ];

  const clamp01 = (value) => (value < 0 ? 0 : value > 1 ? 1 : value);
  const range = (value, from, to) => clamp01((value - from) / (to - from));
  const ease = (t) => t * t * (3 - 2 * t);
  /* Devices enter quickly and settle (decelerating), like a lift. */
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  /* Photos: fade in on decode, in the order they arrive. */
  const polishPhotos = () => {
    const photos = document.querySelectorAll('#hero img[data-photo]');
    for (const img of photos) {
      if (img.complete && img.naturalWidth) {
        img.classList.add('is-ready');
      } else {
        img.addEventListener('load', () => img.classList.add('is-ready'), { once: true });
      }
    }
  };

  const init = () => {
    const hero = document.getElementById('hero');
    const stage = hero && hero.querySelector('.hero-stage');
    if (!hero || !stage) return;

    const style = hero.style;
    const smallScreen = () => window.innerWidth < 768;

    /* The still frame has to fill the viewport below the sticky header. */
    const header = document.querySelector('.site-header');
    if (header) root.style.setProperty('--hero-hdr', header.offsetHeight + 'px');

    let rafId = 0;
    let geo = null;
    let endVisible = false;

    const measure = () => {
      const rect = hero.getBoundingClientRect();
      geo = {
        top: rect.top + window.pageYOffset,
        travel: Math.max(1, hero.offsetHeight - stage.offsetHeight),
        height: window.innerHeight,
        width: window.innerWidth
      };
    };

    const render = () => {
      rafId = 0;
      if (!root.classList.contains('js-motion')) return;
      if (!geo) measure();

      /* 0 at the top of the hero, 1 when the stage has finished sticking. */
      const p = clamp01((window.pageYOffset - geo.top) / geo.travel);
      const h = geo.height;
      const w = geo.width;
      /* Mobile: same choreography, smaller travel. */
      const m = smallScreen() ? 0.55 : 1;

      /* bg stage: slowest, 1.10 → 1.0 scale-down from the floor line */
      const bg = ease(range(p, 0, 0.9));
      style.setProperty('--bg-scale', (1.10 - 0.10 * bg).toFixed(4));
      style.setProperty('--bg-y', '0px');

      /* headline: centred at 0, lifts and fades out by ~30% */
      const head = ease(range(p, 0, 0.3));
      style.setProperty('--head-op', (1 - head).toFixed(3));
      style.setProperty('--head-y', (-0.4 * h * head).toFixed(2) + 'px');
      style.setProperty('--head-scale', (1 - 0.06 * head).toFixed(4));

      /* keyboard: rises a little into place, keys landing on the floor */
      const kbd = easeOut(range(p, 0.06, 0.58));
      style.setProperty('--kbd-y', ((1 - kbd) * 0.1 * h * m).toFixed(2) + 'px');
      style.setProperty('--kbd-op', clamp01(range(p, 0.03, 0.24) * 1.4).toFixed(3));

      /* iPad: rises from below and settles on the music rest a little before
         the keyboard finishes, so it never sits in front of the keys */
      const pad = easeOut(range(p, 0.04, 0.5));
      style.setProperty('--pad-y', ((1 - pad) * 0.7 * h).toFixed(2) + 'px');
      style.setProperty('--pad-scale', (0.94 + 0.06 * pad).toFixed(4));
      style.setProperty('--pad-op', clamp01(range(p, 0.03, 0.2) * 1.4).toFixed(3));

      /* stage edges: fastest, slide outward and fade so the scene opens up */
      const fg = ease(range(p, 0, 0.75));
      style.setProperty('--fg-x', (fg * 0.14 * w * m).toFixed(2) + 'px');
      style.setProperty('--fg-y', (fg * 0.08 * h * m).toFixed(2) + 'px');
      style.setProperty('--fg-op', (1 - 0.45 * fg).toFixed(3));

      /* badges + line: fade in over the last fifth */
      const end = ease(range(p, 0.8, 1));
      style.setProperty('--end-op', end.toFixed(3));
      style.setProperty('--end-y', ((1 - end) * 22).toFixed(2) + 'px');

      const visible = end > 0.02;
      if (visible !== endVisible) {
        endVisible = visible;
        hero.classList.toggle('is-end', visible);
      }
    };

    const tick = () => {
      if (!rafId) rafId = requestAnimationFrame(render);
    };

    const onResize = () => {
      measure();
      tick();
    };

    const enable = () => {
      root.classList.add('js-motion');
      measure();
      render();
    };

    const disable = () => {
      root.classList.remove('js-motion');
      hero.classList.remove('is-end');
      endVisible = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      for (const name of PROPS) style.removeProperty(name);
      geo = null;
    };

    const sync = () => (motionQuery.matches ? disable() : enable());

    window.addEventListener('scroll', tick, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onResize);
    if (motionQuery.addEventListener) motionQuery.addEventListener('change', sync);
    else if (motionQuery.addListener) motionQuery.addListener(sync);

    if (motionQuery.matches) disable();
    else enable();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      polishPhotos();
      init();
    }, { once: true });
  } else {
    polishPhotos();
    init();
  }
})();
