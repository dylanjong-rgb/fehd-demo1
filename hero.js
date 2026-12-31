/* Homepage hero (hero.css): changing photos with their own words, the film box and the change between version 1 and 2. main.js runs first and owns the pause button (.paused on the hero). */
(() => {
  const $ = s => document.querySelector(s), hero = $('.front'); if (!hero) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = $('.front-photos'), shots = [...box.querySelectorAll('img')], dots = $('.front-dots'), names = [...box.querySelectorAll('.front-caption')], words = [...document.querySelectorAll('.front-word')];
  const root = document.documentElement, loop = $('.front-loop'), pick = $('.front-pick'), second = () => root.classList.contains('hero-2');
  const paused = () => hero.classList.contains('paused');

  const film = $('.front-film'), movie = film.querySelector('video');

  /* ---------- Photos ---------- */
  const STAY = 6000; // each photo
  let at = 0, waited = 0, seen = true; // at -1: the film of version 2
  shots.forEach((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', s.alt); b.onclick = () => show(i); dots.append(b); });
  function show(i) {
    at = i < 0 && second() ? -1 : (i + shots.length) % shots.length; waited = 0;
    shots.forEach((s, j) => { s.classList.toggle('on', j === at); s.setAttribute('aria-hidden', j !== at); });
    words.forEach((s, j) => s.classList.toggle('on', j === Math.max(at, 0)));
    [...pick.children].forEach((b, j) => b.setAttribute('aria-pressed', j === at + 1));
    names.forEach((s, j) => s.classList.toggle('on', j === at));
    [...dots.children].forEach((b, j) => b.setAttribute('aria-current', j === at));
    dots.style.setProperty('--run', paused() ? 1 : 0); play();
  }
  // the film starts silent, as browsers ask; its music is a file of its own, loaded after a click on the sound button
  const sound = $('#sound'), music = new Audio(); music.preload = 'none'; music.loop = true; music.src = loop.getAttribute('src').replace('loop.mp4', 'sound.m4a');
  const loud = () => sound.getAttribute('aria-pressed') === 'true';
  sound.onclick = () => { sound.setAttribute('aria-pressed', !loud()); if (loud() && paused()) $('#motion').click(); play(); };
  function play() {
    const on = second() && at < 0 && seen && !paused() && !film.open;
    if (on) loop.play().catch(() => {}); else loop.pause();
    if (on && loud()) music.play().catch(() => {}); else music.pause();
  }
  $('#prev').onclick = () => show(at - 1); $('#next').onclick = () => show(at + 1);
  let from = null; // a swipe on the photo
  box.addEventListener('touchstart', e => { from = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
  box.addEventListener('touchend', e => { if (!from) return; const x = e.changedTouches[0].clientX - from.clientX, y = e.changedTouches[0].clientY - from.clientY; if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y) * 1.5) show(second() ? Math.max(-1, Math.min(shots.length - 1, at + (x < 0 ? 1 : -1))) : at + (x < 0 ? 1 : -1)); }, { passive: true });

  /* ---------- Film ---------- */
  $('.front-video').onclick = () => { film.showModal(); play(); movie.play().catch(() => {}); };
  film.querySelector('.x').onclick = () => film.close();
  film.onclick = e => { if (e.target === film) film.close(); };
  film.onclose = () => { movie.pause(); play(); };

  /* ---------- Version 2: the film plays at once; the tray under it changes to a photo and back ---------- */
  [null, ...shots].forEach((s, i) => {
    const b = document.createElement('button'), p = new Image(); b.type = 'button'; b.setAttribute('aria-label', s ? s.alt : film.getAttribute('aria-label')); p.alt = ''; p.src = s ? s.getAttribute('src') : loop.getAttribute('poster').replace('loop', 'thumb');
    if (s) p.style.cssText = s.style.cssText; b.append(p); if (!s) b.append($('.front-play').cloneNode(true));
    b.onclick = () => { if (touch && !pick.classList.contains('open')) pick.classList.add('open'); else show(i - 1); }; pick.append(b);
  });
  let touch = false; // without a mouse the first tap opens the strip, the next one chooses; a tap elsewhere closes it
  addEventListener('pointerdown', e => { touch = e.pointerType === 'touch'; if (!pick.contains(e.target)) pick.classList.remove('open'); });
  const keys = [...document.querySelectorAll('.front-switch button')], langs = [...document.querySelectorAll('.lang a:not([aria-current])')].map(a => [a, a.getAttribute('href')]);
  function version(two) {
    root.classList.toggle('hero-2', two); keys.forEach((k, i) => k.setAttribute('aria-pressed', two === (i === 1)));
    langs.forEach(([a, to]) => { a.href = to + (two ? '?hero=2' : ''); });
    show(two ? -1 : 0); dispatchEvent(new Event('resize'));
  }
  keys.forEach((k, i) => { k.onclick = () => { version(i === 1); history.replaceState(history.state, '', location.pathname + (i ? '?hero=2' : '')); }; });
  version(second());
  new MutationObserver(play).observe(hero, { attributes: true, attributeFilter: ['class'] });

  let before = performance.now();
  new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; play(); }).observe(hero);
  function frame(now) {
    const dt = Math.min(now - before, 50); before = now;
    if (seen && !paused() && !film.open && !second()) {
      waited += dt; if (waited > STAY) show(at + 1);
      dots.style.setProperty('--run', waited / STAY);
    }
    requestAnimationFrame(frame);
  }
  if (still) dots.style.setProperty('--run', 1); else requestAnimationFrame(frame);
})();
