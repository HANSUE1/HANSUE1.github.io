// Motion for the page's one entrance: the desk lamp comes on as the opening title lifts. Loaded after main.js.
// Content is visible by default; GSAP only animates *from* an offset state, so without GSAP the page is static.
(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!window.gsap || !window.ScrollTrigger || reducedMotion.matches) return;
  gsap.registerPlugin(ScrollTrigger);

  // The bulb catches on the second try, and the words come up with it. --dark is the shade over the hero's scene.
  const lightLamp = () => {
    const hero = gsap.timeline({ paused: true })
      .fromTo('.hero-desk', { '--dark': 0.94 }, { keyframes: { '--dark': [0.94, 0.3, 0.86, 0.8, 0.1, 0], easeEach: 'none' }, duration: 1.1 })
      .from('.hero-title span', { autoAlpha: 0, y: 34, duration: 1.1, stagger: 0.12, ease: 'expo.out', clearProps: 'all' }, 0.45)
      .from('.hero-intro, .hero-actions', { autoAlpha: 0, y: 18, duration: 1, stagger: 0.1, ease: 'expo.out', clearProps: 'all' }, 0.7);
    ScrollTrigger.create({ trigger: '.hero-main', start: 'top 75%', once: true, onEnter: () => hero.play() });
  };

  // Title to portfolio: the title fades out as its last screen scrolls off; scrolling back up reverses it.
  const fadeTitle = () => {
    if (!document.querySelector('#name-portal')) return;
    gsap.fromTo('#name-portal', { opacity: 1 }, {
      opacity: 0, ease: 'none', immediateRender: false,
      scrollTrigger: { trigger: '#name-portal', start: 'bottom 85%', end: 'bottom 30%', scrub: true }
    });
  };

  const motion = gsap.context(() => { lightLamp(); fadeTitle(); });
  // Reduced motion switched on mid-visit: drop everything back to the plain, fully visible page. The entrance is
  // one-time, so switching it off again does not replay it.
  reducedMotion.addEventListener('change', () => motion.revert(), { once: true });
})();
