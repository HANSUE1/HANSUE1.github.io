// Page behaviour. The contributions graph is in js/github-graph.js, animation in js/motion.js.
// Each init* function owns one feature and returns early if its markup is missing.
// Wrapped in a function so these names stay private: top-level consts in a classic script share one
// global scope with every other script, and a repeated name would stop the later script from running.
(() => {
  const CONTACT_EMAIL = 'hans.rjj12@gmail.com';

  // Stages: landing page (splash) → dev title (#name-portal, the GlyphPortal) → portfolio. While the title
  // still covers most of the screen, html.title-stage hides the portfolio's chrome (nav, pinned profile card,
  // back-to-top); as it scrolls off, the class drops and 'title:leave' lets the card play its entrance.
  const initTitleStage = () => {
    const title = document.querySelector('#name-portal');
    if (!title) return;
    const root = document.documentElement;
    const update = () => {
      const onStage = title.getBoundingClientRect().bottom > window.innerHeight * 0.5;
      if (root.classList.contains('title-stage') === onStage) return;
      root.classList.toggle('title-stage', onStage);
      if (!onStage) document.dispatchEvent(new Event('title:leave'));
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
    // Skipping jumps: a smooth scroll would rush through every chapter of the title on the way down.
    document.querySelector('.skip-link').addEventListener('click', () => {
      root.style.scrollBehavior = 'auto';
      setTimeout(() => root.style.removeProperty('scroll-behavior'), 100);
    });
  };

  // Nav: mark the link for the section crossing the upper-middle band of the viewport, and tell the side menu
  // (src/components/site-menu.tsx) through 'section:change'.
  const initNavHighlight = () => {
    const nav = document.querySelector('.main-nav');
    const links = [...nav.querySelectorAll('.nav-link')];
    const observer = new IntersectionObserver((entries) => {
      const section = entries.findLast((entry) => entry.isIntersecting)?.target;
      const current = section && links.find((link) => link.hash === '#' + section.id);
      if (!current) return;
      links.forEach((link) => link.removeAttribute('aria-current'));
      current.setAttribute('aria-current', 'location');
      // On phones the links scroll sideways, so keep the current one in the middle.
      nav.scrollTo({ left: current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2 });
      document.dispatchEvent(new CustomEvent('section:change', { detail: section.id }));
    }, { rootMargin: '-25% 0px -65% 0px' });
    document.querySelectorAll('main section[id]').forEach((section) => observer.observe(section));
  };

  // A link like /#contact arrives while the title above is still growing to its full height, which leaves the browser's
  // own jump in the wrong place. Follow the target until the page settles, or until the visitor takes over.
  const initDeepLink = () => {
    const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    const arrival = performance.getEntriesByType('navigation')[0]?.type;
    if (!target || arrival === 'reload' || arrival === 'back_forward') return;
    const follow = new ResizeObserver(() => target.scrollIntoView({ behavior: 'instant' }));
    const stop = () => follow.disconnect();
    follow.observe(document.querySelector('main'));
    setTimeout(stop, 4000);
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((type) => window.addEventListener(type, stop, { once: true, passive: true }));
  };

  const initBackToTop = () => {
    const button = document.querySelector('.back-to-top');
    if (!button) return;
    const update = () => button.classList.toggle('is-visible', window.scrollY > 500);
    window.addEventListener('scroll', update, { passive: true });
    update();
    // The portfolio's top: the page's real top is the opening title, five screens further up.
    button.addEventListener('click', () => document.querySelector('#home').scrollIntoView({ behavior: 'smooth' }));
  };

  // Article dialog: title and meta come from the card itself; only the full copy lives in data-copy.
  const initArticleDialog = () => {
    const dialog = document.querySelector('#article-dialog');
    if (!dialog) return;
    const field = (id) => dialog.querySelector('#' + id);
    const source = dialog.querySelector('.dialog-source');

    document.querySelectorAll('.thought-card').forEach((card) => {
      card.addEventListener('click', () => {
        const [date, time] = card.querySelectorAll('.thought-meta span');
        field('dialog-title').textContent = card.querySelector('strong').textContent;
        field('dialog-date').textContent = date.textContent;
        field('dialog-time').textContent = time.textContent;
        field('dialog-copy').textContent = card.dataset.copy;
        source.hidden = !card.dataset.href;
        if (card.dataset.href) source.href = card.dataset.href;
        dialog.showModal();
      });
    });

    dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
    dialog.querySelector('.dialog-contact').addEventListener('click', () => dialog.close());
    // The dialog's own padding is also event.target === dialog, so compare against its box to detect backdrop clicks.
    dialog.addEventListener('click', ({ target, clientX: x, clientY: y }) => {
      if (target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (x < box.left || x > box.right || y < box.top || y > box.bottom) dialog.close();
    });
  };

  // Contact form: no backend, so it prepares an email in the visitor's mail app, with a direct address as fallback.
  const initContactForm = () => {
    const form = document.querySelector('#contact-form');
    const feedback = document.querySelector('#form-feedback');
    if (!form || !feedback) return;
    let fallbackTimer;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const values = new FormData(form);
      const subject = 'Portfolio inquiry from ' + values.get('name');
      const body = [
        'Name: ' + values.get('name'),
        'Email: ' + values.get('email'),
        'Topic: ' + values.get('topic'),
        '',
        values.get('message')
      ].join('\n');

      feedback.textContent = 'Opening your email app…';
      window.location.href = 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);

      clearTimeout(fallbackTimer);
      fallbackTimer = setTimeout(() => {
        const direct = document.createElement('a');
        direct.href = 'mailto:' + CONTACT_EMAIL;
        direct.textContent = CONTACT_EMAIL;
        feedback.replaceChildren("If your email app didn't open, email me directly at ", direct, '.');
      }, 5000);
    });
  };

  // Tools: glass icons play their own entrance when scrolled into view, so GSAP leaves them alone.
  const initToolIcons = () => {
    const root = document.querySelector('#tool-icons');
    if (root && window.GlassIcons) GlassIcons(root, { size: 72, gap: 48, columns: 4, labels: 'always' });
  };

  initDeepLink();
  initTitleStage();
  initNavHighlight();
  initBackToTop();
  initArticleDialog();
  initContactForm();
  initToolIcons();
})();
