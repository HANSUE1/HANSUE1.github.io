// Motion that waits for the page's stages: the profile card, the hero, and each section's rule.
// Loaded after main.js, which sets html.title-stage and sends 'title:leave'.
// Content is visible by default; GSAP only animates *from* an offset state, so without GSAP the page is static.
(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  // Runs once the opening title has scrolled off (or right away when there is none, or it is already gone).
  const afterTitle = (run) => {
    if (document.documentElement.classList.contains('title-stage')) document.addEventListener('title:leave', run, { once: true });
    else run();
  };

  // Profile card: React Bits ReflectiveCard. Width comes from the page CSS and height from its content; no video,
  // so it reflects the built-in soft studio. Started after the title so its light sweep is actually seen.
  const initProfileCard = () => {
    const card = document.querySelector('#profile-card');
    if (!card || !window.ReflectiveCard) return;
    afterTitle(() => ReflectiveCard(card, { width: '100%', height: 'auto', theme: 'light', statusColor: '#15803d', tiltStrength: 10 }));
  };

  // Built paused, so the from() states hide the words before the title lifts. "Trace it." arrives under a bar of ink,
  // which then slides off it (.traced::after in css/main.css).
  const animateHero = () => {
    const hero = gsap.timeline({ defaults: { ease: 'expo.out' }, paused: true })
      .from('.hero-title span:first-child', { yPercent: 60, clipPath: 'inset(0 0 100% 0)', duration: 0.9, clearProps: 'transform,clipPath' })
      .fromTo('.traced', { '--redact': 1 }, { '--redact': 0, duration: 1.1, ease: 'expo.inOut' }, 0.35)
      .from('.hero-intro, .hero-actions', { autoAlpha: 0, y: 16, duration: 0.8, stagger: 0.1, clearProps: 'transform' }, 0.5)
      .from('.profile-card', { autoAlpha: 0, y: 24, duration: 0.9, clearProps: 'transform' }, 0.15);
    ScrollTrigger.create({ trigger: '.hero-main', start: 'top 60%', once: true, onEnter: () => hero.play() });
  };

  // Title → portfolio: the title fades out as its last screen scrolls off; scrolling back up reverses it.
  const fadeTitle = () => {
    if (!document.querySelector('#name-portal')) return;
    gsap.fromTo('#name-portal', { opacity: 1 }, {
      opacity: 0, ease: 'none', immediateRender: false,
      scrollTrigger: { trigger: '#name-portal', start: 'bottom 85%', end: 'bottom 30%', scrub: true }
    });
  };

  // Each section opens by drawing its rule.
  const drawRules = () => {
    gsap.utils.toArray('.page-section').forEach((section) => {
      gsap.fromTo(section, { '--rule': 0 }, { '--rule': 1, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: section, start: 'top 85%', once: true } });
    });
  };

  const initMotion = () => {
    if (!window.gsap || !window.ScrollTrigger || reducedMotion.matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const motion = gsap.context(() => {
      animateHero();
      fadeTitle();
      drawRules();
    });
    // Reduced motion switched on mid-visit: drop everything back to the plain, fully visible page. Entrances are
    // one-time, so switching it off again does not replay them.
    reducedMotion.addEventListener('change', () => motion.revert(), { once: true });
  };

  initProfileCard();
  initMotion();
})();
