// What moves as the page scrolls: each section's parts rise into place once, the hero's words give way while the camera leans
// in, and the screenshots drift in their frames. The camera itself is in src/islands/room.ts. Loaded after main.js. Without
// this file, or with reduced motion, everything is simply there.
(() => {
  // The browser animates this by itself, off the page's thread, so it stays smooth whatever else is going on.
  const initRise = () => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    if (calm.matches || !('IntersectionObserver' in window)) return;
    const waiting = new Set(document.querySelectorAll('.record-photo, .hero-profile, .stats, .hero-github, .hero-find, main .section-title, .skill, .project-image, .project-meta, .archive-intro, .folder, .stack-heading, .stack-list, .tool-icons, .experience-cert, .experience-item, .thought-card, .contact-direct, .contact-form'));
    const show = (part) => {
      waiting.delete(part);
      observer.unobserve(part);
      part.style.removeProperty('opacity');
    };
    const observer = new IntersectionObserver((entries) => {
      entries.filter(({ isIntersecting, target }) => isIntersecting && waiting.has(target)).forEach(({ target }, i) => {
        show(target);
        target.animate(
          [{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }],
          { duration: 1000, delay: i * 80, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'backwards' }
        );
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    waiting.forEach((part) => {
      part.style.opacity = 0;
      observer.observe(part);
    });
    calm.addEventListener('change', () => waiting.forEach(show));
    window.addEventListener('beforeprint', () => waiting.forEach(show));
  };
  initRise();

  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  // ScrollTrigger jumps to the top of the page to measure it. It turns the site's smooth scrolling off for that, but Chrome
  // only notices once the style has been read, and until then everything is measured from the wrong place.
  const page = document.documentElement;
  ScrollTrigger.addEventListener('refreshInit', () => {
    page.style.scrollBehavior = 'auto';
    void getComputedStyle(page).scrollBehavior;
  });
  ScrollTrigger.addEventListener('refresh', () => page.style.removeProperty('scroll-behavior'));

  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    // Each screenshot drifts a little inside its frame.
    gsap.utils.toArray('.project-image img').forEach((image) => {
      gsap.fromTo(image, { yPercent: -4, scale: 1.09 }, { yPercent: 4, scale: 1.09, ease: 'none', scrollTrigger: { trigger: image.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  });

  // Only where the hero is taller than the window (css/main.css).
  gsap.matchMedia().add('(min-width: 821px) and (hover: hover) and (prefers-reduced-motion: no-preference)', () => {
    gsap.to('.hero-title, .hero-main', { autoAlpha: 0, y: -70, ease: 'power1.in', scrollTrigger: { trigger: '.hero', start: 'top top', end: '32% top', scrub: true } });
    gsap.fromTo('.hero .shot-still', { scale: 1 }, { scale: 1.25, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: true } });
  });
})();
