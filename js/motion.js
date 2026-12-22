// The page's type: every big title fills its line, whatever its length, by stretching or squeezing its letters (the width
// axis of the Anybody font). Titles stretch out as they scroll in, and the ones marked data-stretch="live" bulge under
// the pointer. Loaded after main.js. Without this file the titles are plain text that wraps.
(() => {
  const MIN = 50, MAX = 150; // the font's widths, in percent
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value) => Math.min(MAX, Math.max(MIN, value));
  const titles = [...document.querySelectorAll('[data-stretch]')].map((el) => ({ el, live: el.dataset.stretch === 'live', target: 100, letters: null }));

  // A live title is split into letters, each with its own width. Screen readers get the words whole.
  const split = (title) => {
    const { el } = title;
    const text = el.textContent;
    const whole = document.createElement('span');
    whole.className = 'sr-only';
    whole.textContent = text;
    const parts = document.createElement('span');
    parts.setAttribute('aria-hidden', 'true');
    title.letters = [...text].map((letter) => {
      const part = document.createElement('span');
      part.textContent = letter;
      part.style.whiteSpace = 'pre';
      parts.append(part);
      return part;
    });
    el.replaceChildren(whole, parts);
  };

  // Finds the width at which the title exactly fills its line. One that is too long even at its narrowest gets smaller.
  const fit = (title) => {
    const { el } = title;
    const room = el.parentElement.clientWidth;
    const measure = (width) => { el.style.fontStretch = width + '%'; return el.getBoundingClientRect().width; };
    el.style.fontSize = '';
    title.letters?.forEach((letter) => { letter.style.fontStretch = ''; });
    let [narrow, wide] = [measure(MIN), measure(MAX)];
    if (narrow > room) {
      el.style.fontSize = parseFloat(getComputedStyle(el).fontSize) * room / narrow * 0.995 + 'px';
      [narrow, wide] = [measure(MIN), measure(MAX)];
    }
    // The letters do not grow evenly along the axis, so close in on the width.
    let low = MIN, high = MAX;
    for (let i = 0; i < 7 && wide > room; i++) measure((low + high) / 2) > room ? high = (low + high) / 2 : low = (low + high) / 2;
    title.target = wide > room ? low : MAX;
    el.style.fontStretch = title.target + '%';
    title.letters?.forEach((letter) => { letter.style.fontStretch = MIN + '%'; });
    title.narrow = title.letters?.map((letter) => letter.getBoundingClientRect().width);
    title.letters?.forEach((letter) => { letter.style.fontStretch = MAX + '%'; });
    title.wide = title.letters?.map((letter) => letter.getBoundingClientRect().width);
    title.letters?.forEach((letter) => { letter.style.fontStretch = ''; });
  };

  // The letters near the pointer widen and the others make room, so the line stays exactly as long as it was.
  const bulge = (title, x, strength) => {
    const { letters, narrow, wide, target } = title;
    const box = title.el.getBoundingClientRect();
    // Worked out from the widths measured in fit(): asking the page for every letter, every frame, is slow.
    const width = (i, stretch) => narrow[i] + (wide[i] - narrow[i]) * (stretch - MIN) / (MAX - MIN);
    let left = box.left;
    const near = letters.map((letter, i) => {
      const own = width(i, parseFloat(letter.style.fontStretch) || target);
      left += own;
      return Math.exp(-(((left - own / 2 - x) / (box.width * 0.13)) ** 2)) * strength;
    });
    const length = (base) => letters.reduce((sum, _, i) => sum + width(i, clamp(base + near[i] * 95)), 0);
    const goal = letters.reduce((sum, _, i) => sum + width(i, target), 0);
    let low = MIN - 95, high = MAX;
    for (let i = 0; i < 12; i++) length((low + high) / 2) > goal ? high = (low + high) / 2 : low = (low + high) / 2;
    // Whole percents: the browser keeps a font in memory for every width it has drawn.
    letters.forEach((letter, i) => { letter.style.fontStretch = Math.round(clamp(low + near[i] * 95)) + '%'; });
  };

  const followPointer = (title) => {
    const zone = title.el.parentElement;
    let x = 0, goal = 0, strength = 0, wanted = 0, frame = 0;
    const step = () => {
      x += (goal - x) * 0.16;
      strength += (wanted - strength) * 0.1;
      bulge(title, x, strength);
      frame = Math.abs(goal - x) > 0.5 || Math.abs(wanted - strength) > 0.01 ? requestAnimationFrame(step) : 0;
      if (!frame && !wanted) title.letters.forEach((letter) => { letter.style.fontStretch = ''; });
    };
    const start = () => { frame ||= requestAnimationFrame(step); };
    zone.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || reduced.matches) return;
      const box = title.el.getBoundingClientRect();
      goal = event.clientX;
      if (!wanted) x = goal;
      wanted = event.clientY > box.top && event.clientY < box.bottom ? 1 : 0.35;
      start();
    });
    zone.addEventListener('pointerleave', () => { wanted = 0; start(); });
  };

  // Titles further down start squeezed and stretch out to full width on their way up the screen.
  const unroll = () => {
    if (!window.gsap || !window.ScrollTrigger || reduced.matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const motion = gsap.context(() => titles.filter(({ live }) => !live).forEach((title) => {
      const state = { t: 0 };
      gsap.to(state, {
        t: 1, ease: 'power1.out',
        onUpdate: () => { title.el.style.fontStretch = (state.t < 1 ? Math.round(MIN + (title.target - MIN) * state.t) : title.target) + '%'; },
        scrollTrigger: { trigger: title.el, start: 'top 98%', end: 'top 52%', scrub: 0.4 }
      });
    }));
    reduced.addEventListener('change', () => { motion.revert(); titles.forEach(fit); }, { once: true });
  };

  document.fonts.load('900 100px Anybody').catch(() => {}).then(() => {
    if (!document.fonts.check('900 100px Anybody')) return;
    document.documentElement.classList.add('type-fits');
    titles.forEach((title) => { if (title.live) split(title); fit(title); });
    titles.filter(({ live }) => live).forEach(followPointer);
    unroll();
    let width = innerWidth, height = innerHeight, timer = 0;
    addEventListener('resize', () => {
      if (innerWidth === width && Math.abs(innerHeight - height) < 120) return; // a phone's address bar sliding away
      clearTimeout(timer);
      timer = setTimeout(() => { width = innerWidth; height = innerHeight; titles.forEach(fit); window.ScrollTrigger?.update(); }, 120);
    });
  });
})();
