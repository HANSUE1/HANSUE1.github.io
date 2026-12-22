// Each panel's parts rise into place once, as they come into view. Without this file, or with reduced motion, everything is
// simply there. The ride through the town is in js/ride.js.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  if (calm.matches || !('IntersectionObserver' in window)) return;
  const waiting = new Set(document.querySelectorAll('.panel > *, .record-text > *, .skill, .project > *, .folder, .thought-card'));
  const show = (part) => {
    waiting.delete(part);
    observer.unobserve(part);
    part.style.removeProperty('opacity');
  };
  // The browser animates this by itself, off the page's thread, so it stays smooth whatever else is going on.
  const observer = new IntersectionObserver((entries) => {
    entries.filter(({ isIntersecting, target }) => isIntersecting && waiting.has(target)).forEach(({ target }, i) => {
      show(target);
      target.animate(
        [{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }],
        { duration: 800, delay: i * 70, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'backwards' }
      );
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  waiting.forEach((part) => {
    part.style.opacity = 0;
    observer.observe(part);
  });
  calm.addEventListener('change', () => waiting.forEach(show));
  window.addEventListener('beforeprint', () => waiting.forEach(show));
})();
