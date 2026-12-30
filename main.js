(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const W = window.WORDS || {}, say = (s, v = '') => (W[s] ?? s).replace('{}', v); // WORDS: Chinese pages only, from tc/ or sc/programmes.js
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // phones, tablets and everyone who asked for less motion get a plain page: nothing is tied to scrolling, the lines stand still
  const calm = still || matchMedia('(max-width: 900px), (hover: none) and (pointer: coarse)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = v => v < .5 ? 4 * v ** 3 : 1 - (2 - 2 * v) ** 3 / 2;
  const phone = () => innerWidth <= 900; // the script also runs on the inner pages, where some of these sections do not exist
  if (!calm) root.classList.add('move');

  /* ---------- Hero photo ----------
     Opens from a small frame. On wide screens a rounded quarter is cut out of its corner for the title. */
  const hero = $('.hero, .page-head'), film = $('#film');
  function outline(x, y, w, h, n) { // n: 0 = plain frame, 1 = the corner is fully cut.
    const r = 28, P = (px, py) => { const cx = x, cy = y + h; return `${(cx + (px - cx) * n).toFixed(1)} ${(cy + (py - cy) * n).toFixed(1)}`; };
    const X = v => x + w * v, Y = v => y + h * v;
    return `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}` +
      `L${P(X(.46), y + h)}Q${P(X(.441), y + h)} ${P(X(.439), y + h - 26)}C${P(X(.412), Y(.574))} ${P(X(.237), Y(.302))} ${P(x + 26, Y(.284))}Q${P(x, Y(.283))} ${P(x, Y(.243))}L${x} ${y + r}Q${x} ${y} ${x + r} ${y}Z`;
  }
  let opened = calm ? 1 : 0;
  function shape() {
    if (!film) return;
    const e = ease(opened);
    if (phone()) { const m = 1 - e; film.style.clipPath = m ? `inset(${24 * m}% ${24 * m}% ${30 * m}% round ${24 * m}px)` : ''; return; }
    const W = film.clientWidth, H = film.clientHeight, w = W * (.28 + .72 * e), h = H * (.5 + .5 * e);
    film.style.clipPath = `path("${outline((W - w) / 2, (H - h) / 2, w, h, clamp((e - .25) / .75))}")`;
  }

  /* ---------- Flowing lines ----------
     near and far are the two edges of a ribbon on a board: 1 start point, then 3 points per curve. */
  const RIBBONS = {
    hero: { w: 1440, h: 696, n: 16, o: [.55, .18], c: ['#c22d8a', '#f26522'], near: [[-40,260],[120,90],[240,480],[420,400],[560,340],[600,540],[700,740]], far: [[-40,740],[160,400],[150,740],[330,600],[470,500],[500,640],[560,740]] },
    heroPhone: { w: 390, h: 720, n: 12, o: [.8, .2], c: ['#c22d8a', '#ff8a4a'], near: [[-20,560],[70,470],[130,560],[210,500],[290,440],[330,400],[420,430]], far: [[-20,700],[60,560],[150,690],[230,600],[300,520],[340,520],[420,560]] },
    about: { w: 1440, h: 560, n: 18, o: [.75, .3], c: ['#8f2a8c', '#f26522'], near: [[1500,10],[1260,10],[1160,110],[1060,200],[980,400],[740,360],[720,560]], far: [[1500,240],[1340,120],[1330,200],[1230,340],[1080,540],[760,440],[720,560]] },
    side: { w: 1440, h: 640, n: 18, o: [.75, .25], c: ['#8f2a8c', '#f26522'], near: [[1500,60],[1330,-10],[1180,20],[1060,110],[900,220],[860,420],[690,660]], far: [[1500,460],[1380,380],[1300,540],[1180,580],[1010,640],[900,560],[800,660]] },
    plain: { w: 1440, h: 420, n: 16, o: [.7, .2], c: ['#8f2a8c', '#f26522'], near: [[1500,10],[1390,-10],[1330,70],[1240,110],[1120,160],[1140,300],[960,440]], far: [[1500,280],[1430,200],[1400,300],[1330,340],[1240,390],[1200,360],[1120,440]] },
    research: { w: 1440, h: 1000, n: 22, o: [.7, .15], c: ['#a63bd0', '#ff7a33'], near: [[1500,-20],[1250,40],[1010,120],[930,380],[850,640],[560,520],[380,900]], far: [[1500,420],[1330,330],[1250,360],[1080,520],[900,690],[300,560],[-40,1000]] }
  };
  const ribbons = $$('svg.lines').map(svg => ({ svg, name: svg.dataset.lines, seen: false }));
  function dress(r) {
    const key = r.name === 'hero' && phone() ? 'heroPhone' : r.name;
    r.svg.setAttribute('preserveAspectRatio', r.name === 'about' && phone() ? 'xMidYMax meet' : 'none');
    if (r.key === key) return;
    const b = r.b = RIBBONS[key]; r.key = key;
    r.svg.setAttribute('viewBox', `0 0 ${b.w} ${b.h}`);
    r.svg.innerHTML = `<defs><linearGradient id="g-${r.name}" gradientUnits="userSpaceOnUse" x1="0" y1="${b.h}" x2="${b.w}" y2="0"><stop stop-color="${b.c[0]}"/><stop offset="1" stop-color="${b.c[1]}"/></linearGradient></defs>` +
      Array.from({ length: b.n }, (_, i) => `<path stroke="url(#g-${r.name})" stroke-opacity="${(b.o[0] + (b.o[1] - b.o[0]) * i / (b.n - 1)).toFixed(2)}"/>`).join('');
    r.paths = $$('path', r.svg);
  }
  function flow(r, time) {
    const { near, far, n, w } = r.b, last = near.length - 1;
    r.paths.forEach((p, i) => {
      const v = i / (n - 1);
      const q = near.map(([x, y], j) => { const a = r.name === 'about' && j === last ? 0 : w / 110, k = time / 1700 + j * 1.1 + v * 1.4; return [x + (far[j][0] - x) * v + Math.cos(k * .8) * a, y + (far[j][1] - y) * v + Math.sin(k) * a].map(z => z.toFixed(1)).join(' '); });
      let d = 'M' + q[0]; for (let j = 1; j < q.length; j += 3) d += 'C' + q.slice(j, j + 3).join(' ');
      p.setAttribute('d', d);
    });
  }
  const eyes = new IntersectionObserver(es => es.forEach(e => { ribbons.find(r => r.svg === e.target).seen = e.isIntersecting; }));
  ribbons.forEach(r => { dress(r); flow(r, 0); eyes.observe(r.svg); });

  /* ---------- About to Find your programme ----------
     About stops with its last line at the foot of the screen. The rule lifts from the red spot as one wave.
     The first `pull` of scroll only lifts the wave a little. After that it opens by itself, and the content springs in with it.
     On the way back up it closes halfway through `pull`, so the page never seems to stop. `hold` keeps the section in place for a while after opening. */
  const about = $('#about'), find = $('#programmes'), sheet = $('.sheet'), strips = $('#strips');
  let from = 0, pull = 1, hold = 0, view = innerHeight, t = 0, speed = 0, count = 0, settled = false;
  // white left under the quick links, so the gap to Five departments is one section. It changes when the list opens or the fonts arrive
  if (find) { const rest = new ResizeObserver(() => {
    const links = $('.beside', find); let foot = links.offsetHeight;
    for (let e = links; e && e !== sheet; e = e.offsetParent) foot += e.offsetTop;
    $('#departments').style.setProperty('--rest', sheet.offsetHeight - foot + 'px');
  }); rest.observe(sheet); rest.observe($('.wrap', sheet)); }
  function measure() {
    if (!find) return;
    if ($('#found').hidden && $('button.or').ariaExpanded === 'false') { // an open list makes the panel longer, the photo keeps its height
      const panel = $('.panel', find); let y = panel.offsetHeight / 2;
      for (let e = panel; e && e !== sheet; e = e.offsetParent) y += e.offsetTop;
      sheet.style.setProperty('--cut', Math.round(y) + 'px');
    }
    if (calm) return;
    const probe = document.createElement('i'); probe.style.cssText = 'position:absolute;height:100svh'; document.body.append(probe); view = probe.offsetHeight; probe.remove();
    pull = view * .28;
    about.style.setProperty('--stick', view - about.offsetHeight + 'px');
    hold = view * .26;
    find.style.setProperty('--pull', pull + hold + 'px');
    from = find.getBoundingClientRect().top + scrollY;
    const n = phone() ? 10 : 18;
    if (n !== count) { count = n; strips.innerHTML = '<defs><linearGradient id="g-wave" gradientUnits="userSpaceOnUse" x1="0" x2="100%"><stop stop-color="#8f2a8c"/><stop offset=".5" stop-color="#b02024"/><stop offset="1" stop-color="#f26522"/></linearGradient></defs>' + Array.from({ length: n }, (_, i) => `<path stroke="url(#g-wave)" stroke-opacity="${(.95 - .7 * i / n).toFixed(2)}"/>`).join(''); }
  }
  const smooth = p => { let d = ''; for (let i = 1; i < p.length - 1; i++) d += `Q${p[i][0].toFixed(1)} ${p[i][1].toFixed(1)} ${((p[i][0] + p[i + 1][0]) / 2).toFixed(1)} ${((p[i][1] + p[i + 1][1]) / 2).toFixed(1)}`; const e = p.at(-1); return d + `L${e[0].toFixed(1)} ${e[1].toFixed(1)}`; };
  let drawn = -1;
  function wave() {
    const moving = t > 0 && t < 1;
    if (t === drawn && (!moving || paused)) return;
    drawn = t;
    find.classList.toggle('on', t > .36);
    strips.style.display = moving ? 'block' : 'none';
    if (t >= 1) { sheet.style.clipPath = ''; return; }
    if (t <= 0) { sheet.style.clipPath = 'inset(100% 0 0)'; return; }
    const W = innerWidth, foot = view - 28, n = 16, time = clock / 1500;
    // height of the wave at x (0 to 1): the middle lifts first, the sides follow
    const y = (x, u) => {
      const lag = .55 * (2 * x - 1) ** 2 + .3 * x, p = .5 - .5 * Math.cos(Math.PI * clamp(u * 1.3 - lag * .3));
      const swell = Math.sin(Math.PI * p) * view * .055;
      return foot - (foot + 40) * p + swell * (Math.sin(x * 5.2 + u * 3 + time) + .5 * Math.sin(x * 9 - time * .8));
    };
    const line = lead => Array.from({ length: n + 3 }, (_, k) => { const x = (k - 1) / n; return [x * W, y(x, t + lead * (.3 + .7 * Math.sin(x * 3.4 + .4 + time * .25) ** 2))]; });
    const draw = p => `M${p[0].map(v => v.toFixed(1)).join(' ')}${smooth(p)}`;
    const early = clamp(t * 7);
    $$('path', strips).forEach((path, i) => path.setAttribute('d', draw(line(i / count * .2 * early))));
    sheet.style.clipPath = `path("${draw(line(0))}V${sheet.offsetHeight + 50}H${(-W / n).toFixed(1)}Z")`;
  }
  // links into Find your programme land after the photo has opened
  const reach = id => id === 'programmes' && !calm ? from + pull + hold : null;
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href="#programmes"]'); if (!a || !find) return;
    const y = reach('programmes'); if (y === null) return;
    e.preventDefault(); history.pushState(null, '', '#programmes'); scrollTo({ top: y }); find.tabIndex = -1; find.focus({ preventScroll: true });
  });
  find?.addEventListener('focusin', () => { if (!calm && !settled && scrollY < from + pull - 2) scrollTo({ top: from + pull + hold }); });

  /* ---------- One loop ---------- */
  const motion = $('#motion'), research = $('#research'), departments = $('#departments'), head = $('#head');
  let paused = still, clock = 0, before = performance.now(), headY = scrollY;
  const setPaused = v => { paused = v; hero.classList.toggle('paused', v); motion.setAttribute('aria-pressed', v); motion.setAttribute('aria-label', say(v ? 'Play motion' : 'Pause motion')); };
  motion.onclick = () => setPaused(!paused); setPaused(paused);
  $('.film, .page-head .shot')?.addEventListener('click', () => { if (phone()) setPaused(!paused); }); // phones show no pause key
  function frame(now) {
    const dt = Math.min(now - before, 50); before = now;
    if (opened < 1) { opened = Math.min(1, opened + dt / 1700); shape(); }
    // the About lines rest while the photo lies over them
    if (!paused && !calm) { clock += dt; ribbons.forEach(r => { if (r.seen && !(t === 1 && r.name === 'about')) flow(r, clock); }); }
    if (bits.length) light();
    if (!calm && find) {
      if (scrollY >= from + pull) settled = true; else if (scrollY < from + pull * .55) settled = false;
      const goal = settled ? 1 : .24 * clamp((scrollY - from) / pull), s = dt / 1000;
      speed += ((goal - t) * 15 - speed * 7.8) * s; t += speed * s;
      if (Math.abs(goal - t) < .002 && Math.abs(speed) < .02) { t = goal; speed = 0; }
      // a fast scroll never leaves the section half open
      t = clamp(t, clamp((scrollY - from - pull) / hold), clamp(1 + (scrollY - from) / (view * .4)));
      wave();
    }
    // the page turns red 60% down Five departments and stays red to the end of Research
    if (research && !calm) {
      const box = (departments || research).getBoundingClientRect(), mid = innerHeight * .55;
      document.body.classList.toggle('red', box.top + (departments ? box.height * .6 : 0) < mid && research.getBoundingClientRect().bottom > mid);
    }
    header();
    requestAnimationFrame(frame);
  }
  // on a low screen the header would lie over the title of Find your programme: it waits until the title has gone
  const name = find && $('h2', find);
  const covers = () => { if (!name || t < .3) return false; const b = name.getBoundingClientRect(); return b.top < head.offsetHeight && b.bottom > 0; };
  function header() {
    if (head.classList.contains('open')) return;
    const y = scrollY, past = y > hero.offsetHeight;
    if (past !== head.classList.contains('bar')) { head.classList.toggle('bar', past); head.classList.remove('ready', 'up'); requestAnimationFrame(() => head.classList.add('ready')); }
    if (Math.abs(y - headY) > 6) { head.classList.toggle('up', y < headY && !covers()); unpeek(); headY = y; }
  }
  /* About: the statement lights up word by word (character by character in Chinese) while it moves up the screen */
  const story = $('#story'), bits = [];
  if (story && !calm) {
    const han = root.lang.startsWith('zh');
    [...story.childNodes].forEach(n => {
      if (n.nodeType !== 3) return bits.push(n);
      const parts = n.textContent.split(han ? /(?<=[^\s])(?=[^，。、\s])/ : /(\s+)/).map(t => { if (!t.trim()) return document.createTextNode(t); const s = document.createElement('span'); s.textContent = t; bits.push(s); return s; });
      n.replaceWith(...parts);
    });
    story.classList.add('dim');
  }
  let lit = -1;
  function light() {
    const b = story.getBoundingClientRect(), n = Math.round(bits.length * clamp((innerHeight * .86 - b.top) / (b.height + innerHeight * .3)));
    if (n === lit) return;
    lit = n; bits.forEach((s, i) => s.classList.toggle('lit', i < n));
  }
  const fit = () => { shape(); ribbons.forEach(r => { dress(r); if (paused) flow(r, clock); }); measure(); drawn = -1; };
  fit();
  new ResizeObserver(fit).observe(about || hero);
  addEventListener('resize', fit); addEventListener('load', fit);
  document.fonts?.ready.then(fit);

  /* ---------- Entrances ---------- */
  $$('.hero-text > *').forEach((e, i) => e.style.setProperty('--i', i));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add('in'); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.show').forEach(e => io.observe(e));

  /* Facts and figures: the digits roll like a counter, once, when the number comes into view. Afterwards it is plain text again */
  if (!still) {
    const rolls = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      rolls.unobserve(e.target);
      const wait = 150 + 110 * (+e.target.parentElement.style.getPropertyValue('--i') || 0);
      Promise.all($$('.reel i', e.target).map((r, k) => r.animate([{ transform: 'none' }, { transform: `translateY(${1 - r.children.length}em)` }],
        { duration: 1500 + 350 * k, delay: wait, easing: 'cubic-bezier(.2, .7, .15, 1)', fill: 'both' }).finished)).then(() => { e.target.textContent = e.target.dataset.n; });
    }), { rootMargin: '0px 0px -15% 0px' });
    $$('.facts-number').forEach(dd => {
      const n = dd.dataset.n = dd.textContent;
      dd.innerHTML = [...n].map(c => /\d/.test(c) ? `<span class="reel">${c}<i aria-hidden="true">${[...Array(11 + +c).keys()].map(d => `<b>${d % 10}</b>`).join('')}</i></span>` : c).join('');
      rolls.observe(dd);
    });
  }
  requestAnimationFrame(() => { hero.classList.add('in'); requestAnimationFrame(frame); });
  if (find && !calm && location.hash === '#programmes') addEventListener('load', () => scrollTo({ top: from + pull + hold, behavior: 'instant' }));

  /* ---------- Menu ---------- */
  const burger = $('.burger'), menus = $('#menus'), BASE = $('script[src$="main.js"]').src.replace(/main\.js$/, '');
  $$('.main, .sub').forEach(box => [...box.children].forEach((e, i) => e.style.setProperty('--i', i)));
  const items = $$('.item');
  items.forEach(it => { $('button', it).onclick = () => items.forEach(e => { const on = e === it && !e.classList.contains('on'); e.classList.toggle('on', on); $('button', e).setAttribute('aria-expanded', on); }); });
  const menu = open => { unpeek(true); head.classList.toggle('open', open); menus.classList.toggle('open', open); menus.style.setProperty('--bar', head.offsetHeight + 'px'); $('#main').inert = open; burger.setAttribute('aria-expanded', open); $('span', burger).textContent = say(open ? 'Close' : 'Menu'); root.style.overflow = open ? 'hidden' : ''; };
  burger.onclick = () => menu(!head.classList.contains('open'));
  menus.addEventListener('click', e => { if (e.target.closest('a')) menu(false); }, true);
  addEventListener('keydown', e => { if (e.key === 'Escape' && head.classList.contains('open')) { menu(false); burger.focus(); } });
  const wide = matchMedia('(min-width: 1181px)');
  wide.onchange = () => { if (head.classList.contains('open')) menu(false); unpeek(true); };
  // computer: the main items in the bar open their own part of the Menu, with a photo that follows the link you point at
  const tops = $$('.tops > a').map(a => {
    const top = document.createElement('button');
    top.type = 'button'; top.className = 'top';
    top.setAttribute('aria-expanded', false); top.setAttribute('aria-controls', 'menus');
    top.innerHTML = a.innerHTML + '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    a.replaceWith(top);
    return top;
  });
  let wait, gone, peeked = -1, touch = false;
  $$('.drop > div').forEach(box => [...box.children].forEach((a, i) => a.style.setProperty('--i', i)));
  const pic = document.createElement('div'), card = document.createElement('div');
  pic.className = 'pic'; pic.setAttribute('aria-hidden', true); pic.append(card);
  $('.wrap', menus).prepend(pic);
  let line = '', photo = '', title = '';
  const put = (tag, text) => { $(tag, card)?.remove(); const e = document.createElement(tag); e.textContent = text; card.append(e); };
  function show(name, src, text) {
    if (name !== title) { title = name; put('b', name); line = ''; }
    if (text !== line) { line = text; put('p', text); }
    if (src === photo) return;
    photo = src;
    const img = new Image(); img.alt = ''; img.src = BASE + 'photos/menu/' + src + '.webp';
    const add = () => { if (photo !== src) return; card.before(img); setTimeout(() => { while (img.previousSibling) img.previousSibling.remove(); }, 800); };
    img.decode().then(add, add);
  }
  const first = it => show($('button', it).textContent, $('a', it).dataset.photo, it.dataset.line);
  items.forEach(it => {
    $$('.drop a', it).forEach(a => a.onmouseenter = a.onfocus = () => { if (peeked >= 0) show($('button', it).textContent, a.dataset.photo, a.dataset.line); });
    $('.drop', it).onmouseleave = () => { if (it === items[peeked]) first(it); };
  });
  function mark(n) {
    peeked = n;
    if (n >= 0) { first(items[n]); $$('.drop a', items[n]).forEach(a => { new Image().src = BASE + 'photos/menu/' + a.dataset.photo + '.webp'; }); }
    tops.forEach((t, i) => t.setAttribute('aria-expanded', i === n));
    items.forEach((it, i) => { it.classList.toggle('on', i === n); $('button', it).setAttribute('aria-expanded', i === n); });
  }
  function peek(n) {
    clearTimeout(wait); clearTimeout(gone);
    if (n === peeked) return;
    if (peeked < 0) { menus.style.setProperty('--bar', head.getBoundingClientRect().bottom + 'px'); menus.classList.add('peek'); menus.offsetHeight; }
    mark(n); menus.classList.add('half');
  }
  function unpeek(now) {
    clearTimeout(wait);
    if (!menus.classList.contains('peek')) return;
    menus.classList.remove('half'); peeked = -1; tops.forEach(t => t.setAttribute('aria-expanded', false));
    clearTimeout(gone);
    const end = () => { menus.classList.remove('peek'); mark(-1); };
    if (now === true) end(); else gone = setTimeout(end, 460);
  }
  const mouse = f => e => { if (e.pointerType === 'mouse' && !head.classList.contains('open')) f(); };
  tops.forEach((top, n) => {
    // a short wait, so passing over the bar opens nothing
    top.onpointerenter = mouse(() => { clearTimeout(wait); wait = setTimeout(() => peek(n), peeked < 0 ? 160 : 110); });
    top.onpointerleave = mouse(() => { clearTimeout(wait); wait = setTimeout(unpeek, 280); });
    // a mouse has already opened it, so a click must not close it; a finger or a key switches it
    top.onclick = e => {
      if (peeked === n && (touch || !e.detail)) return unpeek();
      peek(n);
      if (!e.detail) $('a', items[n]).focus();
    };
  });
  menus.onpointerenter = mouse(() => clearTimeout(wait));
  menus.onpointerleave = mouse(() => { if (peeked >= 0) wait = setTimeout(unpeek, 280); });
  menus.addEventListener('focusout', e => { if (peeked >= 0 && e.relatedTarget && !menus.contains(e.relatedTarget)) unpeek(); });
  addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; if (peeked >= 0 && !e.target.closest('.top, .menus')) unpeek(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && peeked >= 0) { const top = tops[peeked]; unpeek(); top.focus(); } });

  /* ---------- Level cards ----------
     The number of a card changes while its wave is open (about .45 s to .95 s after the click). pages.js uses it too. */
  window.countTo = (b, n, text) => {
    const was = b.total, out = $('.small', b), i = [...b.parentNode.children].indexOf(b);
    if (was === n) return;
    b.total = n; clearInterval(b.tick); b.classList.remove('recount');
    if (was === undefined || still) { out.textContent = text(n); return; }
    b.style.setProperty('--n', i); void b.offsetWidth; b.classList.add('recount');
    b.onanimationend = e => { if (e.animationName === 'on-wave') b.classList.remove('recount'); };
    const start = performance.now() + i * 90 + 330;
    b.tick = setInterval(() => { const v = clamp((performance.now() - start) / 420); out.textContent = text(Math.round(was + (n - was) * v)); if (v === 1) clearInterval(b.tick); }, 30);
  };

  /* ---------- Programmes ---------- */
  if ($('#finder')) {
  const NAMES = { sd: say('Sub-degree'), ug: say('Undergraduate'), pg: say('Postgraduate'), pdp: say('Professional development') };
  const all = PROGRAMMES.map(([name, level, local, non, id, en = '']) => ({ name, level, local, non, id, en }));
  const state = { region: 'all', level: '', q: '' };
  const q = $('#q'), list = $('#suggest'), found = $('#found'), levels = $$('.level'), filter = $('#filter'), who = $('#who');
  const open = p => state.region === 'all' || p[state.region];
  const match = text => { const parts = text.toLowerCase().split(/\s+/).filter(Boolean); return all.filter(p => open(p) && parts.every(w => (p.name + ' ' + NAMES[p.level] + ' ' + p.en).toLowerCase().includes(w))); };
  const node = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
  const many = n => W.programme ? n ? `${n} ${W.programme}` : W.none : `${n || 'No'} programme${n === 1 ? '' : 's'}`;
  function paint() {
    $$('[data-region]').forEach(b => b.setAttribute('aria-pressed', b.dataset.region === state.region));
    $('span', filter).textContent = say({ all: 'Filter', local: 'Local student', non: 'Non-local student' }[state.region]); filter.classList.toggle('set', state.region !== 'all');
    levels.forEach(b => {
      const n = all.filter(p => p.level === b.dataset.level && open(p)).length;
      countTo(b, n, many);
      b.setAttribute('aria-expanded', !state.q && state.level === b.dataset.level);
    });
    document.body.style.overflowAnchor = 'none'; setTimeout(() => { document.body.style.overflowAnchor = ''; }, 300); // the browser must not scroll along when the list opens
    found.hidden = !state.q && !state.level;
    if (found.hidden) return;
    const hits = state.q ? match(state.q) : all.filter(p => p.level === state.level && open(p));
    const whom = { all: '', local: say(' for local students'), non: say(' for non-local students') }[state.region];
    const clear = node('button', say('Close list')); clear.type = 'button'; clear.onclick = () => { const b = levels.find(e => e.dataset.level === state.level); state.q = state.level = q.value = ''; paint(); (b || q).focus({ preventScroll: true }); };
    $('#count').replaceChildren(many(hits.length) + whom + (state.q ? say(' found for “{}”', state.q) : say(' at {} level', NAMES[state.level].toLowerCase())), clear);
    $('#results').replaceChildren(...hits.map((p, i) => { const li = node('li', ''), a = node('a', p.name); a.href = p.id === 4788 ? (root.dataset.base ?? 'pages/') + 'programme.html' : `https://www.eduhk.hk/fehd/${W.path || 'en'}/programmes.php?id=${p.id}`; li.append(a); li.style.setProperty('--n', i); return li; }));
    found.classList.remove('fresh'); void found.offsetWidth; found.classList.add('fresh');
    const top = found.getBoundingClientRect().top; // a list that opens low on the screen moves up into view
    if (top > innerHeight * .7) scrollBy({ top: top - innerHeight * .3, behavior: still ? 'instant' : 'smooth' });
  }
  const more = $('button.or'); more.onclick = () => more.setAttribute('aria-expanded', more.ariaExpanded === 'false'); // phones: the four levels open and close
  const ask = v => { who.hidden = !v; filter.setAttribute('aria-expanded', v); };
  filter.onclick = () => ask(who.hidden);
  $$('[data-region]').forEach(b => { b.onclick = () => { state.region = b.dataset.region; paint(); ask(false); filter.focus({ preventScroll: true }); }; });
  addEventListener('pointerdown', e => { if (!who.hidden && !e.target.closest('#who, #filter')) ask(false); });
  $('#finder').addEventListener('focusout', e => { if (!who.hidden && e.relatedTarget && !e.relatedTarget.closest('#who, #filter')) ask(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !who.hidden) { ask(false); filter.focus(); } });
  levels.forEach(b => { b.onclick = () => { state.level = !state.q && state.level === b.dataset.level ? '' : b.dataset.level; state.q = q.value = ''; paint(); }; });
  let pick = -1;
  const close = () => { list.hidden = true; pick = -1; q.setAttribute('aria-expanded', false); q.removeAttribute('aria-activedescendant'); };
  const search = text => { close(); q.value = state.q = text.trim(); state.level = ''; paint(); };
  q.oninput = () => {
    const hits = q.value.trim().length > 1 ? match(q.value).slice(0, 6) : [];
    if (!hits.length) return close();
    pick = -1; q.removeAttribute('aria-activedescendant');
    list.replaceChildren(...hits.map((p, i) => { const li = node('li', p.name); li.id = 's' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', false); li.onpointerdown = e => { e.preventDefault(); search(p.name); }; return li; }));
    list.hidden = false; q.setAttribute('aria-expanded', true);
  };
  q.onblur = close;
  q.onkeydown = e => {
    const rows = [...list.children];
    if (e.key === 'Escape') return close();
    if (list.hidden || !/^Arrow(Up|Down)$/.test(e.key)) return;
    e.preventDefault(); pick = (pick + (e.key === 'ArrowDown' ? 1 : pick < 0 ? 0 : -1) + rows.length) % rows.length;
    rows.forEach((li, i) => li.setAttribute('aria-selected', i === pick)); q.setAttribute('aria-activedescendant', 's' + pick); rows[pick].scrollIntoView({ block: 'nearest' });
  };
  $('#finder').onsubmit = e => { e.preventDefault(); search(pick > -1 && !list.hidden ? list.children[pick].textContent : q.value); };
  paint();
  }

  /* ---------- News ---------- */
  if ($('#newsTabs')) {
  const news = $$('#newsList li'), tabs = $$('#newsTabs button');
  const filter = cat => { let n = 0; tabs.forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === cat)); news.forEach(li => { li.hidden = !((!cat || li.dataset.cat === cat) && n++ < 3); }); };
  tabs.forEach(b => { b.onclick = () => filter(b.dataset.cat); });
  filter('');
  }

  /* ---------- Five departments: one photo frame in the middle column, between the names and the texts. It opens when the section arrives,
     follows the pointer up and down and rolls to the photo of the next row ---------- */
  const depts = $('#depts');
  if (depts) {
    const rows = $$('.dept', depts), frame = document.createElement('div'), strip = document.createElement('div');
    frame.className = 'float'; frame.ariaHidden = 'true'; frame.append(strip); depts.after(frame); depts.parentElement.style.position = 'relative';
    rows.forEach(r => { const i = $('.shot img', r).cloneNode(); i.style.objectPosition = getComputedStyle($('.shot', r)).getPropertyValue('--at'); strip.append(i); });
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
    const put = () => { frame.style.translate = `${x}px ${y}px`; };
    const step = () => { raf = 0; const e = still ? 1 : .16; x += (tx - x) * e; y += (ty - y) * e; put(); if (Math.abs(tx - x) + Math.abs(ty - y) > .3) raf = requestAnimationFrame(step); };
    const aim = cy => {
      const b = frame.parentElement.getBoundingClientRect(), l = depts.getBoundingClientRect(), fw = frame.offsetWidth, fh = frame.offsetHeight;
      const n = $('.dept-name', depts).getBoundingClientRect(), t = $('.text', depts).getBoundingClientRect();
      tx = (n.right + t.left) / 2 - b.left - fw / 2;
      ty = Math.max(l.top - b.top, Math.min(l.bottom - b.top - fh, cy - b.top - fh / 2));
      if (!frame.classList.contains('on')) { x = tx; y = ty; put(); }
      if (!raf) raf = requestAnimationFrame(step);
    };
    const open = i => { strip.style.translate = `0 ${-100 * i}%`; frame.classList.add('on'); };
    const park = i => { const b = rows[i].getBoundingClientRect(); aim(b.top + b.height / 2); open(i); };
    rows.forEach((r, i) => {
      r.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { aim(e.clientY); open(i); } });
      r.addEventListener('focus', () => { if (r.matches(':focus-visible')) park(i); });
    });
    depts.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') aim(e.clientY); });
    new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); if (!frame.classList.contains('on')) park(0); } }, { threshold: .35 }).observe(depts);
    addEventListener('resize', () => { if (frame.classList.contains('on')) park(Math.max(0, rows.findIndex(r => r.matches(':hover')))); });
  }

  /* ---------- Subscribe ---------- */
  const popup = $('#popup'), form = $('form', popup), done = $('#popDone');
  $('#subscribe').onclick = () => { form.hidden = false; done.hidden = true; form.reset(); popup.showModal(); };
  $('.x', popup).onclick = () => popup.close();
  popup.onclick = e => { if (e.target === popup) popup.close(); };
  form.onsubmit = e => { e.preventDefault(); form.hidden = true; done.hidden = false; };
})();
