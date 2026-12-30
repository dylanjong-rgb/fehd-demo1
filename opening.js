/* Homepage hero: scroll-driven opening. main.js runs first and owns the header, the lines and the pause button.
   Every position is worked out from one number, p: how far the opening has been scrolled, 0 to 1. */
(() => {
  const $ = s => document.querySelector(s), hero = $('.opening');
  if (!hero) return;
  const moving = document.documentElement.classList.contains('move');
  const first = $('.o-first'), ring = $('.o-ring'), sides = [...document.querySelectorAll('.o-side')], pic = $('.o-pic'), rows = [...document.querySelectorAll('.o-line')], say = $('.o-say');
  const names = $('.o-names'), cue = $('.o-cue'), lines = $('.o-first .lines'), emblem = $('.o-logo svg'), film = $('.o-film'), red = $('.o-red'), sound = $('#sound');
  const opener = pic.firstElementChild, cards = [sides[0], sides[1]].map(e => e.firstElementChild), movie = film.querySelector('video');
  const clamp = v => Math.min(1, Math.max(0, v)), smooth = v => v * v * (3 - 2 * v), part = (p, a, b) => clamp((p - a) / (b - a)), mix = (a, b, v) => a + (b - a) * v;
  const paused = () => hero.classList.contains('paused');
  const LENS = 1500; // same as perspective in opening.css

  /* ---------- Films ---------- */
  const run = (v, on) => { if (on === !v.paused) return; if (on) v.play().catch(() => {}); else v.pause(); };
  const folder = opener.src.replace(/[^/]*$/, ''); // the Chinese pages lie one folder deeper
  // the sound of the film is a file of its own: it starts on the first screen and runs on while the pictures change. The videos stay silent
  const voice = new Audio(), motion = $('#motion');
  let loud = false, synced = 0;
  voice.preload = 'none'; voice.loop = true; voice.src = folder + 'sound.m4a';
  sound.onclick = () => {
    loud = !loud; sound.setAttribute('aria-pressed', loud); hero.classList.toggle('loud', loud);
    if (loud && paused()) motion.click();
    if (loud && now >= T.open[0]) voice.currentTime = movie.currentTime;
    run(voice, loud);
  };
  function hear() {
    run(voice, loud && !paused());
    // the picture follows the sound
    if (loud && !movie.paused && movie.readyState > 2 && !movie.seeking && !voice.paused && performance.now() > synced && movie.seekable.length && movie.seekable.end(0) > voice.currentTime && Math.abs(movie.currentTime - voice.currentTime) > .25) { movie.currentTime = voice.currentTime + .1; synced = performance.now() + 2000; }
  }
  pic.onclick = () => motion.click(); // a click on the film pauses everything
  opener.addEventListener('timeupdate', () => { if (+opener.dataset.skip && opener.currentTime < opener.dataset.skip) opener.currentTime = opener.dataset.skip; });
  const toFilm = $('#toFilm');
  toFilm.onclick = e => { e.preventDefault(); if (movie.currentTime) movie.currentTime = 0; if (loud) voice.currentTime = 0; if (moving) scrollTo({ top: hero.offsetTop + track * .97 }); else { film.scrollIntoView({ block: 'center' }); if (paused()) motion.click(); } };

  /* ---------- Phones, tablets and less motion: a card, then the film with its own keys. Nothing follows the scroll ---------- */
  function plain() {
    canvas.remove(); hero.classList.add('plain');
    const bigger = $('#bigger'), inView = new Map([[opener, false], [movie, false]]); let timer = 0;
    // a film runs only while it can be seen
    const update = () => inView.forEach((seen, v) => {
      if (movie.controls) return;
      if (!seen || paused()) return v.pause();
      if (v.paused) v.play().catch(() => { if (!v.muted) { hearIt(false); v.play().catch(() => {}); } }); // some phones start a film only without sound
    });
    const hearIt = v => { loud = v; movie.muted = !v; sound.setAttribute('aria-pressed', v); };
    // the keys fade while the film runs; a tap on the film brings them back
    const wake = () => { clearTimeout(timer); hero.classList.remove('quiet'); timer = setTimeout(() => { if (!movie.paused) hero.classList.add('quiet'); }, 3000); };
    new IntersectionObserver(es => { es.forEach(e => { if (e.target === movie && e.isIntersecting && !inView.get(movie)) wake(); inView.set(e.target, e.isIntersecting); }); update(); }, { threshold: .3 }).observe(movie);
    new IntersectionObserver(es => { inView.set(opener, es.at(-1).isIntersecting); update(); }, { threshold: .1 }).observe(opener);
    motion.addEventListener('click', () => { update(); wake(); });
    sound.onclick = () => { hearIt(!loud); if (loud && paused()) motion.click(); wake(); };
    movie.onclick = () => { if (hero.classList.contains('quiet')) wake(); else if (!movie.paused) hero.classList.add('quiet'); };
    // full screen is the browser's own player, turned sideways where the phone allows it
    bigger.hidden = !(movie.requestFullscreen || movie.webkitEnterFullscreen);
    bigger.onclick = () => {
      movie.controls = true;
      if (movie.requestFullscreen) movie.requestFullscreen().then(() => screen.orientation?.lock?.('landscape').catch(() => {}), leave); else movie.webkitEnterFullscreen();
    };
    function leave() {
      const stopped = movie.paused && !!movie.requestFullscreen; // an iPhone always stops the film when its player closes
      movie.controls = false; hearIt(!movie.muted); inView.set(movie, true);
      if (stopped !== paused()) motion.click(); else update();
      wake(); setTimeout(() => film.scrollIntoView({ block: 'center', behavior: 'instant' }), 300); // turning the phone moves the page
    }
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && movie.controls) leave(); });
    movie.addEventListener('webkitendfullscreen', () => { if (!movie.requestFullscreen) leave(); });
  }

  /* ---------- Moving colour behind the title ---------- */
  const canvas = $('.o-first canvas'), gl = moving && canvas.getContext('webgl', { antialias: false });
  let draw = null;
  if (gl) {
    const make = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, make(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(prog, make(gl.FRAGMENT_SHADER, `precision mediump float;uniform vec2 r,m;uniform float t;
      void blob(inout vec3 c,inout float s,vec2 u,vec2 at,float size,vec3 col){float d=distance(u,at),w=exp(-d*d/(size*size));c+=col*w;s+=w;}
      void main(){vec2 st=gl_FragCoord.xy/r,u=st;float k=t*.22;
        u+=.09*vec2(sin(st.y*4.+k*2.)+.5*sin(st.y*7.-k*1.6+st.x*3.),cos(st.x*4.-k*1.8)+.5*cos(st.x*6.+k*1.4+st.y*3.));
        u+=(st-m)*exp(-distance(st,m)*1.8)*.22;
        vec3 c=vec3(0.);float s=0.;
        blob(c,s,u,vec2(-.05,0.),.42,vec3(.27,.05,.21));blob(c,s,u,vec2(.1,1.05),.4,vec3(.50,.07,.13));
        blob(c,s,u,vec2(.4+.06*sin(k),.55),.4,vec3(.61,.1,.145));blob(c,s,u,vec2(.6+.06*cos(k*1.3),-.05),.36,vec3(.42,.06,.24));
        blob(c,s,u,vec2(.95+.05*sin(k*1.4),.95),.42,vec3(.83,.2,.1));blob(c,s,u,vec2(1.05,.2+.06*cos(k)),.32,vec3(.66,.12,.13));
        c/=max(s,.0001);c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.025;
        gl_FragColor=vec4(c,1.);}`));
    gl.linkProgram(prog);
    if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      const U = n => gl.getUniformLocation(prog, n), r = U('r'), m = U('m'), t = U('t');
      canvas.width = 480; canvas.height = 300; gl.viewport(0, 0, 480, 300); gl.uniform2f(r, 480, 300); // soft colour needs few pixels
      draw = (now, x, y) => { gl.uniform1f(t, now / 1000); gl.uniform2f(m, x, 1 - y); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    } else canvas.remove();
  }
  if (!moving) return plain();

  /* ---------- The emblem as an opening: its points, in the units of the logo file ---------- */
  const shape = (d => {
    const out = []; let x = 0, y = 0, sx = 0, sy = 0, hx = 0, hy = 0;
    for (const [, k, rest] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
      const n = (rest.match(/-?(?:\d+\.\d+|\.\d+|\d+)/g) || []).map(Number), K = k.toUpperCase(), rel = k !== K, X = v => rel ? x + v : v, Y = v => rel ? y + v : v;
      if (K === 'Z') { out.push(['Z']); x = sx; y = sy; hx = x; hy = y; continue; }
      const size = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4 }[K];
      for (let i = 0; i < n.length; i += size) {
        const v = n.slice(i, i + size); let c = null;
        if (K === 'C') c = [X(v[0]), Y(v[1]), X(v[2]), Y(v[3]), X(v[4]), Y(v[5])];
        else if (K === 'S') c = [2 * x - hx, 2 * y - hy, X(v[0]), Y(v[1]), X(v[2]), Y(v[3])];
        if (c) { out.push(['C', ...c]); [hx, hy, x, y] = c.slice(2); continue; }
        if (K === 'H') x = X(v[0]); else if (K === 'V') y = Y(v[0]); else { const a = X(v[0]), b = Y(v[1]); x = a; y = b; }
        hx = x; hy = y; out.push([K === 'M' && !i ? 'M' : 'L', x, y]); if (K === 'M' && !i) { sx = x; sy = y; }
      }
    }
    return out;
  })($('.o-logo path').getAttribute('d'));
  const MID = [74.1, 75.9], DOOR = [74, 59.5], CLEAR = 9.4; // DOOR is the widest solid part of the emblem: growing from there never ends in a hole
  const cut = (s, px, py) => shape.map(([k, ...v]) => k + v.map((n, i) => (i % 2 ? py + (n - DOOR[1]) * s : px + (n - DOOR[0]) * s).toFixed(1)).join(' ')).join('');

  /* ---------- Sizes ---------- */
  let track = 1, W = 0, H = 0, bar = 0, cw = 0, ch = 0, radius = 0, back = 0, full = [0, 0], start = [0, 0, 0, 0], logo = 0, small = false;
  function measure() {
    const css = getComputedStyle(hero), pad = parseFloat(css.getPropertyValue('--pad'));
    W = document.documentElement.clientWidth; H = innerHeight; small = W <= 900; bar = parseFloat(css.marginTop);
    [first, pic].forEach(e => e.removeAttribute('style'));
    cw = sides[0].offsetWidth; ch = sides[0].offsetHeight; radius = cw * .62; back = cw * .95; logo = emblem.clientWidth / 120;
    full = [W - pad * 2, first.offsetHeight]; start = [pic.offsetWidth, pic.offsetHeight, pic.offsetLeft + pic.offsetWidth / 2 - full[0] / 2, pic.offsetTop + pic.offsetHeight / 2 - full[1] / 2];
    hero.style.setProperty('--mid', pic.offsetTop + parseFloat(getComputedStyle(rows[0]).fontSize) * .5 + 32 + 'px');
    Object.assign(pic.style, { inset: '50% auto auto 50%', margin: 0, });
    track = hero.offsetHeight - H; drawn = -1;
  }

  /* ---------- One picture of the opening ---------- */
  let drawn = -1, tx = 0, ty = 0, mx = .5, my = .5, seen = '', enter = 0;
  const T = { turn: [0, .27], out: [.17, .31], spin: [.24, .68], open: [.66, .9] };
  function pose(p) {
    const turn = smooth(part(p, ...T.turn)), out = smooth(part(p, ...T.out)), s = part(p, ...T.spin), open = part(p, ...T.open), rest = 1 - turn, late = 1 - enter;
    // one flowing turn: it slows down a little at every card but never stops
    const spin = mix(s, smooth(s), .55), angle = -270 * (spin - Math.sin(spin * 6 * Math.PI) / (6 * Math.PI) * .55);
    ring.style.transform = `translateZ(${-back * open * open}px) rotateY(${angle}deg)`;
    first.style.width = mix(full[0], ch, turn) + 'px'; first.style.height = mix(full[1], cw, turn) + 'px';
    first.style.transform = `translateY(${-(bar / 2) * rest}px) rotateZ(${turn * 90}deg) translateZ(${radius * out + 1}px)`;
    sides.forEach((e, i) => { e.style.transform = `rotateY(${(i + 1) * 90}deg) translateZ(${radius * out}px) scaleX(${Math.max(out, .001)})`; e.style.visibility = out > 0 ? 'visible' : 'hidden'; });
    // the card turns around the film: the film stays level and grows into the first card. On arrival it comes down from the full card
    const w = mix(mix(start[0], cw * 1.02, turn), full[0], late), h = mix(mix(start[1], ch * 1.02, turn), full[1], late);
    pic.style.width = w + 'px'; pic.style.height = h + 'px'; pic.style.borderRadius = 28 * rest + 'px'; pic.style.setProperty('--shade', rest * enter);
    pic.style.transform = `translate(-50%, -50%) translate(${start[2] * rest * enter}px, ${start[3] * rest * enter}px) rotateZ(${-turn * 90}deg) perspective(1400px) rotateX(${tx * rest}deg) rotateY(${ty * rest}deg)`;
    const gone = smooth(part(p, 0, .13)), left = (1 - gone) * enter;
    rows.forEach((r, i) => { const way = i && small ? 1 : -1; r.style.transform = `translate(${way * (gone * 22 + late * 9) - ty * .1 * way}vw, ${way * gone * 30}%)`; r.style.opacity = left; });
    say.style.opacity = cue.style.opacity = lines.style.opacity = Math.max(0, 1 - part(p, 0, .08)) * enter; first.classList.toggle('off', left < .5); hero.classList.toggle('home', p < .06);
    names.style.translate = `${-150 * p}vw -50%`; // the names of the departments pass while the ring turns
    names.style.opacity = smooth(part(p, .14, .28)) * (1 - part(p, .56, .65));

    const on = p >= T.open[0];
    film.style.visibility = on ? 'visible' : 'hidden'; emblem.style.visibility = on ? 'hidden' : 'inherit';
    if (!on) sides[2].style.opacity = 1;
    else {
      sides[2].style.opacity = 1 - part(open, .05, .3); // nothing shows through the holes of the emblem
      const e = smooth(open), s0 = logo * LENS / (LENS - radius), s1 = Math.hypot(W, H) / 2 / CLEAR, s = s0 * (s1 / s0) ** e;
      film.style.clipPath = open < 1 ? `path("${cut(s, W / 2 + (DOOR[0] - MID[0]) * s0 * (1 - e), H / 2 + (DOOR[1] - MID[1]) * s0 * (1 - e))}")` : 'none';
      red.style.opacity = 1 - smooth(part(open, .04, .42));
      movie.style.transform = `scale(${1.12 - .12 * e})`;
    }
    const PLANE = 2.7; // the first shot carries both logos: it is only shown while the picture is wide enough for them
    opener.dataset.skip = p > .08 ? PLANE : 0; if (p > .08 && opener.currentTime < PLANE && opener.readyState > 1) opener.currentTime = PLANE;
    const go = !paused(); run(opener, go && p < T.spin[0] + .2); run(cards[0], go && p > .1 && p < .62); run(cards[1], go && p > .24 && p < .74);
    run(movie, go && p > .6);
    hero.classList.toggle('full', open === 1);
    ring.style.opacity = open === 1 ? 0 : ''; // not visibility: the buttons stay in reach of the keyboard
  }

  /* ---------- One loop ---------- */
  let now = 0, speed = 0, x = .5, y = .5, last = 0, born = 0, was = null;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { x = e.clientX / W; y = e.clientY / H; } }, { passive: true });
  const goal = () => clamp((scrollY - hero.offsetTop + bar) / (track + bar));
  function loop(time) {
    const dt = Math.min(time - last, 50) / 1000; last = time; born ||= time;
    if (scrollY < hero.offsetTop + hero.offsetHeight - H * .2) {
      // a spring without bounce follows the wheel, so single wheel steps become one movement
      const g = goal(), f = 11; for (let i = 0; i < 4; i++) { speed += ((g - now) * f * f - 2 * f * speed) * dt / 4; now = clamp(now + speed * dt / 4); }
      if (Math.abs(g - now) < .0002 && Math.abs(speed) < .001) { now = g; speed = 0; }
      const calm = paused() ? 0 : 1, k = 1 - Math.exp(-dt / .14), e = clamp((time - born - 250) / 1300); enter = Math.max(1 - (1 - e) ** 4, now > .02 ? 1 : 0);
      tx += ((.5 - y) * 6 * calm - tx) * k; ty += ((x - .5) * 8 * calm - ty) * k; mx += (x - mx) * k; my += (y - my) * k;
      const key = now.toFixed(5) + enter.toFixed(4) + paused() + (now < T.turn[1] ? tx.toFixed(2) + ty.toFixed(2) : '');
      if (key !== seen || drawn < 0) { seen = key; drawn = 1; pose(now); }
      if (draw && now < T.turn[1] && (!paused() || drawn < 2)) { draw(time, mx, my); drawn = 2; }
      was = true; hear();
    } else if (was) { was = false; now = 1; speed = 0; seen = ''; pose(1); voice.pause(); movie.pause(); }
    requestAnimationFrame(loop);
  }
  // a keyboard user who tabs back to the buttons sees them again
  say.addEventListener('focusin', () => { if (now > .05) scrollTo({ top: 0 }); });
  measure(); now = goal(); if (now > .02) enter = 1; pose(now); addEventListener('resize', measure); addEventListener('load', measure); document.fonts?.ready.then(measure);
  requestAnimationFrame(loop);
})();
