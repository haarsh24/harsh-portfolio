/* Home page first screen: the showcase player and the brief matcher.
   The page works without this file (every project and service is a plain link in index.html); this only adds behaviour.
   The matcher is not a language model. It scores the words in a brief against the tags written on each
   project and service in index.html (data-tags), entirely in the browser. */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const make = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

(function home() {
  const app = $('#app');
  if (!app) return;

  /* ---------- Catalog, read from the markup ---------- */
  const tracks = $$('.trk[data-track]').map((el) => ({
    el,
    hue: Number(el.dataset.h),
    title: $('b', el).textContent.trim(),
    tileSub: $('small', el).textContent.trim(),
    sub: el.dataset.np || $('small', el).textContent.trim(),
    href: $('.trk-a', el).getAttribute('href'),
    stack: el.dataset.stack || '',
    tags: el.dataset.tags || '',
    coverHTML: $('.cv', el).innerHTML,
  }));
  const services = $$('[data-service]').map((el) => ({
    title: el.dataset.title || el.textContent.trim(),
    href: el.getAttribute('href'),
    time: el.dataset.time || '',
    tags: el.dataset.tags || '',
  }));
  const total = tracks.length;

  /* ---------- Now playing ---------- */
  const deck = $('#deck');
  const npCover = $('#np-cv');
  const npTitle = $('#np-t');
  const npSub = $('#np-s');
  const npStack = $('#np-k');
  const npOpen = $('#np-open');
  const pos = $('#pos');
  const scrub = $('#scrub');
  const playBtn = $('#play');
  const ticks = $$('.mj', deck);
  const ICON_PLAY = playBtn.innerHTML;
  const ICON_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor"/></svg>';

  let current = 0;
  let previewing = false; // true while the pointer or focus is on a row in the tracklist
  let timer = null;
  let playing = false;

  function show(i) {
    const t = tracks[i];
    deck.style.setProperty('--h', String(t.hue));
    npCover.innerHTML = t.coverHTML;
    npTitle.textContent = t.title;
    npSub.textContent = t.sub;
    npStack.textContent = t.stack;
    npOpen.href = t.href;
    npOpen.setAttribute('aria-label', `Open project: ${t.title}`);
  }

  function select(i) {
    current = (i + total) % total;
    tracks.forEach((x, n) => x.el.classList.toggle('is-current', n === current));
    pos.textContent = String(current + 1).padStart(2, '0');
    scrub.value = String(current + 1);
    ticks.forEach((t, n) => t.classList.toggle('on', n === current));
    scrub.style.setProperty('--p', `${(current / (total - 1)) * 100}%`);
    scrub.setAttribute('aria-valuetext', `Project ${current + 1} of ${total}: ${tracks[current].title}`);
    if (!previewing) show(current);
  }

  function stop() {
    playing = false;
    clearInterval(timer);
    app.classList.remove('is-playing');
    playBtn.innerHTML = ICON_PLAY;
    playBtn.setAttribute('aria-label', 'Play showcase');
  }
  function start() {
    playing = true;
    clearInterval(timer);
    timer = setInterval(() => select(current + 1), 4200);
    app.classList.add('is-playing');
    playBtn.innerHTML = ICON_PAUSE;
    playBtn.setAttribute('aria-label', 'Pause showcase');
  }
  const restartTimer = () => { if (playing) start(); };

  $('#prev').addEventListener('click', () => { select(current - 1); restartTimer(); });
  $('#next').addEventListener('click', () => { select(current + 1); restartTimer(); });
  playBtn.addEventListener('click', () => (playing ? stop() : start()));
  deck.addEventListener('click', () => playBtn.click()); // the turntable itself is a bigger target for the same control
  scrub.addEventListener('input', () => { select(Number(scrub.value) - 1); restartTimer(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) stop(); });

  /* Hovering or focusing a row previews it on the sleeve; leaving returns to the track that is playing. */
  const list = $('#tracks');
  const preview = (e) => {
    const row = e.target.closest('.trk');
    if (!row) return;
    previewing = true;
    show(tracks.findIndex((t) => t.el === row));
  };
  const settle = () => { previewing = false; show(current); };
  list.addEventListener('pointerover', preview);
  list.addEventListener('focusin', preview);
  list.addEventListener('pointerleave', settle);
  list.addEventListener('focusout', (e) => { if (!list.contains(e.relatedTarget)) settle(); });

  /* ---------- Brief matcher ---------- */
  const STOP = new Set(('a an the and or but if so to of for in on at by with from into about as is are was were be been am do does did have has had can could would should will just want wants need needs like looking look help me my mine we our us you your i im ive it its this that these those very really some any also get got make makes build builds create app apps new using use something someone thing things please hi hello hey ai').split(' '));
  const stem = (w) => (w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
  const words = (text) => (text.toLowerCase().match(/[a-z0-9][a-z0-9-]*/g) || []).flatMap((w) => (w.includes('-') ? [w, ...w.split('-')] : [w]));
  const lcp = (a, b) => { let n = 0; while (n < a.length && n < b.length && a[n] === b[n]) n += 1; return n; };

  const index = (item) => {
    item.set = new Set(words(`${item.tags} ${item.title}`).map(stem));
    item.names = new Set(words(item.title).map(stem));
  };
  tracks.forEach(index);
  services.forEach(index);

  function score(item, query) {
    let sum = 0;
    const hit = [];
    for (const q of query) {
      let s = 0;
      if (item.names.has(q.stem) && q.stem.length > 2) s = 5;
      else if (item.set.has(q.stem)) s = 2;
      else if (q.stem.length >= 6 && [...item.set].some((w) => w.length >= 6 && lcp(w, q.stem) >= 6)) s = 1.2;
      if (s) { sum += s; hit.push(q.raw); }
    }
    return { total: sum, hit: [...new Set(hit)] };
  }

  function match(text) {
    const raw = [...new Set(words(text).filter((w) => !STOP.has(w) && w.length > 1))];
    const query = raw.map((w) => ({ raw: w, stem: stem(w) }));
    const projects = tracks
      .map((t, i) => ({ item: t, i, ...score(t, query) }))
      .filter((r) => r.total >= 2)
      .sort((a, b) => b.total - a.total || a.i - b.i)
      .slice(0, 4);
    const svc = services.map((s) => ({ item: s, ...score(s, query) })).sort((a, b) => b.total - a.total);
    const best = svc[0] && svc[0].total >= 2 ? svc[0] : { item: services.find((s) => s.href.includes('mvp')) || services[0], hit: [], total: 0 };
    return { projects, service: best, fallback: best.total < 2 };
  }

  const form = $('#brief');
  const input = $('#brief-in');
  const view = $('#view');
  const res = $('#res');
  const resTitle = $('#res-h');
  const resSub = $('#res-sub');
  const resBody = $('#res-body');
  const resSend = $('#res-send');
  const resBack = $('#res-back');
  let inResults = false;

  function mailto(text, r) {
    const names = r.projects.map((p) => p.item.title).join(', ') || 'none yet';
    const body = [
      'Hi Harsh,', '',
      'Here is what I want to build:', text, '',
      `Closest work of yours: ${names}`,
      `Suggested service: ${r.service.item.title} (typically ${r.service.item.time})`, '',
      'Thanks,',
    ].join('\n');
    const subject = `Project brief: ${text.length > 48 ? `${text.slice(0, 48).trim()}...` : text}`;
    return `mailto:hello@kumarharsh.in?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  const matchedText = (hit) => (hit.length ? `Matched: ${hit.slice(0, 3).join(', ')}` : '');

  function trackRow(n, p, hit) {
    const a = make('a', 'res-row');
    a.href = p.href;
    a.append(make('span', 'res-n', String(n).padStart(2, '0')));
    const t = make('span', 'res-t');
    const cv = make('span', 'cv');
    cv.setAttribute('aria-hidden', 'true');
    cv.style.setProperty('--h', String(p.hue));
    cv.innerHTML = p.coverHTML;
    const tx = make('span', 'tx');
    tx.append(make('b', '', p.title), make('small', '', p.tileSub));
    t.append(cv, tx);
    a.append(t, make('span', 'res-m', matchedText(hit)), make('span', 'res-s', p.stack));
    return a;
  }

  function showResults(text) {
    const r = match(text);
    stop();
    // The hero heading is hidden while results are open, so the results title stands in as the page's level-1 heading.
    resTitle.setAttribute('role', 'heading');
    resTitle.setAttribute('aria-level', '1');
    resTitle.textContent = text;
    const np = r.projects.length;
    resSub.textContent = np
      ? `${np} project${np === 1 ? '' : 's'} and 1 service match what you wrote.`
      : r.fallback
        ? 'Nothing in my shipped work matches those words yet. That usually means new ground, and I am happy to scope it.'
        : 'No shipped project is a close match, but one of my services is.';
    resBody.replaceChildren();

    const rows = np ? r.projects : r.fallback ? tracks.slice(0, 2).map((t) => ({ item: t, hit: [] })) : [];
    if (np) {
      const head = make('div', 'res-h');
      head.append(make('span', '', '#'), make('span', '', 'Project'), make('span', '', 'Why it matched'), make('span', '', 'Built with'));
      resBody.append(head);
    } else if (rows.length) {
      resBody.append(make('p', 'res-empty', 'Closest starting points, from my flagship work:'));
    }
    if (rows.length) {
      const ol = make('ol', 'res-list');
      rows.forEach((row, i) => {
        const li = make('li');
        li.append(trackRow(i + 1, row.item, row.hit));
        ol.append(li);
      });
      resBody.append(ol);
    }

    resBody.append(make('p', 'res-sep', r.fallback ? 'Where most briefs start' : 'Best-fit service'));
    const s = r.service.item;
    const sa = make('a', 'res-row');
    sa.href = s.href;
    const st = make('span', 'res-t');
    const stx = make('span', 'tx');
    stx.append(make('b', '', s.title), make('small', '', `Typically ${s.time}`));
    st.append(stx);
    sa.append(make('span', 'res-n'), st, make('span', 'res-m', matchedText(r.service.hit)), make('span', 'res-s', `Typically ${s.time}`));
    resBody.append(sa);

    resSend.href = mailto(text, r);
    view.hidden = true;
    res.hidden = false;
    inResults = true;
    res.focus({ preventScroll: true });
    const top = app.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.max(0, top), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    history.pushState({ brief: true }, '', '#brief');
  }

  function hideResults(focusInput = true) {
    if (!inResults) return;
    inResults = false;
    resTitle.removeAttribute('role');
    resTitle.removeAttribute('aria-level');
    res.hidden = true;
    view.hidden = false;
    if (focusInput) input.focus({ preventScroll: true });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim().replace(/\s+/g, ' ');
    if (!text) { input.focus(); return; }
    showResults(text);
  });
  $$('.ex').forEach((b) => b.addEventListener('click', () => {
    input.value = b.textContent.trim();
    showResults(input.value);
  }));

  let refocus = false; // only move focus back to the field when the person closed the results themselves
  resBack.addEventListener('click', () => {
    if (history.state && history.state.brief) { refocus = true; history.back(); }
    else hideResults();
  });
  window.addEventListener('popstate', () => {
    if (history.state && history.state.brief) return;
    hideResults(refocus);
    refocus = false;
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && inResults) resBack.click(); });

  /* ---------- Ready ---------- */
  select(0);
  app.dataset.ready = '';
})();
