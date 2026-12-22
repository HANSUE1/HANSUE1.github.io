// The pile: every name in the tech stack falls into the hero as a sticker, next to the portrait. Grab one and throw it;
// a click makes it hop. The physics is matter.js; without it the portrait stands in its corner (css/main.css) and that is all.
(() => {
  const host = document.querySelector('#pile');
  const words = document.querySelector('.hero-main');
  if (!host || !words || !window.Matter) return;
  const { Engine, Bodies, Body, Composite, Constraint, Sleeping } = Matter;
  const STEP = 1000 / 60;
  const WALL = 400; // thick, so a hard throw cannot get through
  const COLOURS = [['#121212', '#fff'], ['#1f3bff', '#fff'], ['#ff4b1f', '#121212'], ['#fff', '#121212'], ['#0a7f4f', '#fff'], ['#ff9ad5', '#121212']];

  const photo = host.querySelector('.sticker--photo');
  const stickers = [photo, ...[...document.querySelectorAll('.stack-list li')].map((item, i) => {
    const sticker = document.createElement('span');
    sticker.className = 'sticker';
    sticker.textContent = item.textContent;
    sticker.setAttribute('aria-hidden', 'true'); // the list itself is further down the page
    [sticker.style.background, sticker.style.color] = COLOURS[i % COLOURS.length];
    sticker.style.fontStretch = 70 + (i * 37) % 70 + '%';
    sticker.style.fontSize = 1 + ((i * 13) % 7) / 12 + 'em';
    return sticker;
  })];

  let engine, bodies = [], held = null, frame = 0, last = 0, spare = 0, width = 0, height = 0, started = false, visible = false;

  const draw = () => bodies.forEach((body, i) => {
    const { offsetWidth: w, offsetHeight: h } = stickers[i];
    stickers[i].style.transform = `translate(${body.position.x - w / 2}px, ${body.position.y - h / 2}px) rotate(${body.angle}rad)`;
  });

  // The room: a floor, two sides, and on a wide screen the block of text, which nothing may land on.
  const build = () => {
    width = host.clientWidth;
    height = host.clientHeight;
    engine = Engine.create({ enableSleeping: true, positionIterations: 10 });
    const text = words.getBoundingClientRect();
    const box = host.getBoundingClientRect();
    const beside = text.right - box.left < width * 0.6;
    const left = beside ? text.right - box.left + 24 : 0;
    const wall = (x, y, w, h) => Bodies.rectangle(x, y, w, h, { isStatic: true, friction: 0.6 });
    bodies = stickers.map((sticker, i) => {
      const w = sticker.offsetWidth, h = sticker.offsetHeight;
      const room = width - left - w - 20;
      return Bodies.rectangle(left + w / 2 + 10 + ((i * 0.381) % 1) * Math.max(0, room), -h - i * Math.min(110, height / 7), w, h, {
        angle: sticker === photo ? -0.12 : ((i % 5) - 2) * 0.28, restitution: 0.28, friction: 0.55, frictionAir: 0.012, chamfer: { radius: Math.min(12, h / 3) }, density: 0.001
      });
    });
    Composite.add(engine.world, [...bodies, wall(width / 2, height + WALL / 2, width * 3, WALL), wall(left - WALL / 2, -height, WALL, height * 8), wall(width + WALL / 2, -height, WALL, height * 8)]);
  };

  const tick = (now) => {
    frame = 0;
    spare = Math.min(spare + (last ? now - last : STEP), STEP * 4);
    last = now;
    for (; spare >= STEP; spare -= STEP) Engine.update(engine, STEP);
    draw();
    if (visible && (held || bodies.some((body) => !body.isSleeping))) frame = requestAnimationFrame(tick);
    else last = 0;
  };
  const wake = () => { if (started && visible && !frame) frame = requestAnimationFrame(tick); };

  // Lets everything fall at once, unseen: for reduced motion, and after the window changes size.
  const settle = () => {
    for (let i = 0; i < 900; i++) Engine.update(engine, STEP);
    draw();
  };

  const spot = (event) => {
    const box = host.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const grab = (event) => {
    const body = bodies[stickers.indexOf(event.currentTarget)];
    if (held || !body || event.button) return;
    bodies.forEach((other) => Sleeping.set(other, false));
    const at = spot(event);
    // The string is tied where the sticker was grabbed, in the sticker's own direction, so it swings from that point.
    const pull = Constraint.create({ pointA: at, bodyB: body, pointB: { x: at.x - body.position.x, y: at.y - body.position.y }, length: 0, stiffness: 0.12, damping: 0.08 });
    Composite.add(engine.world, pull);
    held = { pull, body, at, moved: false, sticker: event.currentTarget };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.classList.add('is-held');
    wake();
  };
  const drag = (event) => {
    if (!held) return;
    const at = spot(event);
    held.moved ||= Math.hypot(at.x - held.at.x, at.y - held.at.y) > 5;
    held.pull.pointA = { x: Math.max(0, Math.min(width, at.x)), y: Math.min(height, at.y) };
  };
  const release = (event) => {
    if (!held) return;
    const { pull, body, moved, sticker } = held;
    held = null;
    Composite.remove(engine.world, pull);
    sticker.classList.remove('is-held');
    if (!moved && event.type === 'pointerup') {
      Body.setVelocity(body, { x: (body.position.x > width / 2 ? -1 : 1) * 3, y: -15 });
      Body.setAngularVelocity(body, 0.12);
    }
    wake();
  };

  document.fonts.ready.then(() => {
    host.append(...stickers);
    host.classList.add('is-live');
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    build();
    draw();
    stickers.forEach((sticker) => {
      sticker.addEventListener('pointerdown', grab);
      sticker.addEventListener('pointermove', drag);
      sticker.addEventListener('pointerup', release);
      sticker.addEventListener('pointercancel', release);
      sticker.addEventListener('dragstart', (event) => event.preventDefault());
    });
    // Nothing falls until the hero is on screen, so everyone sees it happen.
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !started) {
        started = true;
        if (still.matches) settle();
      }
      wake();
    }, { threshold: 0.35 }).observe(host);
    new ResizeObserver(() => {
      if (Math.abs(host.clientWidth - width) < 2 && Math.abs(host.clientHeight - height) < 2) return;
      held?.sticker.classList.remove('is-held');
      held = null;
      build();
      if (started) settle(); else draw();
    }).observe(host);
  });
})();
