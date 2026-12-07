/* Home page first screen: greeting, project showcase player, project filter and the brief matcher.
   The page works without this file (all links and tiles are plain HTML); this only adds behaviour.
   The matcher is not a language model. It scores the words in a brief against the tags written on each
   project and service tile in index.html (data-tags), entirely in the browser. */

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

  /* ---------- Greeting ---------- */
  const greet = $('#greeting');
  if (greet) {
    const h = new Date().getHours();
    greet.textContent = h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 17 ? 'Good afternoon' : 'Good evening';
  }

  /* ---------- Catalog, read from the markup ---------- */
  const tracks = $$('.pick[data-track]').map((el) => ({
    el,
    hue: Number(el.dataset.h),
    cat: el.dataset.cat,
    title: $('b', el).textContent.trim(),
    sub: el.dataset.np || $('small', el).textContent.trim(),
    tileSub: $('small', el).textContent.trim(),
    href: $('.pick-a', el).getAttribute('href'),
    stack: el.dataset.stack || '',
    tags: el.dataset.tags || '',
    cover: $('.cv', el),
  }));
  const services = $$('[data-service]').map((el) => ({
    title: $('b', el).textContent.trim(),
    href: el.getAttribute('href'),
    time: el.dataset.time || '',
    tags: el.dataset.tags || '',
    icon: $('.lib-ic svg', el),
    hue: Number($('.lib-ic', el).style.getPropertyValue('--h')) || 14,
  }));
  const total = tracks.length;

  /* ---------- Hue and now playing ---------- */
  let current = 0;
  let baseHue = tracks[0] ? tracks[0].hue : 14;
  let timer = null;
  const setHue = (n) => app.style.setProperty('--h', String(n));

  const player = $('#player');
  const npLink = $('#np');
  const npCover = $('#np-cv');
  const npTitle = $('#np-t');
  const npSub = $('#np-s');
  const npOpen = $('#np-open');
  const pos = $('#pos');
  const scrub = $('#scrub');
  const playBtn = $('#play');
  const ICON_PLAY = playBtn.innerHTML;
  const ICON_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor"/></svg>';

  function select(i) {
    current = (i + total) % total;
    const t = tracks[current];
    baseHue = t.hue;
    tracks.forEach((x, n) => x.el.classList.toggle('is-current', n === current));
    npLink.href = t.href;
    npOpen.href = t.href;
    npCover.innerHTML = t.cover.innerHTML;
    npCover.style.setProperty('--h', String(t.hue));
    npTitle.textContent = t.title;
    npSub.textContent = t.sub;
    pos.textContent = String(current + 1).padStart(2, '0');
    scrub.value = String(current + 1);
    scrub.style.setProperty('--p', `${(current / (total - 1)) * 100}%`);
    scrub.setAttribute('aria-valuetext', `Project ${current + 1} of ${total}: ${t.title}`);
    player.style.setProperty('--p', `${((current + 1) / total) * 100}%`);
    if (!hovering) setHue(baseHue);
  }

  let playing = false;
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
    timer = setInterval(() => select(current + 1), 3800);
    app.classList.add('is-playing');
    playBtn.innerHTML = ICON_PAUSE;
    playBtn.setAttribute('aria-label', 'Pause showcase');
  }
  const restartTimer = () => { if (playing) start(); };

  /* ---------- Quick picks: hue follows the pointer, play button spotlights a project ---------- */
  let hovering = false;
  const list = $('#picks');
  list.addEventListener('pointerover', (e) => {
    const pick = e.target.closest('.pick');
    if (!pick) return;
    hovering = true;
    setHue(Number(pick.style.getPropertyValue('--h')) || Number(pick.dataset.h) || baseHue);
  });
  list.addEventListener('focusin', (e) => {
    const pick = e.target.closest('.pick');
    if (pick) setHue(Number(pick.style.getPropertyValue('--h')) || Number(pick.dataset.h) || baseHue);
  });
  const settle = () => { hovering = false; setHue(baseHue); };
  list.addEventListener('pointerleave', settle);
  list.addEventListener('focusout', (e) => { if (!list.contains(e.relatedTarget)) settle(); });

  tracks.forEach((t, i) => {
    const btn = $('.pick-play', t.el);
    btn.addEventListener('click', () => {
      if (i === current && playing) return stop();
      select(i);
      start();
    });
  });

  $('#prev').addEventListener('click', () => { select(current - 1); restartTimer(); });
  $('#next').addEventListener('click', () => { select(current + 1); restartTimer(); });
  playBtn.addEventListener('click', () => (playing ? stop() : start()));
  scrub.addEventListener('input', () => { select(Number(scrub.value) - 1); restartTimer(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) stop(); });

  /* ---------- Filter chips ---------- */
  const chips = $$('.chip');
  const status = $('#filter-status');
  const labels = { all: 'all projects', ai: 'AI agent projects', dev: 'dev tool projects', saas: 'app projects' };
  chips.forEach((chip) => chip.addEventListener('click', () => {
    const f = chip.dataset.f;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    let shown = 0;
    tracks.forEach((t) => {
      const on = f === 'all' || t.cat === f;
      t.el.classList.toggle('is-dim', !on);
      if (on) shown += 1;
    });
    status.textContent = f === 'all' ? `Showing all ${total} projects` : `Highlighting ${shown} of ${total}: ${labels[f]}`;
  }));

  /* ---------- Brief matcher ---------- */
  const STOP = new Set(('a an the and or but if so to of for in on at by with from into about as is are was were be been am do does did have has had can could would should will just want wants need needs like looking look help me my mine we our us you your i im ive it its this that these those very really some any also get got make makes build builds create app apps new using use want to something someone thing things please hi hello hey ai').split(' '));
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
    let total = 0;
    const hit = [];
    for (const q of query) {
      let s = 0;
      if (item.names.has(q.stem) && q.stem.length > 2) s = 5;
      else if (item.set.has(q.stem)) s = 2;
      else if (q.stem.length >= 6 && [...item.set].some((w) => w.length >= 6 && lcp(w, q.stem) >= 6)) s = 1.2;
      if (s) { total += s; hit.push(q.raw); }
    }
    return { total, hit: [...new Set(hit)] };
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
  const hero = $('#hero');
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

  function trackRow(n, p, hit, showStack = true) {
    const a = make('a', 'res-row');
    a.href = p.href;
    a.append(make('span', 'res-n', String(n)));
    const t = make('span', 'res-t');
    const cv = make('span', 'cv');
    cv.setAttribute('aria-hidden', 'true');
    cv.style.setProperty('--h', String(p.hue));
    cv.innerHTML = p.cover.innerHTML;
    const tx = make('span', 'tx');
    tx.append(make('b', '', p.title), make('small', '', p.tileSub));
    t.append(cv, tx);
    a.append(t, make('span', 'res-m', hit.length ? `Matched: ${hit.slice(0, 3).join(', ')}` : ''));
    if (showStack) a.append(make('span', 'res-s', p.stack));
    return a;
  }

  function showResults(text) {
    const r = match(text);
    stop();
    resTitle.textContent = text;
    const np = r.projects.length;
    // The hero heading is hidden while results are open, so the results title stands in as the page's level-1 heading.
    resTitle.setAttribute('role', 'heading');
    resTitle.setAttribute('aria-level', '1');
    resSub.textContent = np
      ? `${np} project${np === 1 ? '' : 's'} and 1 service match what you wrote.`
      : r.fallback
        ? 'Nothing in my shipped work matches those words yet. That usually means new ground, and I am happy to scope it.'
        : 'No shipped project is a close match, but one of my services is.';
    resBody.replaceChildren();

    const head = make('div', 'res-h');
    head.append(make('span', '', '#'), make('span', '', 'Project'), make('span', '', 'Why it matched'), make('span', '', 'Built with'));
    const ol = make('ol', 'res-list');
    ol.style.listStyle = 'none';
    ol.style.margin = '0';
    ol.style.padding = '0';
    const rows = np ? r.projects : r.fallback ? tracks.slice(0, 2).map((t) => ({ item: t, hit: [] })) : [];
    rows.forEach((row, i) => {
      const li = make('li');
      li.append(trackRow(i + 1, row.item, row.hit));
      ol.append(li);
    });
    if (np) resBody.append(head);
    else if (rows.length) resBody.append(make('p', 'res-empty', 'Closest starting points, from my flagship work:'));
    if (rows.length) resBody.append(ol);

    resBody.append(make('p', 'res-sep', r.fallback ? 'Where most briefs start' : 'Best-fit service'));
    const s = r.service.item;
    const sa = make('a', 'res-row');
    sa.href = s.href;
    const st = make('span', 'res-t');
    const lic = make('span', 'lib-ic');
    lic.setAttribute('aria-hidden', 'true');
    lic.style.setProperty('--h', String(s.hue));
    lic.style.width = '48px';
    lic.style.height = '48px';
    lic.append(s.icon.cloneNode(true));
    const stx = make('span', 'tx');
    stx.append(make('b', '', s.title), make('small', '', `Typically ${s.time}`));
    st.append(lic, stx);
    sa.append(make('span', 'res-n'), st, make('span', 'res-m', r.service.hit.length ? `Matched: ${r.service.hit.slice(0, 3).join(', ')}` : ''), make('span', 'res-s', `Typically ${s.time}`));
    resBody.append(sa);

    resSend.href = mailto(text, r);
    setHue(np ? r.projects[0].item.hue : s.hue);
    hovering = true; // keep the brief's colour while results are open
    hero.hidden = true;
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
    hero.hidden = false;
    hovering = false;
    setHue(baseHue);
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
