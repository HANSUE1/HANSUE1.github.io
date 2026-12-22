// Motion that waits for the page's stages: the profile card's entrance, the hero, and lists settling in on scroll.
// Loaded after main.js, which sets html.title-stage and sends 'title:leave'.
// Content is visible by default; GSAP only animates *from* an offset state, so without GSAP the page is static.
(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  // The splash (js/splash.js) covers the page on the first visit of a session. Hero motion waits for it to
  // start fading out; if there's no splash, or it already left while GSAP was downloading, run right away.
  const afterIntro = (run) => {
    if (window.splashActive) document.addEventListener('intro:done', run, { once: true });
    else run();
  };

  // Runs once the dev title has scrolled off (or right away when there is none, or it is already gone).
  const afterTitle = (run) => {
    if (document.documentElement.classList.contains('title-stage')) document.addEventListener('title:leave', run, { once: true });
    else run();
  };

  // Profile card: React Bits ReflectiveCard. Width comes from the page CSS and height from its content; no video,
  // so it reflects the built-in soft studio. Started after the splash so its light sweep is actually seen.
  const initProfileCard = () => {
    const card = document.querySelector('#profile-card');
    if (!card || !window.ReflectiveCard) return;
    afterIntro(() => afterTitle(() => ReflectiveCard(card, { width: '100%', height: 'auto', statusColor: '#c8ff34', tiltStrength: 10 })));
  };

  // "Trace it." stays dark until light crosses it: one sweep as it lands, then wherever the mouse goes.
  const initTraceLight = (hero) => {
    const traced = document.querySelector('.hero-title .muted-title');
    if (!traced) return;
    const light = { x: -170, y: 0, r: 0 };
    const paintLight = () => {
      traced.style.setProperty('--trace-x', light.x + 'px');
      traced.style.setProperty('--trace-y', light.y + 'px');
      traced.style.setProperty('--trace-r', light.r + 'px');
    };
    const followX = gsap.quickTo(light, 'x', { duration: 0.35, ease: 'power3', onUpdate: paintLight });
    const followY = gsap.quickTo(light, 'y', { duration: 0.35, ease: 'power3', onUpdate: paintLight });
    hero
      .to(light, { r: 180, duration: 0.25, onUpdate: paintLight }, 0.9)
      .fromTo(light, { x: -170, y: () => traced.offsetHeight / 2 }, { x: () => traced.offsetWidth + 170, duration: 1.4, ease: 'power1.inOut', onUpdate: paintLight }, 0.9)
      .to(light, { r: 0, duration: 0.3, onUpdate: paintLight });
    let lit = false;
    // Only measure while the title is near the screen: a layout read on every mouse move anywhere else is wasted work.
    let nearScreen = false;
    new IntersectionObserver(([entry]) => { nearScreen = entry.isIntersecting; }, { rootMargin: '200px 0px' }).observe(traced);
    window.addEventListener('pointermove', (event) => {
      if (!nearScreen || reducedMotion.matches || event.pointerType !== 'mouse' || hero.isActive()) return;
      const box = traced.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      const near = x > -170 && x < box.width + 170 && y > -130 && y < box.height + 130;
      if (near) { followX(x, lit ? undefined : x); followY(y, lit ? undefined : y); }
      if (near === lit) return;
      lit = near;
      gsap.to(light, { r: near ? 180 : 0, duration: 0.3, overwrite: 'auto', onUpdate: paintLight });
    }, { passive: true });
  };

  // Built paused so the from() states hide them before the splash lifts. The card plays as the splash leaves; the hero
  // text sits below the opening title, so it plays when it scrolls into view.
  const animateHero = () => {
    const ease = 'expo.out';
    const card = gsap.timeline({ defaults: { ease }, paused: true })
      .from('.profile-card', { autoAlpha: 0, y: 24, duration: 0.9, clearProps: 'transform' })
      .from('.profile-photo', { clipPath: 'inset(100% 0 0 0 round 14px)', duration: 1.1, clearProps: 'clipPath' }, '<0.1')
      .from('.hero-github', { autoAlpha: 0, y: 16, duration: 0.8, clearProps: 'transform' }, '<0.15');
    const hero = gsap.timeline({ defaults: { ease }, paused: true })
      .from('.hero-title span', { yPercent: 105, clipPath: 'inset(0 0 100% 0)', duration: 1, stagger: 0.12, clearProps: 'transform,clipPath' })
      .from('.hero-intro, .stats, .hero-actions', { autoAlpha: 0, y: 16, duration: 0.8, stagger: 0.1, clearProps: 'transform' }, '<0.35');
    afterIntro(() => {
      afterTitle(() => card.play());
      ScrollTrigger.create({ trigger: '.hero-main', start: 'top 85%', once: true, onEnter: () => hero.play() });
    });
    initTraceLight(hero);
  };

  // Title → portfolio: a plain cross-fade tied to scroll. The dev title fades out as its last screen scrolls off
  // and the hero fades in as it arrives; scrolling back up reverses both.
  const crossFadeTitle = () => {
    if (!document.querySelector('#name-portal')) return;
    // immediateRender off: an inline opacity:1 written now would override the CSS that hides the title under the splash.
    gsap.fromTo('#name-portal', { opacity: 1 }, {
      opacity: 0, ease: 'none', immediateRender: false,
      scrollTrigger: { trigger: '#name-portal', start: 'bottom 85%', end: 'bottom 30%', scrub: true }
    });
    gsap.fromTo('.hero-main', { opacity: 0 }, {
      opacity: 1, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top 80%', end: 'top 25%', scrub: true }
    });
  };

  // Opacity only (not autoAlpha): visibility:hidden would make unrevealed links unreachable by Tab.
  const revealLists = () => {
    const items = '.skill, .project-card, .experience-item, .thought-card';
    gsap.set(items, { opacity: 0, y: 20 });
    ScrollTrigger.batch(items, {
      start: 'top 90%',
      once: true,
      onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 0.7, ease: 'expo.out', stagger: 0.08, clearProps: 'transform' })
    });
  };

  const initMotion = () => {
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    if (reducedMotion.matches) {
      // Paused like the full entrance, otherwise the fade finishes unseen under the splash.
      const fade = gsap.from('.hero-main, .profile-column', { autoAlpha: 0, duration: 0.4, clearProps: 'opacity,visibility', paused: true });
      afterIntro(() => fade.play());
      return;
    }
    const motion = gsap.context(() => {
      animateHero();
      crossFadeTitle();
      revealLists();
    });
    // Reduced motion switched on mid-visit: drop everything back to the plain, fully visible page. Entrances are
    // one-time, so switching it off again does not replay them.
    reducedMotion.addEventListener('change', () => motion.revert(), { once: true });
  };

  initProfileCard();
  initMotion();
})();
