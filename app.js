const root = document.documentElement;
const toggle = document.querySelector('.theme-toggle');
const themeMeta = document.querySelector('meta[name="theme-color"]');
const signature = document.querySelector('[data-signature-light]');
const topJumpLinks = document.querySelectorAll('a[href="#top"]');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let signatureRun = 0;

function syncSignature(theme) {
  if (!signature) return;

  const dark = theme === 'dark';
  const source = reducedMotion.matches
    ? signature.dataset[dark ? 'signatureDarkStill' : 'signatureLightStill']
    : signature.dataset[dark ? 'signatureDark' : 'signatureLight'];
  const displaySource = reducedMotion.matches
    ? source
    : `${source}?play=${Date.now().toString(36)}-${++signatureRun}`;

  if (source && signature.getAttribute('src') !== displaySource) signature.src = displaySource;
}

function setTheme(theme) {
  root.dataset.theme = theme;
  const dark = theme === 'dark';
  toggle.setAttribute('aria-pressed', String(dark));
  toggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  themeMeta.setAttribute('content', dark ? '#111317' : '#ffffff');
  syncSignature(theme);
}

const savedTheme = localStorage.getItem('nick-sykes-theme');
const preferredTheme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
setTheme(savedTheme || preferredTheme);

reducedMotion.addEventListener('change', () => syncSignature(root.dataset.theme));

topJumpLinks.forEach((link) => {
  link.addEventListener('click', () => {
    requestAnimationFrame(() => syncSignature(root.dataset.theme));
  });
});

toggle.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(next);
  localStorage.setItem('nick-sykes-theme', next);
});

document.querySelectorAll('[data-year]').forEach((year) => {
  year.textContent = new Date().getFullYear();
});

const heroTitle = document.querySelector('#hero-title');
const stackedHero = matchMedia('(max-width: 900px)');

function syncHeroPortrait() {
  if (!heroTitle || stackedHero.matches) {
    root.style.removeProperty('--hero-title-height');
    return;
  }

  root.style.setProperty('--hero-title-height', `${Math.ceil(heroTitle.getBoundingClientRect().height)}px`);
}

if (heroTitle && 'ResizeObserver' in window) {
  new ResizeObserver(syncHeroPortrait).observe(heroTitle);
}

stackedHero.addEventListener('change', syncHeroPortrait);
document.fonts?.ready.then(syncHeroPortrait);
syncHeroPortrait();

const sectionLinks = [...document.querySelectorAll('.site-header a[href^="#"], .mobile-section-nav a[href^="#"]')];
const sections = [...document.querySelectorAll('main > section[id]')];

function updateActiveSection() {
  const marker = window.scrollY + document.querySelector('.site-header').offsetHeight + Math.min(window.innerHeight * 0.22, 170);
  let activeSection = sections[0];

  sections.forEach((section) => {
    if (section.offsetTop <= marker) activeSection = section;
  });

  sectionLinks.forEach((link) => {
    const active = link.hash === `#${activeSection.id}`;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

addEventListener('scroll', updateActiveSection, { passive: true });
addEventListener('resize', updateActiveSection);
updateActiveSection();

const portfolioListLimit = 10;

document.querySelectorAll('[data-collapsible-list]').forEach((list, listIndex) => {
  const items = [...list.querySelectorAll(':scope > [role="listitem"]')];

  if (items.length <= portfolioListLimit) return;

  const hiddenItems = items.slice(portfolioListLimit);
  const listId = list.id || `portfolio-list-${listIndex + 1}`;
  list.id = listId;

  hiddenItems.forEach((item) => {
    item.hidden = true;
  });

  const moreButton = document.createElement('button');
  moreButton.className = 'index-more';
  moreButton.type = 'button';
  moreButton.setAttribute('aria-controls', listId);
  moreButton.setAttribute('aria-expanded', 'false');
  const moreLabel = list.dataset.moreLabel || 'More';
  const fewerLabel = moreLabel.replace(/^More\b/i, 'Fewer');

  function renderListToggle(expanded) {
    moreButton.setAttribute('aria-expanded', String(expanded));
    moreButton.innerHTML = `<i class="material-symbols-outlined" aria-hidden="true">${expanded ? 'keyboard_double_arrow_up' : 'keyboard_double_arrow_down'}</i><span>${expanded ? fewerLabel : moreLabel}</span>`;
  }

  renderListToggle(false);

  moreButton.addEventListener('click', () => {
    const expanded = moreButton.getAttribute('aria-expanded') === 'true';
    const nextExpanded = !expanded;
    hiddenItems.forEach((item) => {
      item.hidden = !nextExpanded;
    });
    renderListToggle(nextExpanded);
  });

  list.insertAdjacentElement('afterend', moreButton);
});

const resumeOpenButton = document.querySelector('[data-resume-viewer-open]');
const resumeViewer = document.querySelector('#resume-viewer');
const resumeCloseButton = resumeViewer?.querySelector('[data-resume-viewer-close]');
const resumeZoomSurface = resumeViewer?.querySelector('[data-resume-zoom-surface]');
const resumeZoomImage = resumeViewer?.querySelector('[data-resume-zoom-image]');

if (resumeOpenButton && resumeViewer && resumeCloseButton && resumeZoomSurface && resumeZoomImage) {
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let gestureStart = null;
  let pointerStart = null;

  const clampScale = (value) => Math.min(4, Math.max(1, value));
  const touchDistance = (touches) => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
  const touchMidpoint = (touches) => ({
    x: (touches[0].clientX + touches[1].clientX) / 2,
    y: (touches[0].clientY + touches[1].clientY) / 2,
  });

  function renderResumeTransform() {
    if (scale === 1) {
      offsetX = 0;
      offsetY = 0;
    }
    resumeZoomImage.style.transform = `translate3d(${offsetX}px, ${offsetY}px, 0) scale(${scale})`;
  }

  function resetResumeTransform() {
    scale = 1;
    offsetX = 0;
    offsetY = 0;
    gestureStart = null;
    pointerStart = null;
    resumeZoomSurface.classList.remove('is-dragging');
    renderResumeTransform();
  }

  function closeResumeViewer() {
    resumeViewer.close();
  }

  resumeOpenButton.addEventListener('click', () => {
    resetResumeTransform();
    resumeViewer.showModal();
    document.body.classList.add('resume-viewer-open');
    resumeCloseButton.focus();
  });

  resumeCloseButton.addEventListener('click', closeResumeViewer);
  resumeViewer.addEventListener('click', (event) => {
    if (event.target === resumeViewer) closeResumeViewer();
  });
  resumeViewer.addEventListener('close', () => {
    document.body.classList.remove('resume-viewer-open');
    resetResumeTransform();
    resumeOpenButton.focus();
  });

  resumeZoomSurface.addEventListener('touchstart', (event) => {
    if (event.touches.length === 2) {
      const midpoint = touchMidpoint(event.touches);
      gestureStart = {
        distance: touchDistance(event.touches),
        midpoint,
        scale,
        x: offsetX,
        y: offsetY,
      };
    } else if (event.touches.length === 1 && scale > 1) {
      gestureStart = {
        point: { x: event.touches[0].clientX, y: event.touches[0].clientY },
        x: offsetX,
        y: offsetY,
      };
    }
  }, { passive: true });

  resumeZoomSurface.addEventListener('touchmove', (event) => {
    if (!gestureStart) return;
    if (event.touches.length === 2 && gestureStart.distance) {
      event.preventDefault();
      const midpoint = touchMidpoint(event.touches);
      scale = clampScale(gestureStart.scale * (touchDistance(event.touches) / gestureStart.distance));
      offsetX = gestureStart.x + midpoint.x - gestureStart.midpoint.x;
      offsetY = gestureStart.y + midpoint.y - gestureStart.midpoint.y;
      renderResumeTransform();
    } else if (event.touches.length === 1 && gestureStart.point && scale > 1) {
      event.preventDefault();
      offsetX = gestureStart.x + event.touches[0].clientX - gestureStart.point.x;
      offsetY = gestureStart.y + event.touches[0].clientY - gestureStart.point.y;
      renderResumeTransform();
    }
  }, { passive: false });

  resumeZoomSurface.addEventListener('touchend', () => {
    gestureStart = null;
    renderResumeTransform();
  });

  resumeZoomSurface.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch' || scale <= 1) return;
    pointerStart = { x: event.clientX, y: event.clientY, offsetX, offsetY };
    resumeZoomSurface.setPointerCapture(event.pointerId);
    resumeZoomSurface.classList.add('is-dragging');
  });

  resumeZoomSurface.addEventListener('pointermove', (event) => {
    if (!pointerStart) return;
    offsetX = pointerStart.offsetX + event.clientX - pointerStart.x;
    offsetY = pointerStart.offsetY + event.clientY - pointerStart.y;
    renderResumeTransform();
  });

  resumeZoomSurface.addEventListener('pointerup', () => {
    pointerStart = null;
    resumeZoomSurface.classList.remove('is-dragging');
  });

  resumeZoomSurface.addEventListener('wheel', (event) => {
    event.preventDefault();
    scale = clampScale(scale + (event.deltaY < 0 ? .2 : -.2));
    renderResumeTransform();
  }, { passive: false });

  resumeZoomSurface.addEventListener('dblclick', () => {
    scale = scale === 1 ? 2 : 1;
    renderResumeTransform();
  });
}
