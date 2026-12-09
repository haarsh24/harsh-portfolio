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
  $('#tracks').style.setProperty('--n', total);
  $('#scrub').max = total;

  /* ---------- Now playing ---------- */
  const deck = $('#deck');
  const npCover = $('#np-cv');
  const npTitle = $('#np-t');
  const npSub = $('#np-s');
  const npStack = $('#np-k');
  const npOpen = $('#np-open');
  const playBtn = $('#play');
  const ICON_PLAY = playBtn.innerHTML;
  const ICON_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor"/></svg>';

  const scrub = $('#scrub');
  const wave = $('#wave');
  const cvs = $('#wv');
  const g = cvs.getContext('2d');
  const STEP = 4200; // ms each project plays for
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  let current = 0;
  let previewing = false; // true while the pointer or focus is on a project
  let playing = false;
  let raf = 0;
  let startedAt = 0;
  let frac = 0; // how far through the current project the playhead is, 0 to 1
  let shown = -1;
  let hot = -1; // project under the pointer, drawn a little darker on the waveform

  function show(i) {
    if (i === shown) return;
    shown = i;
    const t = tracks[i];
    deck.style.setProperty('--h', String(t.hue));
    tracks.forEach((x, n) => x.el.classList.toggle('is-shown', n === i));
    npCover.innerHTML = t.coverHTML;
    if (!reduceMotion.matches) {
      // The line-art draws itself in: every stroke is normalised to length 1 and animated in CSS.
      $$('path,circle,rect,line,ellipse,polyline', npCover).forEach((el) => el.setAttribute('pathLength', '1'));
      npCover.classList.remove('draw');
      void npCover.offsetWidth;
      npCover.classList.add('draw');
    }
    npTitle.textContent = t.title;
    npSub.textContent = t.sub;
    npStack.textContent = t.stack;
    npOpen.href = t.href;
    npOpen.setAttribute('aria-label', `Open project: ${t.title}`);
  }

  /* ---------- Waveform: one segment per project, a red playhead, click or drag to move ---------- */
  const rgba = (hex, a) => { const n = parseInt(hex.replace('#', ''), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
  const css = getComputedStyle(app);
  const INK = css.getPropertyValue('--ink').trim() || '#1F2723';
  const ACC = css.getPropertyValue('--acc').trim() || '#D8452B';
  const rng = (seed) => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  let W = 0;
  let H = 0;
  let dpr = 1;
  let pitch = 5;
  let seg = 0;
  let per = 0;
  let shapes = [];

  function layout() {
    const r = wave.getBoundingClientRect();
    if (!r.width) return;
    W = r.width;
    H = r.height;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cvs.width = Math.round(W * dpr);
    cvs.height = Math.round(H * dpr);
    pitch = W < 560 ? 4 : 5;
    seg = W / total;
    per = Math.max(4, Math.floor((seg - pitch * 2) / pitch));
    // The bars are made up, but stable: each project gets its own repeatable shape, so the waveform looks the same on every visit.
    shapes = tracks.map((_, k) => {
      const rand = rng(k * 7919 + 17);
      const wild = [0.2, 0.55, 0.9][k % 3];
      const gain = 0.58 + 0.42 * rand(); // some projects are quieter than others
      let smooth = 0.5;
      return Array.from({ length: per }, (__, j) => {
        const u = per > 1 ? j / (per - 1) : 0.5;
        const env = 0.2 + 0.8 * Math.sin(Math.PI * (0.06 + 0.88 * u)) ** 0.8;
        smooth = smooth * 0.6 + rand() * 0.4;
        const n = wild * rand() + (1 - wild) * smooth;
        return Math.max(0.07, Math.min(1, gain * env * (0.3 + 0.875 * n)));
      });
    });
    drawWave();
  }

  function drawWave() {
    if (!W) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const mid = H / 2;
    const amp = H * 0.42;
    const head = Math.min(W - 3, Math.max(3, ((current + frac) / total) * W));
    const played = rgba(INK, 0.9);
    const faint = rgba(INK, 0.24);
    const warm = rgba(INK, 0.5);
    g.lineCap = 'round';
    g.lineWidth = 2;
    shapes.forEach((bars, k) => {
      const x0 = k * seg + (seg - (per - 1) * pitch) / 2;
      const idle = k === hot ? warm : faint;
      bars.forEach((a, j) => {
        const x = x0 + j * pitch;
        g.strokeStyle = x <= head ? played : idle;
        g.beginPath();
        g.moveTo(x, mid - a * amp);
        g.lineTo(x, mid + a * amp);
        g.stroke();
      });
    });
    g.strokeStyle = ACC;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(head, 9);
    g.lineTo(head, H);
    g.stroke();
    g.fillStyle = ACC;
    g.beginPath();
    g.arc(head, 5, 4.5, 0, Math.PI * 2);
    g.fill();
  }

  /* The playhead and the red dot on the ring both show where the playing project is. */
  function progress() {
    app.style.setProperty('--a', `${(current + frac) * (360 / total)}deg`);
    drawWave();
  }

  function select(i) {
    current = (i + total) % total;
    tracks.forEach((x, n) => x.el.classList.toggle('is-current', n === current));
    scrub.value = String(current + 1);
    scrub.setAttribute('aria-valuetext', `Project ${current + 1} of ${total}: ${tracks[current].title}`);
    frac = 0;
    startedAt = performance.now();
    if (!previewing) show(current);
    progress();
  }

  function tick(now) {
    if (!playing) return;
    const elapsed = now - startedAt;
    if (elapsed >= STEP) select(current + 1);
    else if (!reduceMotion.matches) { frac = elapsed / STEP; progress(); }
    raf = requestAnimationFrame(tick);
  }
  function stop() {
    playing = false;
    cancelAnimationFrame(raf);
    app.classList.remove('is-playing');
    playBtn.innerHTML = ICON_PLAY;
    playBtn.setAttribute('aria-label', 'Play showcase');
  }
  function start() {
    playing = true;
    startedAt = performance.now() - frac * STEP;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
    app.classList.add('is-playing');
    playBtn.innerHTML = ICON_PAUSE;
    playBtn.setAttribute('aria-label', 'Pause showcase');
  }

  const setHot = (i) => {
    if (hot === i) return;
    hot = i;
    tracks.forEach((x, n) => x.el.classList.toggle('is-hot', n === i));
    drawWave();
  };
  const previewAt = (i) => { previewing = true; show(i); setHot(i); };
  const settle = () => { previewing = false; show(current); setHot(-1); };
  const pick = (i) => { previewing = false; select(i); };

  $('#prev').addEventListener('click', () => pick(current - 1));
  $('#next').addEventListener('click', () => pick(current + 1));
  playBtn.addEventListener('click', () => (playing ? stop() : start()));
  deck.addEventListener('click', () => playBtn.click()); // the circle itself is a bigger target for the same control
  scrub.addEventListener('input', () => pick(Number(scrub.value) - 1));
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) stop(); });

  const idxAt = (e) => {
    const r = wave.getBoundingClientRect();
    return Math.max(0, Math.min(total - 1, Math.floor(((e.clientX - r.left) / r.width) * total)));
  };
  wave.addEventListener('pointerdown', (e) => {
    pick(idxAt(e));
    setHot(e.pointerType === 'mouse' ? current : -1);
    try { wave.setPointerCapture(e.pointerId); } catch (err) { /* not every pointer can be captured */ }
  });
  wave.addEventListener('pointermove', (e) => {
    const i = idxAt(e);
    if (e.buttons & 1) {
      if (i !== current) { pick(i); setHot(e.pointerType === 'mouse' ? i : -1); }
    } else if (e.pointerType === 'mouse') previewAt(i);
  });
  wave.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !(e.buttons & 1)) settle(); });
  new ResizeObserver(layout).observe(wave);

  /* Hovering or focusing a project in the list previews it in the circle; leaving returns to the one that is playing.
     On wide screens a click moves the playhead there, and a second click opens the project. */
  const list = $('#tracks');
  const preview = (e) => {
    const row = e.target.closest('.trk');
    if (!row) return;
    previewAt(tracks.findIndex((t) => t.el === row));
  };
  const wideDial = matchMedia('(min-width: 901px)');
  list.addEventListener('click', (e) => {
    const row = e.target.closest('.trk');
    if (!row || !wideDial.matches) return;
    const i = tracks.findIndex((t) => t.el === row);
    if (i === current) return;
    e.preventDefault();
    pick(i);
    setHot(i);
  });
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
  layout();
  select(0);
  app.dataset.ready = '';
})();
