/* Home page first screen: the showcase player and the brief matcher.
   The page works without this file (every project and service is a plain link in index.html); this only adds behaviour.
   The matcher is not a language model. It scores the words in a brief against the tags written on each
   project and service in index.html (data-tags), entirely in the browser. */

import songData from './songs.json';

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

  /* What a project's button says depends on where it goes: a live site, the code, or a case study page here. */
  const actionFor = (href) => {
    if (/^https?:\/\/(www\.)?github\.com\//i.test(href)) return { label: 'View code', ext: true };
    if (/^https?:\/\//i.test(href)) return { label: 'Live demo', ext: true };
    return { label: 'Case study', ext: false };
  };
  const goLabel = (t) => `${t.act.label}: ${t.title}${t.act.ext ? ' (opens in a new tab)' : ''}`;
  /* With scripting on, a row only selects its project, so a stray click never leaves the page. The way out is a
     separate button that appears when the row is hovered, focused or picked. Without scripting the row stays a plain link. */
  tracks.forEach((t) => {
    t.act = actionFor(t.href);
    const old = $('.trk-a', t.el);
    const row = make('button', 'trk-a');
    row.type = 'button';
    row.append(...old.childNodes);
    old.replaceWith(row);
    const go = make('a', 'trk-go');
    go.href = t.href;
    go.setAttribute('aria-label', goLabel(t));
    go.append(make('span', null, t.act.label));
    if (t.act.ext) {
      go.target = '_blank';
      go.rel = 'noopener';
      const arrow = make('span', 'ar', '\u2197');
      arrow.setAttribute('aria-hidden', 'true');
      go.append(arrow);
    }
    row.after(go);
  });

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

  /* On a phone the record sits well above the list, so picking a row would change something nobody can see.
     After a pick, scroll back up to the record unless most of it is already on screen. */
  const showPlayer = () => {
    const r = deck.getBoundingClientRect();
    const seen = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
    if (seen > r.height * 0.6) return;
    deck.scrollIntoView({ block: 'start' });
  };

  let current = 0;
  let previewing = false; // true while the pointer or focus is on a row in the tracklist
  let timer = null;
  let playing = false;
  let startInSongs = null; // set below when there are songs: the page opens on Songs

  function show(i) {
    const t = tracks[i];
    deck.style.setProperty('--h', String(t.hue));
    npCover.innerHTML = t.coverHTML;
    npTitle.textContent = t.title;
    npSub.textContent = t.sub;
    npStack.textContent = t.stack;
    npOpen.href = t.href;
    npOpen.textContent = t.act.label;
    if (t.act.ext) { npOpen.target = '_blank'; npOpen.rel = 'noopener'; } else { npOpen.removeAttribute('target'); npOpen.removeAttribute('rel'); }
    npOpen.setAttribute('aria-label', goLabel(t));
  }

  function select(i, pick = false) {
    current = (i + total) % total;
    tracks.forEach((x, n) => {
      x.el.classList.toggle('is-current', n === current);
      x.el.classList.toggle('is-picked', pick && n === current);
    });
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

  /* The same controls run the project showcase or, when the visitor switches to Songs, the music player below. */
  const music = { active: false, prev() {}, next() {}, toggle() {}, scrub() {}, seek() {} };
  $('#prev').addEventListener('click', () => { if (music.active) return music.prev(); select(current - 1); restartTimer(); });
  $('#next').addEventListener('click', () => { if (music.active) return music.next(); select(current + 1); restartTimer(); });
  playBtn.addEventListener('click', () => { if (music.active) return music.toggle(); playing ? stop() : start(); });
  deck.addEventListener('click', () => playBtn.click()); // the turntable itself is a bigger target for the same control
  scrub.addEventListener('input', () => { if (music.active) return music.scrub(Number(scrub.value)); select(Number(scrub.value) - 1); restartTimer(); });
  scrub.addEventListener('change', () => { if (music.active) music.seek(Number(scrub.value)); });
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
  list.addEventListener('click', (e) => {
    const row = e.target.closest('button.trk-a');
    if (!row) return;
    const i = tracks.findIndex((t) => t.el === row.closest('.trk'));
    if (i < 0) return;
    if (playing) stop(); // hold on the project they chose
    previewing = false;
    select(i, true);
    showPlayer();
  });
  list.addEventListener('pointerover', preview);
  list.addEventListener('focusin', preview);
  list.addEventListener('pointerleave', settle);
  list.addEventListener('focusout', (e) => { if (!list.contains(e.relatedTarget)) settle(); });


  /* ---------- Songs: album art and audio ----------
     src/songs.json lists the songs. With none listed, nothing below runs and no switch is added to the page.
     Each song plays as a 30-second preview with its album art. Both come from Apple's free iTunes Search API, asked
     for the first time the visitor presses Songs; nothing is requested before that. The audio is a plain <audio>
     element, so the record, tonearm, scrubber and buttons are all this page's own. */
  const songs = (Array.isArray(songData) ? songData : []).map((row, n) => {
    if (!row || !row.title) return null;
    const sp = String(row.spotify || row.url || '').match(/track\/([A-Za-z0-9]+)/);
    return {
      title: String(row.title), artist: String(row.artist || ''), apple: row.apple ? String(row.apple) : '',
      open: sp ? `https://open.spotify.com/track/${sp[1]}` : '',
      hue: (14 + n * 53) % 360, audio: '', art: '', state: 'idle', ready: null,
    };
  }).filter(Boolean);

  if (songs.length) {
    const NOTE = '<svg viewBox="0 0 300 300" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M120 200V90l80-16v110"/><circle cx="100" cy="204" r="20"/><circle cx="180" cy="188" r="20"/></g></svg>';
    const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

    /* The switch, a one-line status, and the song list are added next to the project list. */
    const modeBar = make('div', 'mode js');
    modeBar.setAttribute('role', 'group');
    modeBar.setAttribute('aria-label', 'Choose what plays');
    const modeBtns = [['work', 'Projects'], ['music', 'Songs']].map(([mode, label]) => {
      const b = make('button', 'md', label);
      b.type = 'button';
      b.dataset.mode = mode;
      b.setAttribute('aria-pressed', String(mode === 'work'));
      modeBar.appendChild(b);
      return b;
    });
    const msg = make('p', 'sg-msg');
    msg.setAttribute('role', 'status');
    const songList = make('ol', 'tracks songs');
    songList.hidden = true;
    songList.setAttribute('aria-label', 'Songs');
    const rows = songs.map((s, n) => {
      const li = make('li', 'trk song no-th');
      const btn = make('button', 'trk-a');
      btn.type = 'button';
      btn.append(make('span', 'n', String(n + 1).padStart(2, '0')));
      const eq = make('span', 'eq');
      eq.setAttribute('aria-hidden', 'true');
      eq.innerHTML = '<i></i><i></i><i></i>';
      btn.append(eq, make('b', '', s.title), make('small', '', s.artist));
      li.appendChild(btn);
      songList.appendChild(li);
      btn.addEventListener('click', () => { errors = 0; if (!music.active) setMode('music'); choose(n, true); showPlayer(); });
      return li;
    });
    $('.pl-head').after(modeBar, msg);
    list.after(songList);
    const glow = make('span', 'glow'); // a soft light behind the record, tinted by the song
    glow.setAttribute('aria-hidden', 'true');
    deck.prepend(glow);

    const endLabel = scrub.nextElementSibling;
    const saved = { min: scrub.min, max: scrub.max, step: scrub.step, label: scrub.getAttribute('aria-label'), end: endLabel.textContent };
    const audio = new Audio();
    audio.preload = 'metadata';
    let idx = 0, wantPlay = false, errors = 0, dragging = false, asked = false;
    const say = (text) => { msg.textContent = text; };

    /* ---- Finding each song's preview and art ---- */
    const norm = (t) => String(t).toLowerCase().replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
    function pick(results, s) {
      const t = norm(s.title), who = norm(s.artist).split(' ')[0];
      const ok = results.filter((r) => r.previewUrl);
      const by = (r) => norm(`${r.artistName} ${r.collectionArtistName || ''}`).includes(who);
      return ok.find((r) => norm(r.trackName) === t && by(r)) || ok.find((r) => norm(r.trackName).startsWith(t) && by(r)) || ok.find((r) => norm(r.trackName) === t) || null;
    }
    let jsonpN = 0;
    function jsonp(url) { // a fallback for the rare browser or network that blocks the plain request
      return new Promise((resolve, reject) => {
        const cb = `__itunes${++jsonpN}`;
        const tag = document.createElement('script');
        const done = (fn, v) => { delete window[cb]; tag.remove(); fn(v); };
        window[cb] = (data) => done(resolve, data);
        tag.onerror = () => done(reject, new Error('jsonp'));
        tag.src = `${url}&callback=${cb}`;
        document.head.appendChild(tag);
      });
    }
    async function lookup(s) {
      const q = s.apple
        ? new URLSearchParams({ id: s.apple, country: 'US' })
        : new URLSearchParams({ term: `${s.title} ${s.artist}`, media: 'music', entity: 'song', limit: '10', country: 'US' });
      const url = `https://itunes.apple.com/${s.apple ? 'lookup' : 'search'}?${q}`;
      let data;
      try { data = await (await fetch(url)).json(); } catch (e) { data = await jsonp(url); }
      const found = (data && data.results) || [];
      return s.apple ? found.find((r) => r.previewUrl) : pick(found, s);
    }
    function resolve(i) {
      const s = songs[i];
      if (s.ready) return s.ready;
      s.state = 'loading';
      s.ready = lookup(s).then((r) => {
        if (!r) throw new Error('none');
        s.audio = r.previewUrl;
        s.art = String(r.artworkUrl100 || '').replace('100x100bb', '400x400bb');
        if (!s.open && r.trackViewUrl) s.open = r.trackViewUrl;
        s.state = 'ready';
      }).catch(() => { s.state = 'missing'; }).then(() => resolved(i));
      return s.ready;
    }
    function resolved(i) {
      const s = songs[i], li = rows[i];
      if (s.art) {
        const im = make('img', 'th');
        im.alt = '';
        im.width = im.height = 36;
        im.decoding = 'async';
        im.referrerPolicy = 'no-referrer';
        im.onerror = () => { im.remove(); li.classList.add('no-th'); };
        im.onload = () => li.classList.remove('no-th');
        im.src = s.art;
        $('.trk-a', li).prepend(im);
      }
      if (i !== idx) return;
      showSong(idx);
      if (s.state === 'ready') { cue(s); if (wantPlay) go(); }
      else if (wantPlay) skip();
    }

    /* ---- The player ---- */
    function paint(on) {
      app.classList.toggle('is-playing', on);
      playBtn.innerHTML = on ? ICON_PAUSE : ICON_PLAY;
      playBtn.setAttribute('aria-label', on ? 'Pause song' : 'Play song');
    }
    function progress() {
      if (dragging || !music.active) return;
      const d = Number.isFinite(audio.duration) ? audio.duration : 0, t = audio.currentTime || 0;
      const pct = d ? (t / d) * 100 : 0;
      scrub.value = String(pct);
      scrub.style.setProperty('--p', `${pct}%`);
      pos.textContent = fmt(t);
      endLabel.textContent = d ? fmt(d) : '';
    }
    function showSong(i) {
      const s = songs[i];
      deck.style.setProperty('--h', String(s.hue));
      npCover.innerHTML = '';
      if (s.art) {
        const art = new Image();
        art.alt = '';
        art.decoding = 'async';
        art.referrerPolicy = 'no-referrer';
        art.onerror = () => { npCover.innerHTML = NOTE; };
        art.src = s.art;
        npCover.appendChild(art);
      } else npCover.innerHTML = NOTE;
      ticks.forEach((t, n) => t.classList.toggle('on', n === Math.floor((i * total) / songs.length)));
      npTitle.textContent = s.title;
      npSub.textContent = s.artist;
      npStack.textContent = s.state === 'ready' ? '30-second preview, courtesy of Apple' : s.state === 'missing' ? 'No preview found for this song' : 'Finding the preview…';
      const to = s.open || `https://open.spotify.com/search/${encodeURIComponent(`${s.title} ${s.artist}`)}`;
      const where = to.includes('spotify') ? 'Spotify' : 'Apple Music';
      npOpen.href = to;
      npOpen.target = '_blank';
      npOpen.rel = 'noopener';
      npOpen.textContent = `Open on ${where}`;
      npOpen.setAttribute('aria-label', `Open on ${where}: ${s.title} (opens in a new tab)`);
      rows.forEach((li, n) => {
        li.classList.toggle('is-current', n === i);
        $('.trk-a', li).toggleAttribute('aria-current', n === i);
      });
      progress();
      if ('mediaSession' in navigator && window.MediaMetadata) {
        navigator.mediaSession.metadata = new window.MediaMetadata({ title: s.title, artist: s.artist, artwork: s.art ? [{ src: s.art, sizes: '400x400' }] : [] });
      }
    }
    function cue(s) { if (audio.src !== s.audio) audio.src = s.audio; }
    function go() {
      wantPlay = false;
      const p = audio.play();
      if (p && p.catch) {
        p.catch((err) => {
          paint(false);
          if (err && err.name === 'NotAllowedError') say('Your browser paused it. Press play to start.');
          else if (err && err.name !== 'AbortError') say('That preview would not play.');
        });
      }
    }
    function skip() {
      wantPlay = false;
      errors += 1;
      paint(false);
      if (errors >= songs.length) { say('No previews are available right now. Use Open on Spotify.'); return; }
      say('No preview for that one, so it was skipped.');
      setTimeout(() => choose(idx + 1, true), 900);
    }
    function choose(i, autoplay) {
      idx = (i + songs.length) % songs.length;
      audio.pause();
      wantPlay = autoplay;
      dragging = false;
      say('');
      const s = songs[idx];
      showSong(idx);
      if (s.state === 'ready') { cue(s); if (autoplay) go(); }
      else if (s.state === 'missing') { if (autoplay) skip(); }
      else resolve(idx);
    }

    audio.addEventListener('playing', () => { errors = 0; say(''); paint(true); });
    audio.addEventListener('pause', () => { if (!audio.ended) paint(false); });
    audio.addEventListener('ended', () => { paint(false); choose(idx + 1, true); });
    audio.addEventListener('timeupdate', progress);
    audio.addEventListener('loadedmetadata', progress);
    audio.addEventListener('error', () => { if (music.active && audio.src) { say('That preview would not load.'); paint(false); } });

    music.prev = () => {
      errors = 0;
      if (audio.currentTime > 3) { audio.currentTime = 0; progress(); } else choose(idx - 1, true);
    };
    music.next = () => { errors = 0; choose(idx + 1, true); };
    music.toggle = () => {
      const s = songs[idx];
      if (s.state === 'missing') { say('No preview for this song. Use Open on Spotify.'); return; }
      if (s.state !== 'ready') { wantPlay = true; say('Finding the preview…'); resolve(idx); return; }
      if (audio.paused) { cue(s); go(); } else audio.pause();
    };
    music.scrub = (v) => { // while dragging or stepping: move the thumb and the time, then seek on release
      dragging = true;
      scrub.style.setProperty('--p', `${v}%`);
      if (Number.isFinite(audio.duration)) pos.textContent = fmt((audio.duration * v) / 100);
    };
    music.seek = (v) => {
      dragging = false;
      if (Number.isFinite(audio.duration)) { audio.currentTime = (audio.duration * v) / 100; progress(); }
    };

    function setMode(next) {
      const toMusic = next === 'music';
      if (toMusic === music.active) return;
      modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === next)));
      if (toMusic) {
        if (playing) stop();
        music.active = true;
        app.classList.add('is-music');
        list.hidden = true; songList.hidden = false;
        $('#prev').setAttribute('aria-label', 'Previous song');
        $('#next').setAttribute('aria-label', 'Next song');
        playBtn.setAttribute('aria-label', 'Play song');
        Object.assign(scrub, { min: '0', max: '100', step: '0.5' });
        scrub.setAttribute('aria-label', 'Position in the song');
        scrub.removeAttribute('aria-valuetext');
        if ('mediaSession' in navigator) {
          const ms = navigator.mediaSession;
          ms.setActionHandler('play', () => music.toggle());
          ms.setActionHandler('pause', () => audio.pause());
          ms.setActionHandler('previoustrack', () => music.prev());
          ms.setActionHandler('nexttrack', () => music.next());
        }
        if (!asked) { asked = true; songs.forEach((_, i) => resolve(i)); }
        choose(idx, false);
      } else {
        audio.pause();
        paint(false);
        music.active = false;
        dragging = false;
        app.classList.remove('is-music');
        list.hidden = false; songList.hidden = true;
        say('');
        $('#prev').setAttribute('aria-label', 'Previous project');
        $('#next').setAttribute('aria-label', 'Next project');
        playBtn.setAttribute('aria-label', 'Play showcase');
        Object.assign(scrub, { min: saved.min, max: saved.max, step: saved.step });
        scrub.setAttribute('aria-label', saved.label);
        endLabel.textContent = saved.end;
        if ('mediaSession' in navigator) {
          ['play', 'pause', 'previoustrack', 'nexttrack'].forEach((a) => navigator.mediaSession.setActionHandler(a, null));
          navigator.mediaSession.metadata = null;
        }
        select(current);
      }
    }
    modeBtns.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
    startInSongs = () => setMode('music');
  }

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
  if (startInSongs) startInSongs();
  app.dataset.ready = '';
})();
