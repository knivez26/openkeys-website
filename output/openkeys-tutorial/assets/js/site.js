'use strict';

const storeLink = document.querySelector('[data-stores]');
const menuButton = document.querySelector('[data-menu]');
const storeSheet = document.querySelector('.store-sheet');
const menuSheet = document.querySelector('.menu-sheet');

for (const sheet of [storeSheet, menuSheet]) {
  sheet?.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const controls = [...sheet.querySelectorAll('button:not([disabled]), a[href]')];
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
}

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
(() => {
  const section = document.querySelector('#signature-collections');
  if (!section) return;
  const chapters = [...section.querySelectorAll('[data-collection]')];
  const players = chapters.map(chapter => chapter.querySelector('[data-preview]'));
  let playRequest = 0;
  const time = value => Number.isFinite(value) ? `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, '0')}` : '--:--';

  chapters.forEach(chapter => {
    const names = { darchrow: 'Darchrow', zero: 'Zero', glass: 'Glass & Reverse Glass' };
    const name = names[chapter.dataset.collection];
    const audio = chapter.querySelector('[data-preview]');
    const controls = chapter.querySelector('.preview-controls');
    const play = chapter.querySelector('[data-play]');
    const label = chapter.querySelector('[data-play-label]');
    const icon = chapter.querySelector('[data-play-icon]');
    const seek = chapter.querySelector('[data-preview-seek]');
    const clock = chapter.querySelector('[data-preview-time]');
    const status = chapter.querySelector('[data-preview-status]');
    let loading = false;

    function update() {
      const playing = !audio.paused && !audio.ended;
      play.setAttribute('aria-pressed', String(playing));
      play.setAttribute('aria-busy', String(loading));
      play.setAttribute('aria-label', `${playing ? 'Pause' : 'Play'} ${name} preview`);
      icon.textContent = playing ? 'Ⅱ' : '▶';
      label.textContent = playing ? `Pause ${name}` : `Listen to ${name}`;
      const ready = Number.isFinite(audio.duration) && audio.duration > 0;
      seek.disabled = !ready;
      seek.value = ready ? Math.min(100, audio.currentTime / audio.duration * 100) : 0;
      clock.textContent = `${time(audio.currentTime)} / ${ready ? time(audio.duration) : '--:--'}`;
    }

    play.addEventListener('click', async () => {
      if (!audio.paused) {
        playRequest++;
        loading = false;
        audio.pause();
        status.textContent = 'Preview paused.';
        update();
        return;
      }
      const request = ++playRequest;
      players.forEach(other => { if (other !== audio) other.pause(); });
      loading = true;
      status.textContent = 'Loading preview…';
      update();
      try {
        if (audio.error) audio.load();
        await audio.play();
        if (request !== playRequest) { audio.pause(); return; }
        status.textContent = 'Playing collection preview.';
      } catch (error) {
        if (request === playRequest && error.name !== 'AbortError') {
          status.textContent = 'Preview could not play. Check your connection and tap Listen to retry.';
        }
      } finally {
        loading = false;
        update();
      }
    });

    ['loadedmetadata', 'durationchange', 'timeupdate'].forEach(event => audio.addEventListener(event, update));
    audio.addEventListener('playing', () => { loading = false; status.textContent = 'Playing collection preview.'; update(); });
    audio.addEventListener('pause', () => { loading = false; if (!audio.error && !audio.ended) status.textContent = 'Preview paused.'; update(); });
    audio.addEventListener('ended', () => { loading = false; status.textContent = 'Preview finished.'; update(); });
    audio.addEventListener('waiting', () => { loading = true; status.textContent = 'Buffering preview…'; update(); });
    audio.addEventListener('error', () => {
      loading = false;
      status.textContent = 'Preview could not load. Check your connection and tap Listen to retry.';
      update();
    });
    seek.addEventListener('input', () => {
      if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
      try { audio.currentTime = audio.duration * Number(seek.value) / 100; }
      catch { status.textContent = 'This preview is not ready to seek yet.'; }
      update();
    });
    // Hide the working native fallback only after custom controls are wired.
    audio.hidden = true;
    controls.hidden = false;
    update();

    const catalog = chapter.querySelector('[data-catalog]');
    const searchPanel = chapter.querySelector('.catalog-search');
    const search = chapter.querySelector('[data-catalog-search]');
    const entries = [...chapter.querySelectorAll('[data-catalog-entry]')];
    const count = chapter.querySelector('[data-catalog-count]');
    const empty = chapter.querySelector('[data-catalog-empty]');
    const close = chapter.querySelector('[data-catalog-close]');
    const normalize = value => value.normalize('NFKD').toLowerCase();
    const titles = entries.map(entry => normalize(entry.querySelector('.catalog-sound').textContent));
    function filter() {
      const terms = normalize(search.value.trim()).split(/\s+/).filter(Boolean);
      let visible = 0;
      entries.forEach((entry, index) => {
        entry.hidden = !terms.every(term => titles[index].includes(term));
        if (!entry.hidden) visible++;
      });
      count.textContent = `${visible} of ${entries.length} instruments`;
      empty.hidden = visible !== 0;
    }
    function closeCatalog() {
      catalog.open = false;
      catalog.querySelector('summary').focus();
    }
    search.addEventListener('input', filter);
    chapter.querySelector('[data-catalog-reset]').addEventListener('click', () => { search.value = ''; filter(); search.focus(); });
    close.addEventListener('click', closeCatalog);
    catalog.addEventListener('keydown', event => {
      if (event.key === 'Escape' && catalog.open) { event.preventDefault(); closeCatalog(); }
    });
    close.hidden = false;
    searchPanel.hidden = false;
  });

  function stopAll() {
    playRequest++;
    players.forEach(audio => {
      audio.pause();
      if (audio.readyState > 0) audio.currentTime = 0;
    });
  }
  addEventListener('pagehide', stopAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopAll(); });
})();

const artworkLinks = [...document.querySelectorAll('[data-artwork]')];
if (artworkLinks.length && typeof HTMLDialogElement !== 'undefined') {
  const dialog = document.createElement('dialog');
  dialog.className = 'artwork-dialog';
  dialog.setAttribute('aria-label', 'OpenKeys feature image');
  const form = document.createElement('form');
  form.method = 'dialog';
  const close = document.createElement('button');
  close.textContent = 'Close image';
  form.append(close);
  const image = document.createElement('img');
  dialog.append(form, image);
  document.body.append(dialog);
  let opener;
  artworkLinks.forEach(link => link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    opener = link;
    const thumbnail = link.querySelector('img');
    image.alt = thumbnail.alt;
    image.width = thumbnail.width;
    image.height = thumbnail.height;
    image.src = link.href;
    dialog.showModal();
  }));
  dialog.addEventListener('close', () => opener.focus());
}

if (document.body.classList.contains('guide-page')) {
  document.body.classList.add('enhanced');
  const params = new URLSearchParams(location.search);
  const version = params.get('version');
  if (version) document.querySelectorAll('[data-app-version]').forEach(el => { el.textContent = `OpenKeys v${version}`; });
  if (params.get('layout') === 'tablet') {
    document.body.classList.add('tablet-mode');
    document.querySelectorAll('img[data-tablet-src]').forEach(img => {
      img.removeAttribute('srcset');
      img.removeAttribute('sizes');
      img.src = img.dataset.tabletSrc;
      img.width = Number(img.dataset.tabletWidth);
      img.height = Number(img.dataset.tabletHeight);
      img.alt = img.alt.replace('phone', 'tablet');
    });
  }
  const sidebar = document.querySelector('.sidebar');
  const toggle = document.querySelector('.menu-btn');
  const search = sidebar.querySelector('.search');
  const links = [...sidebar.querySelectorAll('.toc a')];
  const chapters = links.map(link => document.querySelector(link.hash));
  const narrowGuide = matchMedia('(max-width: 810px)');
  toggle.setAttribute('aria-expanded', 'false');

  function showChapters(open) {
    sidebar.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (open) search.focus();
  }
  toggle.addEventListener('click', event => {
    event.preventDefault();
    showChapters(!sidebar.classList.contains('open'));
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && narrowGuide.matches && sidebar.classList.contains('open')) {
      showChapters(false);
      toggle.focus();
    }
  });
  search.addEventListener('input', () => {
    const query = search.value.trim().toLowerCase();
    links.forEach(link => { link.hidden = !link.textContent.toLowerCase().includes(query); });
  });
  links.forEach((link, index) => link.addEventListener('click', () => {
    if (!narrowGuide.matches) return;
    showChapters(false);
    chapters[index].tabIndex = -1;
    chapters[index].focus({ preventScroll: true });
  }));
  function markChapter() {
    let index = 0;
    chapters.forEach((section, next) => { if (section.getBoundingClientRect().top < 160) index = next; });
    links.forEach((link, next) => {
      if (next === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  addEventListener('scroll', markChapter, { passive: true });
  markChapter();
  document.querySelector('[data-text]').addEventListener('click', () => {
    const size = parseFloat(getComputedStyle(document.documentElement).fontSize);
    document.documentElement.style.fontSize = (size >= 20 ? 16 : size + 1) + 'px';
  });
  const courseSteps=[...document.querySelectorAll('[data-course-step]')];
  const courseStatus=document.querySelector('[data-course-status]');
  const courseMeter=document.querySelector('[data-course-meter]');
  const courseFinish=document.querySelector('[data-course-finish]');
  const courseKey='openkeys-first-performance-v1';
  function readCourse() {
    try {
      const saved = JSON.parse(localStorage.getItem(courseKey) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }
  const saveCourse=()=>{try{localStorage.setItem(courseKey,JSON.stringify(courseSteps.map(step=>step.checked)))}catch{}};
  const renderCourse=()=>{
    const complete=courseSteps.filter(step=>step.checked).length;
    const total=courseSteps.length;
    if(courseStatus)courseStatus.textContent=complete===total?'Course complete':`${complete} of ${total} complete`;
    if (courseMeter) { courseMeter.max = total; courseMeter.value = complete; }
    if(courseFinish)courseFinish.hidden=complete!==total;
  };
  const savedCourse=readCourse();
  courseSteps.forEach((step,index)=>{
    step.checked=Boolean(savedCourse[index]);
    step.addEventListener('change',()=>{saveCourse();renderCourse()});
  });
  document.querySelector('.course-reset')?.addEventListener('click',()=>{
    courseSteps.forEach(step=>{step.checked=false});
    saveCourse();renderCourse();
  });
  renderCourse();
}
