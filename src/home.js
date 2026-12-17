/* Home page: the small songs player.
   The rest of the page is plain HTML; this file only builds the song list and plays 30-second previews.
   Previews and cover art come from Apple's public iTunes lookup, found by title and artist. If a preview is not
   available the row links to the song on Spotify instead. */
import songData from './songs.json';

/* ---- Honey chat: plays out once when the window scrolls into view ----
   Without JavaScript, or with reduced motion, the finished conversation is simply shown. */
(() => {
  const chat = document.querySelector('[data-chat]');
  const today = document.querySelector('[data-today]');
  if (!chat || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = chat.querySelector('.chat-m');
  const msgs = [...chat.querySelectorAll('.msg')];
  const items = today ? [...today.querySelectorAll('li')] : [];
  if (!box || msgs.length < 4) return;
  // Keep the window the same size while the messages arrive, so nothing below it moves.
  box.style.minHeight = `${box.offsetHeight}px`;
  if (today) today.style.minHeight = `${today.offsetHeight}px`;
  msgs.forEach((m) => { m.hidden = true; });
  if (items[0]) { items[0].hidden = true; items[0].classList.remove('is-done'); }
  if (items[1]) items[1].hidden = true;

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const show = (el) => { el.hidden = false; el.classList.add('pop'); };
  const typing = () => {
    const t = document.createElement('p');
    t.className = 'msg in typing';
    t.setAttribute('aria-hidden', 'true');
    t.innerHTML = '<i></i><i></i><i></i>';
    box.appendChild(t);
    return t;
  };
  async function play() {
    await wait(350); show(msgs[0]);
    await wait(750); let t = typing();
    await wait(1000); t.remove(); show(msgs[1]);
    if (items[0]) { show(items[0]); await wait(550); items[0].classList.add('is-done'); }
    await wait(1100); show(msgs[2]);
    await wait(850); t = typing();
    await wait(1100); t.remove(); show(msgs[3]);
    if (items[1]) show(items[1]);
  }
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { io.disconnect(); play(); }
  }, { threshold: 0.45 });
  io.observe(chat);
})();

const songs = Array.isArray(songData) ? songData : [];
const list = document.querySelector('ol.songs');
const note = document.querySelector('.songs-msg');

if (list && songs.length) {
  const make = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  };
  const say = (text) => { if (note) note.textContent = text; };
  const PLAY = '<svg class="pl" viewBox="0 0 18 18" aria-hidden="true"><path d="M5 3.2v11.6L14.6 9z"/></svg><svg class="pa" viewBox="0 0 18 18" aria-hidden="true"><path d="M4.5 3h3.2v12H4.5zM10.3 3h3.2v12h-3.2z"/></svg>';
  const OUT = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3H3.5v9.5H13V10M9 2.5h4.5V7M13.2 2.8 7.5 8.5"/></svg>';

  const audio = new Audio();
  audio.preload = 'none';
  const state = songs.map(() => ({ status: 'idle', url: '', art: '' })); // idle | loading | ready | none
  let current = -1, wantPlay = -1;

  const rows = songs.map((s, i) => {
    const li = make('li', 'song');
    const cover = make('span', 'cover');
    cover.setAttribute('aria-hidden', 'true');
    const title = make('span', 'song-t');
    title.append(make('b', '', s.title), make('small', '', s.artist));
    const play = make('button', 'sbtn');
    play.type = 'button';
    play.innerHTML = PLAY;
    play.setAttribute('aria-label', `Play ${s.title} by ${s.artist}`);
    const out = make('a', 'sp');
    out.href = s.spotify;
    out.target = '_blank';
    out.rel = 'noopener';
    out.innerHTML = OUT;
    out.setAttribute('aria-label', `Open ${s.title} on Spotify`);
    const bar = make('span', 'song-bar');
    bar.setAttribute('aria-hidden', 'true');
    bar.appendChild(document.createElement('i'));
    li.append(cover, title, play, out, bar);
    list.appendChild(li);
    play.addEventListener('click', () => toggle(i));
    return { li, cover, play, bar: bar.firstChild };
  });

  /* ---- Finding each song's preview and cover ---- */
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
    const st = state[i];
    if (st.status !== 'idle') return;
    st.status = 'loading';
    lookup(songs[i]).then((hit) => {
      if (hit) {
        st.status = 'ready';
        st.url = hit.previewUrl;
        st.art = (hit.artworkUrl100 || '').replace('100x100', '200x200');
        if (st.art) {
          const img = new Image();
          img.alt = '';
          img.onload = () => { rows[i].cover.prepend(img); rows[i].cover.classList.add('has-art'); };
          img.src = st.art;
        }
      } else {
        st.status = 'none';
      }
    }).catch(() => { st.status = 'none'; }).then(() => {
      rows[i].li.classList.remove('is-busy');
      if (wantPlay === i) { const w = wantPlay; wantPlay = -1; start(w); }
    });
  }
  let warmed = false;
  function warm() {
    if (warmed) return;
    warmed = true;
    songs.forEach((_, i) => resolve(i));
  }
  // Look the previews up once the browser is idle so a tap can play at once.
  (window.requestIdleCallback ? (f) => window.requestIdleCallback(f, { timeout: 2000 }) : (f) => setTimeout(f, 800))(warm);

  /* ---- Playing ---- */
  function paint() {
    rows.forEach((r, n) => {
      const on = n === current;
      const playing = on && !audio.paused;
      r.li.classList.toggle('is-on', on);
      r.li.classList.toggle('is-playing', playing);
      const s = songs[n];
      r.play.setAttribute('aria-label', `${playing ? 'Pause' : 'Play'} ${s.title} by ${s.artist}`);
      if (!on) r.bar.style.setProperty('--p', 0);
    });
  }
  function start(i) {
    const st = state[i];
    if (st.status === 'idle') { warm(); resolve(i); }
    if (st.status === 'idle' || st.status === 'loading') {
      wantPlay = i;
      rows[i].li.classList.add('is-busy');
      say('Finding the preview…');
      return;
    }
    if (st.status === 'none') { say(`There is no preview for ${songs[i].title}. Use the Spotify link to hear it.`); return; }
    if (current !== i) { audio.pause(); audio.src = st.url; current = i; }
    say('');
    const p = audio.play();
    if (p && p.catch) {
      p.catch((e) => {
        if (e && e.name === 'AbortError') return;
        say(e && e.name === 'NotAllowedError' ? 'Your browser paused it. Press play again to start.' : 'That preview would not play.');
        paint();
      });
    }
    paint();
  }
  function toggle(i) {
    if (current === i && !audio.paused) { audio.pause(); paint(); return; }
    wantPlay = -1;
    start(i);
  }
  audio.addEventListener('timeupdate', () => {
    if (current < 0 || !audio.duration) return;
    rows[current].bar.style.setProperty('--p', (audio.currentTime / audio.duration).toFixed(4));
  });
  audio.addEventListener('play', paint);
  audio.addEventListener('pause', paint);
  audio.addEventListener('ended', () => { if (current >= 0) rows[current].bar.style.setProperty('--p', 0); paint(); });
  audio.addEventListener('error', () => {
    if (current < 0 || !audio.src) return;
    state[current].status = 'none';
    say('That preview would not play. Use the Spotify link to hear it.');
    paint();
  });
}
