// NAME: Console Shell
// AUTHOR: you
// DESCRIPTION: Console-style Spotify with full-screen Home, Search, Library, and Queue tabs and a floating player.

(function ConsoleShell() {
  if (!(window.Spicetify && Spicetify.Player && Spicetify.Platform && Spicetify.Platform.History &&
        Spicetify.Menu && Spicetify.React && Spicetify.ReactDOM && Spicetify.showNotification && document.body)) {
    setTimeout(ConsoleShell, 300);
    return;
  }

  // Each Marketplace extension can run on its own.
  let locale;
  try { locale = Spicetify.Locale?.getLocale?.(); } catch { /* Older builds may not expose it. */ }
  const italian = /^it(?:[-_]|$)/i.test(locale || navigator.language || "");
  const tr = (it, en) => italian ? it : en;

  const TABS = [["home", "Home"], ["search", tr("Cerca", "Search")], ["library", tr("Libreria", "Library")], ["queue", tr("Coda", "Queue")]];
  const STORE = "cn-shell";

  const P = {
    play: "M4 2.5v11l9.5-5.5z",
    pause: "M3.5 2h3.2v12H3.5zM9.3 2h3.2v12H9.3z",
    back: "M3 2h2v12H3zM13.5 2v12L5.5 8z",
    next: "M11 2h2v12h-2zM2.5 2v12L10.5 8z",
  };
  const icon = (p, s) =>
    `<svg viewBox="0 0 16 16" width="${s}" height="${s}" fill="currentColor"><path d="${p}"/></svg>`;

  // ───────────────────────── Pagine (ex Custom App) ─────────────────────────
const cnReact = Spicetify.React;
const { useState, useEffect, useRef } = cnReact;
const cnH = cnReact.createElement;

// ───────────────────────── Stile ─────────────────────────
(function cnInjectStyle() {
  const old = document.getElementById("cn-app-style");
  if (old) old.remove();
  const s = document.createElement("style");
  s.id = "cn-app-style";
  s.textContent = `
    .cn-app { position: relative; isolation: isolate; min-height: 100%; padding: 20px 36px 60px;
      color: #f5f5f7; background: #0b0c10; overflow: hidden; }
    .cn-backdrop { position: absolute; inset: -90px; z-index: -2; background-size: cover; background-position: center;
      filter: blur(70px) saturate(1.4); opacity: .4; transition: background-image .6s ease; }
    .cn-fade { position: absolute; inset: 0; z-index: -1;
      background: linear-gradient(180deg, rgba(11,12,16,0) 0%, rgba(11,12,16,.55) 45%, #0b0c10 85%); }

    .cn-page-title { margin: 0 12px 4px; font-size: 44px; font-weight: 800; letter-spacing: -.02em; }
    .cn-page-sub { margin: 0 12px 10px; font-size: 18px; color: rgba(255,255,255,.62); }

    .cn-hero { display: flex; align-items: center; gap: 38px; margin: 0 12px 34px; }
    .cn-cover { flex: none; width: 240px; height: 240px; border-radius: 22px; background-color: #1b1d24;
      background-size: cover; background-position: center; box-shadow: 0 26px 60px rgba(0,0,0,.55); }
    .cn-hero-text { min-width: 0; }
    .cn-now { font-size: 16px; color: rgba(255,255,255,.62); margin-bottom: 8px; }
    .cn-hero-title { font-size: 48px; line-height: 1.1; font-weight: 800; letter-spacing: -.02em;
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .cn-hero-artist { font-size: 24px; color: rgba(255,255,255,.7); margin-top: 8px; }
    .cn-ctrls { display: flex; gap: 18px; margin-top: 28px; }
    .cn-ctrl { width: 68px; height: 68px; border-radius: 50%; border: 0; cursor: pointer; padding: 0;
      display: grid; place-items: center; color: #fff; background: rgba(255,255,255,.14); }
    .cn-ctrl.main { background: #fff; color: #111; }
    body .cn-ctrl.cn-focus { border-radius: 50% !important; }

    .cn-section { margin-bottom: 10px; }
    .cn-section h2 { margin: 0 0 0 12px; font-size: 26px; font-weight: 700; letter-spacing: -.01em; }
    .cn-row { display: flex; gap: 14px; overflow-x: auto; overflow-y: hidden; padding: 22px 12px 30px;
      scroll-behavior: smooth; scroll-snap-type: x proximity; scrollbar-width: none; }
    .cn-row::-webkit-scrollbar { display: none; }

    .cn-tile.main-card-card { flex: none; width: 220px; padding: 10px !important; cursor: pointer;
      background: transparent !important; border-radius: 14px !important; }
    .cn-art { position: relative; width: 200px; height: 200px; border-radius: 12px; background-color: #1b1d24;
      background-size: cover; background-position: center; box-shadow: 0 10px 26px rgba(0,0,0,.4); }
    .cn-art.round { border-radius: 50%; }
    .cn-play { position: absolute; right: 10px; bottom: 10px; width: 52px; height: 52px; border-radius: 50%;
      border: 0; padding: 0; display: grid; place-items: center; cursor: pointer; color: #111; background: #fff;
      opacity: 0; transform: translateY(6px); transition: opacity .15s ease, transform .15s ease; }
    .cn-tile.cn-focus .cn-play, .cn-tile:hover .cn-play { opacity: 1; transform: none; }
    .cn-title { margin-top: 12px; font-size: 17px; font-weight: 700; white-space: nowrap;
      overflow: hidden; text-overflow: ellipsis; }
    .cn-sub { margin-top: 2px; font-size: 14px; color: rgba(255,255,255,.62); white-space: nowrap;
      overflow: hidden; text-overflow: ellipsis; }
    .cn-msg { margin: 30px 12px; font-size: 18px; color: rgba(255,255,255,.62); }

    /* Cerca + tastiera su schermo */
    .cn-search { display: flex; flex-direction: column; align-items: center; margin: 4px 0 18px; }
    .cn-query { width: min(760px, 100%); box-sizing: border-box; min-height: 68px; padding: 12px 24px;
      margin-bottom: 22px; display: flex; align-items: center; border-radius: 18px;
      background: rgba(255,255,255,.1); font-size: 30px; font-weight: 600; overflow: hidden; }
    .cn-query .ph { color: rgba(255,255,255,.45); font-weight: 500; }
    .cn-caret { width: 3px; height: 34px; margin-left: 3px; background: #fff; animation: cn-blink 1s steps(1) infinite; }
    @keyframes cn-blink { 50% { opacity: 0; } }
    .cn-osk { display: flex; flex-direction: column; gap: 14px; padding: 8px; }
    .cn-osk-row { display: flex; gap: 14px; justify-content: center; }
    .cn-key { min-width: 66px; height: 62px; padding: 0 14px; border: 0; border-radius: 14px; cursor: pointer;
      font: inherit; font-size: 24px; font-weight: 700; color: #fff; background: rgba(255,255,255,.12); }
    .cn-key.wide { min-width: 360px; }
    .cn-key.fn { min-width: 150px; font-size: 18px; background: rgba(255,255,255,.2); }
    body .cn-key.cn-focus { border-radius: 14px !important; }

    /* Livello a schermo intero che sostituisce la vecchia Custom App */
    #cn-app-root { position: fixed; inset: 0; z-index: 8000; display: none; box-sizing: border-box;
      padding: 76px 0 112px; overflow-x: hidden; overflow-y: auto; background: #0b0c10; }
    #cn-app-root::-webkit-scrollbar { display: none; }
    body.cn-shell.cn-overlay #cn-app-root { display: block; }
    body.cn-shell.cn-overlay.cn-hero-visible #cn-app-root { padding-bottom: 0; }
    body.cn-shell.cn-overlay .Root__main-view { display: none !important; }
    @media (max-width: 900px) {
      .cn-hero { gap: 22px; }
      .cn-cover { width: 180px; height: 180px; }
      .cn-hero-title { font-size: 36px; }
      .cn-hero-artist { font-size: 20px; }
    }
    @media (max-width: 600px) {
      #cn-app-root { padding-top: 64px; }
      .cn-app { padding: 18px 12px 36px; }
      .cn-hero { align-items: flex-start; gap: 16px; margin: 0 4px 24px; }
      .cn-cover { width: 112px; height: 112px; border-radius: 14px; }
      .cn-now { font-size: 13px; }
      .cn-hero-title { font-size: 24px; }
      .cn-hero-artist { font-size: 16px; }
      .cn-ctrls { gap: 10px; margin-top: 14px; }
      .cn-ctrl { width: 48px; height: 48px; }
      .cn-page-title { font-size: 32px; }
      .cn-art { width: 150px; height: 150px; }
      .cn-tile.main-card-card { width: 170px; }
      .cn-query { min-height: 56px; padding: 10px 16px; font-size: 20px; }
      .cn-osk { gap: 8px; padding: 4px; }
      .cn-osk-row { gap: 5px; }
      .cn-key { min-width: 0; flex: 1; height: 44px; padding: 0 5px; font-size: 16px; }
      .cn-key.wide { min-width: 0; flex: 5; }
      .cn-key.fn { min-width: 0; flex: 2; font-size: 13px; }
      #cn-mini { width: calc(100% - 24px); height: 66px; bottom: 10px; gap: 10px; padding-right: 12px; }
      .cn-mini-cover { width: 46px; height: 46px; }
      .cn-mini-t { font-size: 14px; }
      .cn-mini-a { font-size: 12px; }
      .cn-mini-ctrls { gap: 4px; }
      .cn-mini-ctrls button { width: 38px; height: 38px; }
    }
  `;
  document.head.appendChild(s);
})();

// ───────────────────────── Utilità ─────────────────────────
const CN_PATH = {
  play: "M4 2.5v11l9.5-5.5z",
  pause: "M3.5 2h3.2v12H3.5zM9.3 2h3.2v12H9.3z",
  back: "M3 2h2v12H3zM13.5 2v12L5.5 8z",
  next: "M11 2h2v12h-2zM2.5 2v12L10.5 8z",
};

function cnIcon(path, size) {
  return cnH("svg", { viewBox: "0 0 16 16", width: size, height: size, fill: "currentColor" },
    cnH("path", { d: path }));
}

function cnImg(u) {
  if (!u) return "";
  return u.indexOf("spotify:image:") === 0 ? "https://i.scdn.co/image/" + u.slice(14) : u;
}

function cnPathFromUri(uri) {
  if (typeof uri !== "string") return null;
  const p = uri.split(":");
  if (p[0] !== "spotify" || p.length < 3 || !p[1] || !p[2]) return null;
  return "/" + p[1] + "/" + p[2];
}

function cnPlay(uri) {
  if (typeof uri !== "string" || !uri) return;
  try {
    const result = Spicetify.Player.playUri
      ? Spicetify.Player.playUri(uri)
      : Spicetify.Platform.PlayerAPI.play({ uri: uri }, {}, {});
    if (result && typeof result.catch === "function") {
      result.catch(() => Spicetify.showNotification(tr("Non riesco a riprodurre questo elemento", "Could not play this item"), true));
    }
    return result;
  } catch (e) {
    Spicetify.showNotification(tr("Non riesco a riprodurre questo elemento", "Could not play this item"), true);
  }
}

function cnOpen(item) {
  if (!item || !item.uri) return;
  if (item.type === "track") cnPlay(item.uri);
  else {
    const path = cnPathFromUri(item.uri);
    if (path) Spicetify.Platform.History.push(path);
  }
}

// ───────────────────────── Dati ─────────────────────────
const cnCaches = {};

function cnToken() {
  try {
    const st = Spicetify.Platform.AuthorizationAPI.getState();
    if (st && st.token && st.token.accessToken) return st.token.accessToken;
  } catch (e) { /* prova l'altro metodo */ }
  try { return Spicetify.Platform.Session.accessToken; } catch (e) { return ""; }
}

async function cnGet(url) {
  // 1) metodo di Spicetify
  try {
    const r = await Spicetify.CosmosAsync.get(url);
    if (r && !r.error) return r;
  } catch (e) { /* passa al metodo 2 */ }
  // 2) richiesta diretta con il token di sessione
  try {
    const token = cnToken();
    if (!token) return null;
    const res = await fetch(url, { headers: { Authorization: "Bearer " + token } });
    if (res.ok) return await res.json();
  } catch (e) { /* ignora */ }
  return null;
}

const cnFirstImg = (imgs) => (imgs && imgs.length ? imgs[0].url : "");
const cnNames = (arr) => (arr || []).map((a) => a.name).join(", ");

function cnTrack(t) {
  return { uri: t.uri, type: "track", title: t.name, sub: cnNames(t.artists), image: cnFirstImg(t.album && t.album.images) };
}
function cnAlbum(a) {
  return { uri: a.uri, type: "album", title: a.name, sub: cnNames(a.artists), image: cnFirstImg(a.images) };
}
function cnArtist(a) {
  return { uri: a.uri, type: "artist", title: a.name, sub: tr("Artista", "Artist"), image: cnFirstImg(a.images) };
}
function cnPlaylist(p) {
  return {
    uri: p.uri, type: "playlist", title: p.name,
    sub: p.owner && p.owner.display_name ? tr("Di ", "By ") + p.owner.display_name : "Playlist",
    image: cnFirstImg(p.images),
  };
}

const cnList = (r, key) => (r && r[key] && r[key].items ? r[key].items.filter(Boolean) : []);

async function cnLoadHome() {
  const [recent, lists, artists] = await Promise.all([
    cnGet("https://api.spotify.com/v1/me/player/recently-played?limit=40"),
    cnGet("https://api.spotify.com/v1/me/playlists?limit=30"),
    cnGet("https://api.spotify.com/v1/me/top/artists?limit=20&time_range=medium_term"),
  ]);
  const seen = new Set();
  const recentItems = ((recent && recent.items) || [])
    .map((i) => i.track)
    .filter((t) => t && !seen.has(t.uri) && seen.add(t.uri))
    .slice(0, 20).map(cnTrack);
  return [
    { id: "recent", title: tr("Riprodotti di recente", "Recently played"), items: recentItems },
    { id: "playlists", title: tr("Le tue playlist", "Your playlists"), items: ((lists && lists.items) || []).filter(Boolean).map(cnPlaylist) },
    { id: "artists", title: tr("Artisti che ascolti di più", "Your top artists"), items: ((artists && artists.items) || []).filter(Boolean).map(cnArtist) },
  ];
}

async function cnLoadLibrary() {
  const [lists, albums, artists, liked] = await Promise.all([
    cnGet("https://api.spotify.com/v1/me/playlists?limit=50"),
    cnGet("https://api.spotify.com/v1/me/albums?limit=30"),
    cnGet("https://api.spotify.com/v1/me/following?type=artist&limit=30"),
    cnGet("https://api.spotify.com/v1/me/tracks?limit=30"),
  ]);
  return [
    { id: "playlists", title: "Playlist", items: ((lists && lists.items) || []).filter(Boolean).map(cnPlaylist) },
    { id: "albums", title: tr("Album salvati", "Saved albums"), items: ((albums && albums.items) || []).map((i) => i.album).filter(Boolean).map(cnAlbum) },
    { id: "artists", title: tr("Artisti che segui", "Artists you follow"), items: cnList(artists, "artists").map(cnArtist) },
    { id: "liked", title: tr("Brani che ti piacciono", "Liked Songs"), items: ((liked && liked.items) || []).map((i) => i.track).filter(Boolean).map(cnTrack) },
  ];
}

async function cnSearch(q) {
  const r = await cnGet("https://api.spotify.com/v1/search?type=track,artist,album,playlist&limit=10&q=" + encodeURIComponent(q));
  if (!r) return null;
  return [
    { id: "s-tracks", title: tr("Brani", "Tracks"), items: cnList(r, "tracks").map(cnTrack) },
    { id: "s-artists", title: tr("Artisti", "Artists"), items: cnList(r, "artists").map(cnArtist) },
    { id: "s-albums", title: "Album", items: cnList(r, "albums").map(cnAlbum) },
    { id: "s-playlists", title: "Playlist", items: cnList(r, "playlists").map(cnPlaylist) },
  ];
}

function cnQueueItems() {
  const list = (Spicetify.Queue && Spicetify.Queue.nextTracks) || [];
  return list.map((t) => {
    const ct = t.contextTrack || t;
    const m = ct.metadata || {};
    return {
      uri: ct.uri, type: "track", title: m.title || "", sub: m.artist_name || "",
      image: cnImg(m.image_xlarge_url || m.image_large_url || m.image_url),
    };
  }).filter((x) => x.uri && x.uri.indexOf("spotify:track:") === 0).slice(0, 30);
}

function cnUseRows(key, loader) {
  const [rows, setRows] = useState(cnCaches[key] || null);
  useEffect(() => {
    if (cnCaches[key]) { setRows(cnCaches[key]); return; }
    let alive = true;
    Promise.resolve().then(loader).then((r) => {
      const safeRows = Array.isArray(r) ? r.filter((x) => x && Array.isArray(x.items)) : [];
      if (safeRows.some((x) => x.items.length)) cnCaches[key] = safeRows;
      if (alive) setRows(safeRows);
    }).catch(() => {
      if (alive) setRows([]);
    });
    return () => { alive = false; };
  }, [key]);
  return rows;
}

// ───────────────────────── In riproduzione ─────────────────────────
function cnReadNp() {
  const d = Spicetify.Player.data || {};
  const item = d.item || d.track || {};
  const m = item.metadata || {};
  const artists = item.artists ? item.artists.map((a) => a.name).join(", ") : "";
  return {
    title: m.title || item.name || "",
    artist: m.artist_name || artists,
    image: cnImg(m.image_xlarge_url || m.image_large_url || m.image_url ||
      (item.images && item.images[0] && item.images[0].url)),
    playing: Spicetify.Player.isPlaying(),
  };
}

function cnUseNowPlaying() {
  const [np, setNp] = useState(cnReadNp);
  useEffect(() => {
    const update = () => setNp(cnReadNp());
    Spicetify.Player.addEventListener("songchange", update);
    Spicetify.Player.addEventListener("onplaypause", update);
    return () => {
      Spicetify.Player.removeEventListener("songchange", update);
      Spicetify.Player.removeEventListener("onplaypause", update);
    };
  }, []);
  return np;
}

// ───────────────────────── Componenti comuni ─────────────────────────
function CnTile({ item }) {
  return cnH("div", {
    className: "main-card-card cn-tile", role: "button", tabIndex: 0,
    "aria-label": (item.type === "track" ? tr("Riproduci ", "Play ") : tr("Apri ", "Open ")) + item.title,
    onClick: () => cnOpen(item),
    onKeyDown: (e) => {
      if (e.target !== e.currentTarget) return;
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); cnOpen(item); }
    },
  },
    cnH("div", {
      className: "cn-art" + (item.type === "artist" ? " round" : ""),
      style: { backgroundImage: item.image ? "url(" + item.image + ")" : "none" },
    },
      cnH("button", {
        className: "cn-play", "aria-label": tr("Riproduci ", "Play ") + item.title,
        tabIndex: -1, "aria-hidden": true,
        onClick: (e) => { e.stopPropagation(); cnPlay(item.uri); },
      }, cnIcon(CN_PATH.play, 24))),
    cnH("div", { className: "cn-title" }, item.title),
    cnH("div", { className: "cn-sub" }, item.sub));
}

function CnSection({ row }) {
  return cnH("section", { className: "cn-section" },
    cnH("h2", null, row.title),
    cnH("div", { className: "cn-row" }, row.items.map((it, i) => cnH(CnTile, { key: it.uri + i, item: it }))));
}

function CnRows({ rows, emptyText }) {
  if (rows === null) return cnH("div", { className: "cn-msg" }, tr("Carico i contenuti…", "Loading…"));
  const visible = rows.filter((r) => r.items.length);
  if (!visible.length) return cnH("div", { className: "cn-msg" }, emptyText);
  return visible.map((r) => cnH(CnSection, { key: r.id, row: r }));
}

function CnHero({ np }) {
  const has = !!np.title;
  return cnH("div", { className: "cn-hero" },
    cnH("div", { className: "cn-cover", style: { backgroundImage: np.image ? "url(" + np.image + ")" : "none" } }),
    cnH("div", { className: "cn-hero-text" },
      cnH("div", { className: "cn-now" }, has ? (np.playing ? tr("In riproduzione", "Now playing") : tr("In pausa", "Paused")) : tr("Niente in riproduzione", "Nothing playing")),
      cnH("div", { className: "cn-hero-title" }, has ? np.title : tr("Scegli qualcosa da ascoltare", "Choose something to play")),
      has ? cnH("div", { className: "cn-hero-artist" }, np.artist) : null,
      cnH("div", { className: "cn-ctrls" },
        cnH("button", { className: "cn-ctrl", "aria-label": tr("Traccia precedente", "Previous track"), onClick: () => Spicetify.Player.back() },
          cnIcon(CN_PATH.back, 30)),
        cnH("button", { className: "cn-ctrl main", "aria-label": np.playing ? tr("Pausa", "Pause") : tr("Riproduci", "Play"), onClick: () => Spicetify.Player.togglePlay() },
          cnIcon(np.playing ? CN_PATH.pause : CN_PATH.play, 32)),
        cnH("button", { className: "cn-ctrl", "aria-label": tr("Traccia successiva", "Next track"), onClick: () => Spicetify.Player.next() },
          cnIcon(CN_PATH.next, 30)))));
}

// ───────────────────────── Pagine ─────────────────────────
function CnHome({ np }) {
  const rows = cnUseRows("home", cnLoadHome);
  useEffect(() => {
    document.body.classList.add("cn-hero-visible");
    return () => document.body.classList.remove("cn-hero-visible");
  }, []);
  return [
    cnH(CnHero, { key: "hero", np: np }),
    cnH(CnRows, { key: "rows", rows: rows, emptyText: tr("Non riesco a caricare i contenuti. Controlla la connessione e riapri la pagina.", "Could not load this page. Check your connection and reopen it.") }),
  ];
}

function CnLibrary() {
  const rows = cnUseRows("library", cnLoadLibrary);
  return [
    cnH("h1", { key: "t", className: "cn-page-title" }, tr("Libreria", "Library")),
    cnH(CnRows, { key: "rows", rows: rows, emptyText: tr("La libreria è vuota o non si carica.", "Your library is empty or could not be loaded.") }),
  ];
}

function CnQueue() {
  const items = cnQueueItems();
  return [
    cnH("h1", { key: "t", className: "cn-page-title" }, tr("Coda", "Queue")),
    items.length
      ? cnH(CnSection, { key: "q", row: { id: "queue", title: tr("Prossimi brani", "Up next"), items: items } })
      : cnH("div", { key: "m", className: "cn-msg" }, tr("La coda è vuota. Avvia un brano o una playlist.", "Your queue is empty. Play a track or playlist.")),
  ];
}

const CN_KEYS = [
  ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
  ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
  ["a", "s", "d", "f", "g", "h", "j", "k", "l", "'"],
  ["z", "x", "c", "v", "b", "n", "m", "-", "."],
];

function CnSearch() {
  const [q, setQ] = useState(window.cnQuery || "");
  const [rows, setRows] = useState(null);
  const [failed, setFailed] = useState(false);
  const ticket = useRef(0);

  useEffect(() => { window.cnQuery = q; }, [q]);

  // Ricerca con piccolo ritardo mentre si digita
  useEffect(() => {
    const mine = ++ticket.current;
    const term = q.trim();
    if (term.length < 2) { setRows(null); setFailed(false); return; }
    setRows(null);
    setFailed(false);
    const timer = setTimeout(() => {
      cnSearch(term).then((r) => {
        if (mine !== ticket.current) return;
        if (r) setRows(r);
        else { setRows([]); setFailed(true); }
      });
    }, 450);
    return () => clearTimeout(timer);
  }, [q]);

  // Tastiera fisica
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Backspace") setQ((v) => v.slice(0, -1));
      else if (e.key.length === 1 && e.key !== " ") setQ((v) => v + e.key.toLowerCase());
      else if (e.key === " ") { e.preventDefault(); setQ((v) => v + " "); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const key = (label, onClick, cls) =>
    cnH("button", { key: label, className: "cn-key" + (cls ? " " + cls : ""), onClick: onClick }, label);
  const type = (ch) => () => setQ((v) => v + ch);

  const keyRows = CN_KEYS.map((r, i) => {
    const keys = r.map((ch) => key(ch, type(ch)));
    if (i === 2) keys.push(key(tr("Cancella", "Delete"), () => setQ((v) => v.slice(0, -1)), "fn"));
    return cnH("div", { key: i, className: "cn-osk-row" }, keys);
  });
  keyRows.push(cnH("div", { key: "last", className: "cn-osk-row" },
    key(tr("Spazio", "Space"), type(" "), "wide"),
    key(tr("Svuota", "Clear"), () => setQ(""), "fn")));

  return [
    cnH("div", { key: "s", className: "cn-search" },
      cnH("div", { className: "cn-query" },
        q ? cnH("span", null, q) : cnH("span", { className: "ph" }, tr("Cerca brani, artisti, album, playlist", "Search tracks, artists, albums, or playlists")),
        cnH("span", { className: "cn-caret" })),
      cnH("div", { className: "cn-osk" }, keyRows)),
    q.trim().length < 2
      ? null
      : failed
        ? cnH("div", { key: "e", className: "cn-msg" }, tr("Ricerca non riuscita. Controlla la connessione e riprova.", "Search failed. Check your connection and try again."))
        : cnH(CnRows, { key: "r", rows: rows, emptyText: tr("Nessun risultato per \"", "No results for \"") + q.trim() + "\"." }),
  ];
}

// ───────────────────────── App ─────────────────────────
function CnApp() {
  const np = cnUseNowPlaying();
  const [page, setPage] = useState(window.cnPage || "home");

  useEffect(() => {
    const onPage = (e) => setPage(e.detail || "home");
    window.addEventListener("cn-page", onPage);
    return () => window.removeEventListener("cn-page", onPage);
  }, []);

  useEffect(() => { window.cnPage = page; }, [page]);

  let body;
  if (page === "search") body = cnH(CnSearch);
  else if (page === "library") body = cnH(CnLibrary);
  else if (page === "queue") body = cnH(CnQueue);
  else body = cnH(CnHome, { np: np });

  return cnH("div", { className: "cn-app" },
    cnH("div", { className: "cn-backdrop", style: { backgroundImage: np.image ? "url(" + np.image + ")" : "none" } }),
    cnH("div", { className: "cn-fade" }),
    body);
}


  // ───────────────────────── Stile ─────────────────────────
  const style = document.createElement("style");
  style.id = "cn-shell-style";
  style.textContent = `
    /* Nasconde l'interfaccia classica */
    body.cn-shell .Root__nav-bar,
    body.cn-shell .Root__right-sidebar,
    body.cn-shell .Root__globalNav,
    body.cn-shell .Root__now-playing-bar,
    body.cn-shell [data-testid="now-playing-bar"],
    body.cn-shell .main-topBar-container { display: none !important; }

    /* La pagina occupa tutta la finestra, con spazio per barra e player */
    body.cn-shell .Root__top-container { gap: 0 !important; padding: 0 !important; }
    body.cn-shell .Root__main-view {
      box-sizing: border-box; margin: 0 !important; border-radius: 0 !important;
      padding-top: 80px; padding-bottom: 112px; background: #0b0c10 !important;
    }
    body.cn-shell.cn-hero-visible .Root__main-view { padding-bottom: 0; }

    /* Barra a schede */
    #cn-top { position: fixed; top: 0; left: 0; right: 0; height: 76px; z-index: 9000; display: none;
      align-items: center; padding: 0 150px; box-sizing: border-box; -webkit-app-region: drag;
      background: linear-gradient(180deg, #0b0c10 60%, rgba(11,12,16,0)); }
    body.cn-shell #cn-top { display: flex; }
    #cn-top button { -webkit-app-region: no-drag; }
    #cn-clock { flex: 1 1 0; font-size: 20px; font-weight: 600; color: rgba(255,255,255,.7);
      font-variant-numeric: tabular-nums; }
    #cn-tabs { flex: none; display: flex; gap: 10px; }
    #cn-right { flex: 1 1 0; display: flex; justify-content: flex-end; }
    .cn-tab, #cn-exit { border: 0; cursor: pointer; font: inherit; color: rgba(255,255,255,.62); background: transparent; }
    .cn-tab { font-size: 22px; font-weight: 700; padding: 10px 26px; border-radius: 999px; }
    .cn-tab.on { color: #fff; background: rgba(255,255,255,.14); }
    #cn-exit { font-size: 15px; font-weight: 600; padding: 8px 16px; border-radius: 999px; background: rgba(255,255,255,.08); }
    body .cn-tab.cn-focus, body #cn-exit.cn-focus { border-radius: 999px !important; }

    /* Player flottante */
    #cn-mini { position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%);
      width: min(920px, calc(100% - 72px)); height: 78px; z-index: 9000; display: none; align-items: center;
      gap: 16px; padding: 0 20px 0 10px; box-sizing: border-box; border-radius: 26px;
      background: rgba(28,30,38,.84); backdrop-filter: blur(18px); box-shadow: 0 18px 50px rgba(0,0,0,.5); }
    body.cn-shell #cn-mini.has { display: flex; }
    body.cn-shell.cn-hero-visible #cn-mini { display: none; }
    .cn-mini-cover { flex: none; width: 58px; height: 58px; border-radius: 16px; background-color: #1b1d24;
      background-size: cover; background-position: center; }
    .cn-mini-meta { flex: 1; min-width: 0; }
    .cn-mini-t { font-size: 18px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cn-mini-a { font-size: 14px; color: rgba(255,255,255,.62); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cn-mini-ctrls { display: flex; gap: 10px; }
    .cn-mini-ctrls button { width: 48px; height: 48px; border-radius: 50%; border: 0; padding: 0; cursor: pointer;
      display: grid; place-items: center; color: #fff; background: rgba(255,255,255,.14); }
    .cn-mini-ctrls button.main { background: #fff; color: #111; }
    body .cn-mini-ctrls button.cn-focus { border-radius: 50% !important; }
    .cn-mini-bar { position: absolute; left: 0; right: 0; bottom: 0; height: 4px; overflow: hidden;
      border-radius: 0 0 26px 26px; background: rgba(255,255,255,.12); }
    .cn-mini-bar i { display: block; height: 100%; width: 0; background: #fff; }

    /* I suggerimenti dei tasti stanno sopra il player */
    body.cn-shell #cn-hints { bottom: 128px; }

    @media (max-width: 900px) {
      #cn-top { padding: 0 24px; }
      #cn-clock, #cn-right { flex: 0 0 auto; }
      #cn-tabs { flex: 1; justify-content: center; gap: 4px; }
      .cn-tab { padding: 10px 14px; font-size: 18px; }
    }
    @media (max-width: 600px) {
      #cn-top { height: 64px; padding: 0 12px; }
      #cn-clock { display: none; }
      #cn-tabs { justify-content: space-around; }
      .cn-tab { padding: 8px 10px; font-size: 16px; }
      #cn-exit { font-size: 12px; padding: 7px 10px; }
    }
  `;
  document.head.appendChild(style);

  // ───────────────────────── DOM: barra a schede ─────────────────────────
  const top = document.createElement("div");
  top.id = "cn-top";
  top.innerHTML =
    '<div id="cn-clock"></div>' +
    '<div id="cn-tabs">' +
    TABS.map(([id, label]) => `<button class="cn-tab" data-tab="${id}">${label}</button>`).join("") +
    "</div>" +
    `<div id="cn-right"><button id="cn-exit">${tr("Spotify classico", "Standard Spotify")}</button></div>`;
  document.body.appendChild(top);

  // ───────────────────────── DOM: player flottante ─────────────────────────
  const mini = document.createElement("div");
  mini.id = "cn-mini";
  mini.innerHTML =
    '<div class="cn-mini-cover"></div>' +
    '<div class="cn-mini-meta"><div class="cn-mini-t"></div><div class="cn-mini-a"></div></div>' +
    '<div class="cn-mini-ctrls">' +
    `<button data-act="back" aria-label="${tr("Traccia precedente", "Previous track")}">${icon(P.back, 22)}</button>` +
    `<button data-act="play" class="main" aria-label="${tr("Play/Pausa", "Play/Pause")}">${icon(P.play, 24)}</button>` +
    `<button data-act="next" aria-label="${tr("Traccia successiva", "Next track")}">${icon(P.next, 22)}</button>` +
    "</div>" +
    '<div class="cn-mini-bar"><i></i></div>';
  document.body.appendChild(mini);

  const elCover = mini.querySelector(".cn-mini-cover");
  const elTitle = mini.querySelector(".cn-mini-t");
  const elArtist = mini.querySelector(".cn-mini-a");
  const elPlay = mini.querySelector("[data-act=play]");
  const elBar = mini.querySelector(".cn-mini-bar i");
  const elClock = top.querySelector("#cn-clock");

  mini.querySelector("[data-act=back]").addEventListener("click", () => Spicetify.Player.back());
  mini.querySelector("[data-act=next]").addEventListener("click", () => Spicetify.Player.next());
  elPlay.addEventListener("click", () => Spicetify.Player.togglePlay());

  // ───────────────────────── Dati del brano ─────────────────────────
  function imgUrl(u) {
    if (!u) return "";
    return u.indexOf("spotify:image:") === 0 ? "https://i.scdn.co/image/" + u.slice(14) : u;
  }

  function readNp() {
    const d = Spicetify.Player.data || {};
    const item = d.item || d.track || {};
    const m = item.metadata || {};
    const artists = item.artists ? item.artists.map((a) => a.name).join(", ") : "";
    return {
      title: m.title || item.name || "",
      artist: m.artist_name || artists,
      image: imgUrl(m.image_xlarge_url || m.image_large_url || m.image_url ||
        (item.images && item.images[0] && item.images[0].url)),
      playing: Spicetify.Player.isPlaying(),
    };
  }

  function drawMini() {
    const d = readNp();
    mini.classList.toggle("has", !!d.title);
    elCover.style.backgroundImage = d.image ? "url(" + d.image + ")" : "none";
    elTitle.textContent = d.title;
    elArtist.textContent = d.artist;
    elPlay.innerHTML = icon(d.playing ? P.pause : P.play, 24);
  }

  function drawProgress() {
    if (!document.body.classList.contains("cn-shell")) return;
    const dur = Spicetify.Player.getDuration();
    const pos = Spicetify.Player.getProgress();
    elBar.style.width = dur ? Math.min(100, (pos / dur) * 100) + "%" : "0%";
  }

  function drawClock() {
    elClock.textContent = new Date().toLocaleTimeString(italian ? "it-IT" : "en", { hour: "2-digit", minute: "2-digit" });
  }

  Spicetify.Player.addEventListener("songchange", drawMini);
  Spicetify.Player.addEventListener("onplaypause", drawMini);
  setInterval(drawProgress, 500);
  setInterval(drawClock, 20000);
  drawMini();
  drawClock();

  // ───────────────────────── Schede ─────────────────────────
  // ───────────────────────── Schede e livello a schermo intero ─────────────────────────
  const appRoot = document.createElement("div");
  appRoot.id = "cn-app-root";
  document.body.appendChild(appRoot);

  let reactRoot = null;
  let overlayOn = false;
  let shownPath = "";

  function mountApp() {
    const RD = Spicetify.ReactDOM;
    const element = cnH(CnApp);
    const create = RD.createRoot || (RD.client && RD.client.createRoot);
    if (create) {
      reactRoot = create(appRoot);
      reactRoot.render(element);
    } else {
      RD.render(element, appRoot);
    }
  }

  function unmountApp() {
    const RD = Spicetify.ReactDOM;
    if (reactRoot) { reactRoot.unmount(); reactRoot = null; }
    else if (RD.unmountComponentAtNode) RD.unmountComponentAtNode(appRoot);
  }

  function markTabs() {
    const cur = overlayOn ? (window.cnPage || "home") : null;
    top.querySelectorAll(".cn-tab").forEach((b) => b.classList.toggle("on", b.dataset.tab === cur));
  }

  function showOverlay() {
    if (overlayOn) return;
    overlayOn = true;
    shownPath = Spicetify.Platform.History.location.pathname;
    document.body.classList.add("cn-overlay");
    mountApp();
    markTabs();
    window.dispatchEvent(new CustomEvent("cn-view"));
  }

  function hideOverlay() {
    if (!overlayOn) return;
    overlayOn = false;
    document.body.classList.remove("cn-overlay");
    unmountApp();
    markTabs();
    window.dispatchEvent(new CustomEvent("cn-view"));
  }

  function goTab(tab) {
    window.cnPage = tab;
    if (overlayOn) window.dispatchEvent(new CustomEvent("cn-page", { detail: tab }));
    else showOverlay();
    markTabs();
    window.dispatchEvent(new CustomEvent("cn-view"));
  }

  top.querySelectorAll(".cn-tab").forEach((b) => b.addEventListener("click", () => goTab(b.dataset.tab)));
  window.addEventListener("cn-page", markTabs);

  // Se si apre una pagina vera di Spotify (album, artista, playlist) il livello si chiude
  Spicetify.Platform.History.listen((loc) => {
    if (overlayOn && loc && loc.pathname !== shownPath) hideOverlay();
  });

  // B sul controller: dalle pagine interne torna alla Home
  window.cnBack = () => {
    if (!overlayOn) return false;
    if ((window.cnPage || "home") !== "home") goTab("home");
    return true;
  };

  // ───────────────────────── Attiva / disattiva ─────────────────────────
  let menuItem = null;

  function setShell(on, silent) {
    document.body.classList.toggle("cn-shell", on);
    try { localStorage.setItem(STORE, on ? "1" : "0"); } catch (e) { /* ignora */ }
    if (menuItem) menuItem.setState(on);
    if (on) showOverlay(); else hideOverlay();
    if (!on && !silent) {
      Spicetify.showNotification(tr("Spotify classico. Per tornare alla Console: Ctrl+Maiusc+Y o menu del profilo.", "Standard Spotify. Press Ctrl+Shift+Y or use the profile menu to return to Console."));
    }
  }

  const isOn = () => document.body.classList.contains("cn-shell");

  top.querySelector("#cn-exit").addEventListener("click", () => setShell(false));

  window.cnShellToggle = () => setShell(!isOn());
  window.cnGoTab = (tab) => { if (!isOn()) setShell(true, true); goTab(tab); };

  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.shiftKey && e.code === "KeyY") { e.preventDefault(); window.cnShellToggle(); }
  });

  let initial = true;
  try { initial = localStorage.getItem(STORE) !== "0"; } catch (e) { /* ignora */ }

  try {
    menuItem = new Spicetify.Menu.Item(tr("Modalità Console", "Console mode"), initial, (self) => {
      const next = !self.isEnabled;
      self.setState(next);
      setShell(next);
    });
    menuItem.register();
  } catch (e) { /* il menu è opzionale */ }

  setShell(initial, true);
})();
