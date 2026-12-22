// What moves as the page scrolls: the hero's words give way while the camera leans in, and each section's parts rise into
// place once. The camera itself is in src/islands/room.ts. Loaded after main.js. Without this file, or with reduced
// motion, everything is simply there.
(() => {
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

  let risen = false; // once is enough: turning reduced motion on and off again must not hide what was already there
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    if (risen) return;
    risen = true;
    const parts = '.record-photo, .hero-profile, .stats, .hero-github, .hero-find, main .section-title, .skill, .project-image, .project-meta, .archive-intro, .folder, .stack-heading, .stack-list, .tool-icons, .experience-cert, .experience-item, .thought-card, .contact-direct, .contact-form';
    gsap.set(parts, { autoAlpha: 0, y: 26 });
    ScrollTrigger.batch(parts, {
      start: 'top 90%', once: true,
      onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.08, clearProps: 'all' })
    });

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
