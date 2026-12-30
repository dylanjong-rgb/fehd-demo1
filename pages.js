/* Interaction for the inner pages. main.js runs first (menu, lines, entrances, subscribe). */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const W = window.WORDS || {}, say = (s, v = '') => (W[s] ?? s).replace('{}', v); // WORDS: Chinese pages only, from tc/ or sc/programmes.js
  const ARROW = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const words = s => s.toLowerCase().split(/\s+/).filter(Boolean);
  const has = (text, q) => words(q).every(w => text.toLowerCase().includes(w));
  const many = (n, one) => W[one] ? n ? `${n} ${W[one]}` : say('No results. Try fewer words or another filter.') : `${n || 'No'} ${n === 1 ? one : one === 'person' ? 'people' : one.replace(/y$/, 'ie') + 's'}`;
  const pageOf = id => id === 4788 ? 'programme.html' : `https://www.eduhk.hk/fehd/${W.path || 'en'}/programmes.php?id=${id}`;

  /* rows with an arrow, used by the path list and the site search */
  function row(name, href, tags = []) {
    const li = el('li'), a = el('a'); a.href = href;
    a.append(el('span', 'item-title', name));
    const t = el('span', 'tags'); tags.forEach(x => t.append(el('span', '', x))); a.append(t);
    a.insertAdjacentHTML('beforeend', ARROW); li.append(a); return li;
  }

  /* ---------- Path list: programmes by level ---------- */
  $$('.paths').forEach(box => {
    const tabs = $$('[role=tab]', box), list = $('.rows', box), all = $('.show-all', box), state = { level: tabs[0].dataset.level, region: 'all', full: false };
    const paint = () => {
      tabs.forEach(b => { const on = b.dataset.level === state.level; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on) { $('.about-level', box).textContent = b.dataset.text; list.setAttribute('aria-labelledby', b.id); } });
      $$('.stack img', box).forEach(i => i.classList.toggle('on', i.dataset.level === state.level));
      $$('[data-area]', box).forEach(b => b.setAttribute('aria-pressed', b.dataset.area === state.region));
      tabs.forEach(b => countTo(b, PROGRAMMES.filter(p => p[1] === b.dataset.level && (state.region === 'all' || p[state.region === 'local' ? 2 : 3])).length, n => many(n, 'programme')));
      const hits = PROGRAMMES.filter(p => p[1] === state.level && (state.region === 'all' || p[state.region === 'local' ? 2 : 3]));
      const shown = state.full ? hits : hits.slice(0, 10);
      list.replaceChildren(); let mode;
      shown.forEach(p => { const m = MODES[p[4]]; if (m && m !== mode) { const g = el('li'); g.append(el('h3', 'group', m)); list.append(g); mode = m; } list.append(row(p[0], pageOf(p[4]), [p[2] && say('Local'), p[3] && say('Non-local')].filter(Boolean))); });
      if (!hits.length) list.append(el('li', 'state', say('No programmes for these students at this level.')));
      all.hidden = hits.length <= 10 || state.full; all.textContent = say('Show all {}', hits.length);
    };
    tabs.forEach((b, i) => {
      b.onclick = () => { state.level = b.dataset.level; state.full = false; paint(); };
      b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; n.click(); n.focus(); } };
    });
    $$('[data-area]', box).forEach(b => { b.onclick = () => { state.region = b.dataset.area; paint(); }; });
    all.onclick = () => { state.full = true; paint(); $$('a', list)[10]?.focus({ preventScroll: true }); };
    const want = tabs.find(b => '#' + b.dataset.level === location.hash); if (want) state.level = want.dataset.level;
    paint();
  });

  /* ---------- Name list: the photo follows the name ---------- */
  $$('.names').forEach(box => {
    const links = $$('a', box), pics = $$('.stack img', box);
    const on = i => { links.forEach((a, n) => a.classList.toggle('on', n === i)); pics.forEach((p, n) => p.classList.toggle('on', n === i)); };
    links.forEach((a, i) => { a.onpointerenter = a.onfocus = () => on(i); });
    // on a touch screen the name nearest the middle of the screen is the active one
    if (matchMedia('(hover: none)').matches) addEventListener('scroll', () => { const y = links.map(a => Math.abs(a.getBoundingClientRect().top - innerHeight * .5)); on(y.indexOf(Math.min(...y))); }, { passive: true });
    on(0);
  });

  /* ---------- Lists with search and filters ----------
     [data-list] holds items with data-text. Menus and buttons carry data-by; a button also has data-value ('' = all). Level cards show how many items they would give. */
  $$('[data-list]').forEach(box => {
    const items = $$('[data-text]', box), out = $('.state', box), q = $('input[type=search]', box), picks = $$('select[data-by]', box), tabs = $$('[data-tab]', box), keys = $$('button[data-by]', box), clear = $('.clear-all', box), more = $('.show-all', box), step = +box.dataset.list || 1e9;
    let tab = tabs.find(b => b.getAttribute('aria-pressed') === 'true')?.dataset.tab ?? '', limit = step;
    const chosen = {}, first = tab, fits = (e, by, v) => !v || (e.dataset[by] || '').split('|').includes(v);
    const paint = () => {
      const pass = (e, but) => (!q || has(W.path ? e.dataset.text + ' ' + e.textContent : e.dataset.text, q.value)) && picks.every(s => fits(e, s.dataset.by, s.value)) && Object.keys(chosen).every(by => by === but || fits(e, by, chosen[by])) && (!tab || fits(e, 'tag', tab));
      const hits = items.filter(e => pass(e));
      keys.forEach(b => {
        const { by, value } = b.dataset; b.setAttribute('aria-pressed', (chosen[by] || '') === value);
        if (b.classList.contains('level')) countTo(b, items.filter(e => pass(e, by) && fits(e, by, value)).length, n => many(n, box.dataset.one));
      });
      if (clear) clear.hidden = !(q?.value || picks.some(s => s.value) || Object.values(chosen).some(Boolean) || tab !== first);
      items.forEach(e => { e.hidden = true; }); hits.slice(0, limit).forEach(e => { e.hidden = false; });
      $$('[data-group]', box).forEach(g => { g.hidden = !$$('[data-text]:not([hidden])', g).length; });
      if (out) out.textContent = hits.length ? many(hits.length, box.dataset.one) : box.dataset.none || (W.path ? many(0, box.dataset.one) : `No ${box.dataset.one}s found. Try fewer words or another filter.`);
      if (more) more.hidden = hits.length <= limit;
      tabs.forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab));
    };
    const again = () => { limit = step; paint(); };
    if (q) q.oninput = again;
    picks.forEach(s => { s.onchange = again; });
    keys.forEach(b => { b.onclick = () => { const { by, value } = b.dataset; chosen[by] = b.classList.contains('level') && chosen[by] === value ? '' : value; again(); }; });
    if (clear) clear.onclick = () => { if (q) q.value = ''; picks.forEach(s => { s.value = ''; }); Object.keys(chosen).forEach(by => { chosen[by] = ''; }); tab = first; again(); (q || box).focus({ preventScroll: true }); };
    tabs.forEach(b => { b.onclick = () => { tab = b.dataset.tab; again(); }; });
    if (more) more.onclick = () => { limit += step; paint(); };
    paint();
  });

  /* ---------- Site search ---------- */
  const find = $('#siteSearch');
  if (find) {
    const input = $('input', find), list = $('#siteResults'), out = $('#siteState'), help = $('#searchHelp');
    const pool = [...PAGES.map(([name, href, part, text]) => ({ name, href, tag: part, text })), ...PROGRAMMES.map(p => ({ name: p[0], href: pageOf(p[4]), tag: say('Programme'), text: p[5] || '' }))];
    const paint = () => {
      const q = input.value.trim(), hits = q.length > 1 ? pool.filter(p => has(p.name + ' ' + p.tag + ' ' + p.text, q)) : [];
      hits.sort((a, b) => has(b.name, q) - has(a.name, q));
      out.textContent = q.length > 1 ? (hits.length ? many(hits.length, 'result') : say('Nothing found. Try another word, such as psychology or awards.')) : say('Type at least two letters. Results appear as you type.');
      help.hidden = hits.length > 0;
      list.replaceChildren(...hits.slice(0, 30).map(p => row(p.name, p.href, [p.tag])));
    };
    input.value = new URLSearchParams(location.search).get('q') || '';
    $$('button', help).forEach(b => { b.onclick = () => { input.value = b.textContent; paint(); input.focus(); }; });
    input.oninput = paint; find.onsubmit = e => { e.preventDefault(); paint(); }; paint();
  }

  /* ---------- Video ---------- */
  $$('.video[data-id]').forEach(v => { v.onclick = () => { if (v.classList.contains('playing')) return; const f = el('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${v.dataset.id}?autoplay=1`; f.title = v.dataset.title; f.allow = 'autoplay; encrypted-media; fullscreen'; v.classList.add('playing'); v.replaceChildren(f); }; });

  /* ---------- Forms: nothing is sent in this demo ---------- */
  $$('.form').forEach(f => { f.onsubmit = e => { e.preventDefault(); const p = $('.sent', f); p.hidden = false; p.focus(); }; });

  /* ---------- Share ---------- */
  $('#copyLink')?.addEventListener('click', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(location.href); b.textContent = say('Link copied'); } catch { b.textContent = say('Copy failed'); } });
})();
