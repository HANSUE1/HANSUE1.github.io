// The still lifes under the lamp come alive for a mouse: the printed picture in every .desk is replaced by the same scene
// drawn live (createDesk in src/desk/desk.ts), which turns as the page scrolls, leans with the pointer, and moves closer
// to the laptop's screen while its project is pointed at. Phones, reduced motion and data saver keep the pictures.
(() => {
  const file = document.querySelector('link[data-scenes]')?.href;
  const hosts = document.querySelectorAll('.desk');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  if (!file || !hosts.length || calm.matches || navigator.connection?.saveData || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const EASE = { x: 0.07, y: 0.07, scroll: 0.12, zoom: 0.08 };
  const pointer = { x: 0, y: 0 };
  let desk, frame = 0, stopped = false;

  const scenes = [...hosts].map((host) => ({
    host, image: host.querySelector('img'), canvas: document.createElement('canvas'),
    name: '', near: false, ready: false, stale: true, wanted: false, at: { x: 0, y: 0, scroll: 0, zoom: 0 }
  }));

  const stop = () => {
    stopped = true;
    cancelAnimationFrame(frame);
    scenes.forEach(({ host, canvas }) => { host.classList.remove('is-live'); canvas.remove(); });
  };

  const wake = () => { if (!stopped) frame ||= requestAnimationFrame(step); };

  const step = () => {
    frame = 0;
    let moving = false;
    for (const scene of scenes) {
      if (!scene.near || !scene.ready) continue;
      const box = scene.host.getBoundingClientRect();
      if (box.bottom < 0 || box.top > innerHeight || !box.width) continue;
      const { image, canvas, at } = scene;
      const goal = {
        ...pointer, zoom: scene.wanted ? 1 : 0,
        scroll: Math.max(-1, Math.min(1, (box.top + box.height / 2 - innerHeight / 2) / innerHeight))
      };
      let far = 0;
      for (const key in goal) {
        const gap = goal[key] - at[key];
        far = Math.max(far, Math.abs(gap));
        at[key] += scene.stale ? gap : gap * EASE[key];
      }
      if (far < 0.0008 && !scene.stale) continue;
      const sharp = Math.min(devicePixelRatio, 1.5);
      const width = Math.round(box.width * sharp), height = Math.round(box.height * sharp);
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
      desk.draw(canvas, {
        ...at, shot: scene.name, screen: scene.host.dataset.screen, aspect: image.naturalWidth / image.naturalHeight,
        crop: getComputedStyle(image).objectPosition.split(' ').map((side) => parseFloat(side) / 100)
      });
      scene.stale = false;
      scene.host.classList.add('is-live');
      moving = true;
    }
    if (moving) wake();
  };

  // A scene is named after its picture, so the one the page picked for this width is the one that is drawn.
  const prepare = async (scene) => {
    const name = scene.image.currentSrc.match(/([\w-]+)\.webp/)?.[1];
    if (!name || name === scene.name) return;
    scene.name = name;
    scene.ready = false;
    try {
      desk ??= import(file).then(({ createDesk }) => createDesk(stop));
      desk = await desk;
      await Promise.all([desk.prepare(name, scene.host.dataset.screen), scene.image.decode()]);
      if (stopped || scene.name !== name) return;
      scene.ready = scene.stale = true;
      if (!scene.canvas.isConnected) scene.host.append(scene.canvas);
      wake();
    } catch (error) {
      console.warn('The 3D desk could not start.', error);
      stop();
    }
  };

  const approach = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
    const scene = scenes.find(({ host }) => host === target);
    scene.near = isIntersecting;
    if (isIntersecting && !stopped) { prepare(scene); wake(); }
  }), { rootMargin: '70% 0px' });

  scenes.forEach((scene) => {
    scene.canvas.setAttribute('aria-hidden', 'true');
    approach.observe(scene.host);
    const link = scene.host.closest('a');
    const want = (on) => () => { scene.wanted = on; wake(); };
    link?.addEventListener('pointerenter', want(true));
    link?.addEventListener('pointerleave', want(false));
    link?.addEventListener('focus', () => { if (link.matches(':focus-visible')) want(true)(); });
    link?.addEventListener('blur', want(false));
  });
  addEventListener('pointermove', ({ clientX, clientY }) => {
    pointer.x = clientX / innerWidth * 2 - 1;
    pointer.y = clientY / innerHeight * 2 - 1;
    wake();
  }, { passive: true });
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', () => {
    scenes.forEach((scene) => { scene.stale = true; if (scene.near) prepare(scene); });
    wake();
  });
  calm.addEventListener('change', stop, { once: true });
})();
