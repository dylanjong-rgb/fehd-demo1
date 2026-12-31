/* Homepage hero (hero.css): the entrance, changing photos and the film box. main.js runs first and owns the pause button (.paused on the hero). */
(() => {
  const $ = s => document.querySelector(s), hero = $('.front'); if (!hero) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = $('.front-photos'), shots = [...box.querySelectorAll('img')], dots = $('.front-dots'), names = [...box.querySelectorAll('.front-caption')];
  const paused = () => hero.classList.contains('paused');

  /* ---------- Photos ---------- */
  const STAY = 6000; // each photo
  let at = 0, waited = 0;
  shots.forEach((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', s.alt); b.onclick = () => show(i); dots.append(b); });
  function show(i) {
    at = (i + shots.length) % shots.length; waited = 0;
    shots.forEach((s, j) => { s.classList.toggle('on', j === at); s.setAttribute('aria-hidden', j !== at); });
    names.forEach((s, j) => s.classList.toggle('on', j === at));
    [...dots.children].forEach((b, j) => b.setAttribute('aria-current', j === at));
    dots.style.setProperty('--run', paused() ? 1 : 0);
  }
  show(0);
  $('#prev').onclick = () => show(at - 1); $('#next').onclick = () => show(at + 1);
  let from = null; // a swipe on the photo
  box.addEventListener('touchstart', e => { from = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
  box.addEventListener('touchend', e => { if (!from) return; const x = e.changedTouches[0].clientX - from.clientX, y = e.changedTouches[0].clientY - from.clientY; if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y) * 1.5) show(at + (x < 0 ? 1 : -1)); }, { passive: true });

  /* ---------- Entrance: the emblem is drawn on red, then opens until the page fills the screen ---------- */
  function enter() {
    const root = document.documentElement; if (!root.classList.contains('entering')) return;
    const EMBLEM = new Path2D('M74.1 18.6C42.5 18.6 16.8 44.3 16.8 75.9C16.8 107.5 42.5 133.2 74.1 133.2C105.7 133.2 131.4 107.5 131.4 75.9C131.4 44.3 105.7 18.6 74.1 18.6ZM67.4 52.7C59.8 51.4 52.8 48.2 47.3 43C53 38.4 59.9 35.2 67.4 34L67.4 52.7ZM80.4 33.9C88.9 35.2 96.7 39 102.8 44.6C95.8 49.3 88.1 52 80.4 53L80.4 33.9ZM31.6 75.9C31.6 67.6 34 59.8 38.1 53.3C46 60.6 56.1 65.2 67.4 66.6L67.4 67.7C59.9 70.6 54.5 78.4 54.5 87.5L54.5 113.6C40.9 106.5 31.6 92.3 31.6 75.9ZM67.6 117.9L67.6 87.5C67.6 83.6 70.5 80.5 74.1 80.5C77.7 80.5 80.6 83.6 80.6 87.5L80.6 117.9C78.5 118.2 76.3 118.4 74.1 118.4C71.9 118.4 69.7 118.2 67.6 117.9ZM93.7 113.6L93.7 87.5C93.7 78.3 88.1 70.4 80.4 67.6L80.4 66.8C91.3 65.8 101.9 61.9 111.3 55.4C114.7 61.5 116.6 68.5 116.6 75.9C116.6 92.3 107.3 106.5 93.7 113.6Z');
    const cv = document.createElement('canvas'), c = cv.getContext('2d'), red = getComputedStyle(root).getPropertyValue('--red');
    const part = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a))), soft = t => t * t * (3 - 2 * t);
    const DRAW = 750, WAIT = 150, OPEN = 1150; // milliseconds
    let ready = false, start = 0, open = 0, hurry = false, VW, VH;
    const size = () => { const d = Math.min(devicePixelRatio || 1, 2); VW = innerWidth; VH = innerHeight; cv.width = VW * d; cv.height = VH * d; };
    cv.className = 'intro-draw'; cv.setAttribute('aria-hidden', 'true'); size(); document.body.append(cv);
    root.classList.add('hold', 'came');
    const go = () => { ready = true; }; shots[0].decode().then(go, go); setTimeout(go, 1500); // the photo is there before the emblem opens
    const skip = () => { hurry = true; }, WAYS = ['wheel', 'touchmove', 'pointerdown', 'keydown'];
    WAYS.forEach(w => addEventListener(w, skip, { passive: true })); addEventListener('resize', size);
    function step(now) {
      start ||= now;
      const drawn = soft(part(now - start, 0, DRAW)); if (!open && ((ready && now - start > DRAW + WAIT) || hurry)) { open = now; root.classList.remove('hold'); }
      const o = open ? part(now - open, 0, hurry ? 350 : OPEN) : 0, q = o * o * (3 - 2 * o);
      // it opens around its widest solid part, the point 74.1 59.5 of the logo file
      const from = Math.min(VW, VH) * .3 / 114.6, to = Math.hypot(VW, VH) / 2 / 9.4, z = from * (to / from) ** q, y = VH / 2 - 16.4 * from * (1 - soft(part(q, 0, .5)));
      c.setTransform(cv.width / VW, 0, 0, cv.height / VH, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = red; c.fillRect(0, 0, VW, VH);
      c.save();
      if (drawn < 1) { c.beginPath(); c.moveTo(VW / 2, VH / 2); c.arc(VW / 2, VH / 2, VH, -Math.PI / 2, Math.PI * (2 * drawn - .5)); c.closePath(); c.clip(); }
      c.translate(VW / 2, y); c.scale(z, z); c.translate(-74.1, -59.5);
      c.globalCompositeOperation = 'destination-out'; c.fill(EMBLEM, 'evenodd');
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1 - soft(part(o, .05, .4)); c.fillStyle = '#fff'; c.fill(EMBLEM, 'evenodd');
      c.restore(); root.classList.remove('entering');
      if (o < 1) return requestAnimationFrame(step);
      cv.remove(); WAYS.forEach(w => removeEventListener(w, skip)); removeEventListener('resize', size);
    }
    requestAnimationFrame(step);
  }
  enter();

  /* ---------- Film ---------- */
  const film = $('.front-film'), movie = film.querySelector('video');
  $('.front-video').onclick = () => { film.showModal(); movie.play().catch(() => {}); };
  film.querySelector('.x').onclick = () => film.close();
  film.onclick = e => { if (e.target === film) film.close(); };
  film.onclose = () => movie.pause();

  let before = performance.now(), seen = true;
  new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; }).observe(hero);
  function frame(now) {
    const dt = Math.min(now - before, 50); before = now;
    if (seen && !paused() && !film.open) {
      waited += dt; if (waited > STAY) show(at + 1);
      dots.style.setProperty('--run', waited / STAY);
    }
    requestAnimationFrame(frame);
  }
  if (still) dots.style.setProperty('--run', 1); else requestAnimationFrame(frame);
})();
