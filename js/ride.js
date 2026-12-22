// The ride: scrolling drives the jeepney through the town. Nothing here is 3D. The town was drawn once, by
// tools/render-town.py, without perspective, so sliding its pictures looks the same as moving a camera. That leaves the
// browser one thing to do in a frame, move a layer, which any laptop can. Where the browser can, it does even that by itself,
// tied to the scrollbar and apart from the page's code, so a busy page never holds up the ride (lay()). Where everything is:
// js/town-map.js.
// Without this file, or without JavaScript, the page is the same words on a plain background.
(() => {
  const host = document.querySelector('#town');
  const town = window.TOWN;
  if (!host || !town) return;

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const phone = matchMedia('(max-width: 820px)');
  // Small machines and slow connections keep the light set of pictures, however dense their screen is.
  const small = (navigator.deviceMemory ?? 8) <= 4 || navigator.hardwareConcurrency <= 4 || navigator.connection?.saveData;
  const tied = 'ScrollTimeline' in window && CSS.supports('animation-timeline: scroll()') && CSS.supports('animation-range: 0px 9px');
  const tiles = new Set(town.tiles.split(' '));
  const [left, top] = town.box;
  const way = town.way;
  const [frameWidth, frameHeight, standX, standY] = town.jeep.box;

  const element = (name, parent, tag = 'div') => {
    const made = document.createElement(tag);
    made.className = name;
    parent.append(made);
    return made;
  };
  const map = element('town-map', host);
  const far = element('town-far', map, 'img');
  const ground = element('town-tiles', map);
  const jeep = element('town-jeep', map);
  const over = element('town-over', map);
  far.alt = '';
  far.src = 'images/town/far.webp';

  let width, height, scale, tile, folder; // the window, and how large one pixel of the map is in it
  let stops = [];
  let now = null; // what the window shows: d along the way, the offset of the view, and where in the window the jeepney is
  let shown = new Map();
  let range = '';

  // ---- The size of things
  const size = () => {
    width = host.clientWidth;
    height = host.clientHeight;
    const dense = window.devicePixelRatio;
    const wanted = phone.matches ? Math.max(0.6, height / 1300) : Math.max(width / 1440, height / 900);
    tile = Math.round(town.tile * wanted * dense) / dense; // whole pixels, or seams would show between the tiles
    scale = tile / town.tile;
    folder = 'images/town/' + (scale * dense > 1.15 && !small ? '2x/' : '1x/');
    place(far, town.box);
    jeep.style.cssText = `width:${frameWidth * scale}px;height:${frameHeight * scale}px;background-image:url(${folder}jeepney.webp);background-size:${town.jeep.columns * frameWidth * scale}px auto`;
    ground.replaceChildren();
    over.replaceChildren();
    shown = new Map();
    range = '';
  };
  const place = (image, [x, y, w, h]) => {
    image.style.cssText = `left:${x * scale}px;top:${y * scale}px;width:${w * scale}px;height:${h * scale}px`;
  };

  // ---- Which stop belongs to which part of the page
  const measure = () => {
    stops = [...document.querySelectorAll('[data-stop]')].map((section, i) => {
      const [d, lookX, lookY] = town.stops[section.dataset.stop];
      const panel = section.querySelector('.panel, .hero-words').getBoundingClientRect();
      const area = section.getBoundingClientRect();
      const end = section.querySelector('.panel:last-child, .hero-words').getBoundingClientRect().bottom;
      const free = section.classList.contains('stop--right') ? panel.left / 2 : (panel.right + width) / 2;
      const hero = i === 0;
      const words = hero && section.querySelector('.hero-intro').getBoundingClientRect().right; // the road starts clear of them
      return {
        // It waits here from the moment the words are well in view until they are nearly gone.
        from: hero ? -Infinity : panel.top + scrollY - height * 0.66,
        to: hero ? area.top + scrollY + height * 0.12 : end + scrollY - height * 0.4,
        view: { d, lookX: phone.matches ? lookX * 0.3 : lookX, lookY: phone.matches ? 0 : lookY, x: phone.matches ? width * (hero ? 0.28 : 0.5) : hero ? Math.max(free, words + 170 * scale) : free, y: height * (phone.matches ? (hero ? 0.83 : 0.38) : hero ? 0.64 : 0.58) },
      };
    });
  };
  const mix = (a, b, t) => Object.fromEntries(Object.keys(a).map((key) => [key, a[key] + (b[key] - a[key]) * t]));
  const wanted = (y = window.scrollY) => {
    const next = stops.findIndex(({ to }) => y <= to);
    if (next < 0) return stops.at(-1).view;
    if (next === 0 || y >= stops[next].from) return stops[next].view;
    const before = stops[next - 1];
    const t = (y - before.to) / Math.max(1, stops[next].from - before.to);
    if (calm.matches) return (t < 0.5 ? before : stops[next]).view; // no driving: the next stop is simply there
    return mix(before.view, stops[next].view, t * t * (3 - 2 * t));
  };

  // ---- Drawing
  const at = (d) => {
    let low = 0, high = way.length - 1;
    while (high - low > 1) { const middle = (low + high) >> 1; if (way[middle][0] <= d) low = middle; else high = middle; }
    const [a, b] = [way[low], way[high]], t = Math.min(1, Math.max(0, (d - a[0]) / (b[0] - a[0])));
    return a.map((value, i) => value + (b[i] - value) * t);
  };
  const start = town.stops.home[0];
  let frame = -1;
  const turnTo = (heading, parked) => {
    const next = parked ? 90 / town.jeep.step + 1 : Math.round(heading / town.jeep.step);
    if (next === frame) return;
    frame = next;
    jeep.style.backgroundPosition = `${-(next % town.jeep.columns) * frameWidth * scale}px ${-Math.floor(next / town.jeep.columns) * frameHeight * scale}px`;
  };

  const show = (name, file, box, parent) => {
    if (shown.has(name)) return;
    const image = element('', parent, 'img');
    image.alt = '';
    image.decoding = 'async';
    place(image, box);
    image.onerror = () => image.remove(); // the far picture is still behind it
    image.src = folder + file;
    shown.set(name, image);
  };
  /** Keeps the pictures around the window, and lets go of the rest. */
  const furnish = (x, y) => {
    const edge = tile * 0.75;
    const [a, b, c, d] = [(-x - edge) / tile, (-y - edge) / tile, (-x + width + edge) / tile, (-y + height + edge) / tile].map(Math.floor);
    if (range === [a, b, c, d].join()) return;
    range = [a, b, c, d].join();
    const [cornerX, cornerY] = [left / town.tile, top / town.tile];
    const keep = new Set();
    for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) {
      const name = (i - cornerX) + '_' + (j - cornerY);
      if (!tiles.has(name)) continue;
      keep.add(name);
      show(name, name + '.webp', [i * town.tile, j * town.tile, town.tile, town.tile], ground);
    }
    [...town.over, town.hans].forEach((box, i) => {
      if (box[0] * scale > -x + width + edge || (box[0] + box[2]) * scale < -x - edge || box[1] * scale > -y + height + edge || (box[1] + box[3]) * scale < -y - edge) return;
      const name = 'over-' + i;
      keep.add(name);
      show(name, name + '.webp', box, over);
      if (i === town.over.length) { shown.get(name).classList.add('town-hans'); atDesk(); }
    });
    for (const [name, image] of shown) if (!keep.has(name)) { image.remove(); shown.delete(name); }
  };
  /** Hans is at his desk until the ride starts. Then he is the driver. */
  const atDesk = () => shown.get('over-' + town.over.length)?.classList.toggle('is-away', now.d > start + 0.15);

  /** Where the map and the jeepney lie in the window for a view. */
  const pose = (view) => {
    const [, x, y, heading] = at(view.d);
    return { map: [view.x - (x + view.lookX) * scale, view.y - (y + view.lookY) * scale], jeep: [(x - standX) * scale, (y - standY) * scale], heading };
  };
  const move = ([x, y]) => `translate3d(${x}px,${y}px,0)`;
  const sharp = (point) => point.map((value) => Math.round(value * devicePixelRatio) / devicePixelRatio); // on whole pixels
  const draw = (resting, speed) => {
    const place = pose(now);
    if (!laid.length) {
      map.style.transform = move(resting ? sharp(place.map) : place.map);
      jeep.style.transform = move(place.jeep);
    }
    turnTo(place.heading, now.d <= start + 0.15);
    atDesk();
    if (speed < width * 2.5) furnish(...place.map); // racing past: the far picture is enough
  };

  // ---- Movement, tied to the scrollbar: the whole ride as keyframes, one every few pixels of scrolling
  let laid = [];
  const lay = () => {
    laid.forEach((animation) => animation.cancel());
    laid = [];
    if (!tied || calm.matches) return;
    const marks = [0];
    const mark = (y) => { if (y > marks.at(-1)) marks.push(y); };
    stops.forEach(({ from, to }, i) => {
      if (i) {
        for (let y = stops[i - 1].to; y < from; y += 24) mark(y);
        mark(from);
      }
      if (i < stops.length - 1) mark(to);
    });
    const end = marks.at(-1);
    const poses = marks.map((y) => [y / end, pose(wanted(y))]);
    const tie = (layer, read) => layer.animate(poses.map(([offset, one]) => ({ offset, transform: move(read(one)) })),
      { timeline: new ScrollTimeline({ source: document.documentElement }), rangeStart: '0px', rangeEnd: end + 'px', fill: 'both' });
    laid = [tie(map, (one) => sharp(one.map)), tie(jeep, (one) => one.jeep)];
  };

  let raf = 0, last = 0;
  const step = (time) => {
    raf = 0;
    const seconds = Math.min(0.05, (time - (last || time - 16)) / 1000);
    last = time;
    const goal = wanted();
    if (!now || calm.matches) now = { ...goal };
    const before = now.d;
    now = laid.length ? goal : mix(now, goal, 1 - Math.exp(-seconds * 7));
    // In pixels, how far it still has to go. One unit of the way is about 60 of them.
    const rest = Math.abs(goal.d - now.d) * 60 + Math.abs(goal.x - now.x) + Math.abs(goal.lookY - now.lookY) + Math.abs(goal.lookX - now.lookX);
    const speed = Math.abs(now.d - before) * 60 * scale / (seconds || 1);
    const resting = rest < 0.3 && speed < 1; // one more frame after a race, for the pictures it passed over
    if (resting) now = { ...goal };
    draw(resting, speed);
    if (resting) last = 0;
    else raf = requestAnimationFrame(step);
  };
  const wake = () => { raf ||= requestAnimationFrame(step); };

  const settle = () => { size(); measure(); lay(); frame = -1; now = null; last = 0; wake(); };
  settle();
  window.addEventListener('scroll', wake, { passive: true });
  // The page grows when a folder opens or a font arrives; the window changes when it is resized or turned.
  let was = [host.clientWidth, host.clientHeight, devicePixelRatio].join();
  let grown = 0;
  new ResizeObserver(() => {
    const is = [host.clientWidth, host.clientHeight, devicePixelRatio].join();
    if (is !== was) { was = is; settle(); return; }
    measure();
    wake();
    clearTimeout(grown);
    grown = setTimeout(lay, 120); // once it has stopped growing
  }).observe(document.querySelector('main'));
  window.addEventListener('resize', () => { was = [host.clientWidth, host.clientHeight, devicePixelRatio].join(); settle(); });
  calm.addEventListener('change', settle);

  // ---- Beep
  let sound;
  jeep.addEventListener('click', () => {
    sound ??= new AudioContext();
    const [begin, volume] = [sound.currentTime, sound.createGain()];
    volume.connect(sound.destination);
    for (const [from, long] of [[0, 0.1], [0.16, 0.3]]) {
      volume.gain.setValueAtTime(0.05, begin + from);
      volume.gain.setValueAtTime(0, begin + from + long);
      for (const pitch of [415, 523]) {
        const horn = sound.createOscillator();
        horn.type = 'sawtooth';
        horn.frequency.value = pitch;
        horn.connect(volume);
        horn.start(begin + from);
        horn.stop(begin + from + long);
      }
    }
    if (!calm.matches) jeep.animate([{ translate: '0 0' }, { translate: '0 -7px' }, { translate: '0 0' }, { translate: '0 -3px' }, { translate: '0 0' }], { duration: 420, easing: 'ease-out' });
  });
})();
