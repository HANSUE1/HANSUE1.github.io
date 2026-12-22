// Motion that waits for the page's stages: the profile card, the hero, each section's tape, and the ultraviolet lamp.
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
    afterTitle(() => ReflectiveCard(card, { width: '100%', height: 'auto', statusColor: '#6cf0a2', tiltStrength: 10 }));
  };

  // Built paused, so the from() states hide the words before the title lifts. The tape that carries "Trace it." is
  // pulled across the page once (.traced in css/main.css), and the card is put up over it.
  const animateHero = () => {
    const hero = gsap.timeline({ defaults: { ease: 'expo.out' }, paused: true })
      .from('.hero-title span:first-child', { yPercent: 60, clipPath: 'inset(0 0 100% 0)', duration: 0.9, clearProps: 'transform,clipPath' })
      .fromTo('.traced', { '--unroll': 0 }, { '--unroll': 1, duration: 1.3, ease: 'expo.inOut' }, 0.2)
      .from('.profile-column', { autoAlpha: 0, y: -40, rotation: 9, duration: 0.9, clearProps: 'all' }, 0.85)
      .from('.hero-intro, .hero-actions', { autoAlpha: 0, y: 16, duration: 0.8, stagger: 0.1, clearProps: 'transform' }, 0.7);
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

  // Each section's title gets its strip of tape as it arrives.
  const stickTape = () => {
    if (reducedMotion.matches) return;
    const arrive = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      target.classList.remove('is-loose');
      arrive.unobserve(target);
    }), { rootMargin: '0px 0px -10% 0px' });
    document.querySelectorAll('.section-title span').forEach((strip) => {
      strip.classList.add('is-loose');
      arrive.observe(strip);
    });
  };

  // The ultraviolet lamp follows a mouse and brings up the prints on the wall. The round window moves one way and the
  // prints inside it the other, so they stay put on the wall and nothing is repainted.
  const initLamp = () => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches || reducedMotion.matches) return;
    const lamp = document.createElement('div');
    const prints = document.createElement('i');
    lamp.className = 'uv';
    lamp.setAttribute('aria-hidden', 'true');
    lamp.append(prints);
    document.body.append(lamp);
    let x = innerWidth / 2, y = innerHeight / 2, toX = x, toY = y, frame = 0;
    const step = () => {
      x += (toX - x) * 0.16;
      y += (toY - y) * 0.16;
      lamp.style.transform = `translate3d(${x}px,${y}px,0)`;
      prints.style.transform = `translate3d(${-x}px,${-y}px,0)`;
      frame = Math.hypot(toX - x, toY - y) > 0.3 ? requestAnimationFrame(step) : 0;
    };
    addEventListener('pointermove', (event) => {
      toX = event.clientX;
      toY = event.clientY;
      lamp.classList.toggle('is-on', !document.documentElement.classList.contains('title-stage'));
      frame ||= requestAnimationFrame(step);
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => lamp.classList.remove('is-on'));
    reducedMotion.addEventListener('change', () => lamp.remove(), { once: true });
  };

  const initMotion = () => {
    if (!window.gsap || !window.ScrollTrigger || reducedMotion.matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const motion = gsap.context(() => {
      animateHero();
      fadeTitle();
    });
    // Reduced motion switched on mid-visit: drop everything back to the plain, fully visible page. Entrances are
    // one-time, so switching it off again does not replay them.
    reducedMotion.addEventListener('change', () => motion.revert(), { once: true });
  };

  initProfileCard();
  initLamp();
  stickTape();
  initMotion();
})();
