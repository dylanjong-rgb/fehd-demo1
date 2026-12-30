/* Only for pages/design-system.html */
(() => {
  const $ = s => document.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const views = $$('.view'), links = $$('.choose a'), menu = $('#typeMenu');
  function show(id) {
    const now = views.find(v => v.id === id) || views[0];
    views.forEach(v => { v.hidden = v !== now; });
    links.forEach(a => { if (a.hash === '#' + now.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    menu.value = now.id;
    $$('iframe[data-src]', now).forEach(f => { f.src = f.dataset.src; f.removeAttribute('data-src'); }); // a hidden page would measure itself wrong
  }
  function go(id) {
    if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
    show(id);
    const top = $('.browse').getBoundingClientRect().top;
    if (top < 0) scrollTo({ top: scrollY + top - 112, behavior: 'instant' });
  }
  links.forEach(a => { a.onclick = e => { e.preventDefault(); go(a.hash.slice(1)); }; });
  menu.onchange = () => go(menu.value);
  addEventListener('popstate', () => show(location.hash.slice(1)));

  /* live pages made small: --z is how much */
  const fit = new ResizeObserver(es => es.forEach(e => e.target.style.setProperty('--z', e.contentRect.width / (e.target.classList.contains('phone') ? 390 : 1440))));
  $$('.frame').forEach(f => fit.observe(f));
  $('[data-try=popup]').onclick = () => $('#subscribe').click();
  $$('.demo a[href^="#"]').forEach(a => { a.onclick = e => e.preventDefault(); }); // a sample link has nowhere to go
  $$('.quiet .tabs button').forEach((b, i, all) => { b.onclick = () => all.forEach(x => x.setAttribute('aria-pressed', x === b)); });
  show(location.hash.slice(1));
})();
