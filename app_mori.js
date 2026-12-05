// ==========================================
// 1. DATI PERSONALIZZABILI (CANZONI & RICORDI)
// ==========================================
const TRACKS = [
  {
    id: "song-1",
    title: "20th century boys",
    artist: "t. rex",
    src: "assets/audio/canzone1.mp3",
    cover: "assets/foto/cover1.jpg"
  },
  {
    id: "song-2",
    title: "why can't i be you?",
    artist: "the cure",
    src: "assets/audio/canzone2.mp3",
    cover: "assets/foto/cover2.jpg"
  },
  {
    id: "song-3",
    title: "bandiera bianca",
    artist: "franco battiato",
    src: "assets/audio/canzone3.mp3",
    cover: "assets/foto/cover3.jpg"
  }
];

const MEMORIES = [
  {
    id: "mem-1",
    title: "berlin <3",
    date: "school trip 2025",
    thumb: "assets/foto/mare1.jpg",
    photos: [
      "assets/foto/mare1.jpg",
      "assets/foto/mare2.jpg",
      "assets/foto/mare3.jpg",
      "assets/foto/mare4.jpg",
      "assets/foto/mare5.jpg",
    ],
    description: "berlin loved us <3",
    trackId: "song-1"
  },
  {
    id: "mem-2",
    title: "münchen(‾◡◝)",
    date: "autunno 2025",
    thumb: "assets/foto/citta1.jpg",
    photos: [
      "assets/foto/citta1.jpg",
      "assets/foto/citta2.jpg",
      "assets/foto/citta3.jpg",
      "assets/foto/citta4.jpg",
      "assets/foto/citta5.jpg",
      "assets/foto/citta6.jpg",
      "assets/foto/citta7.jpg",
    ],
    description: "beeeeeeeer ( •̀ ω •́ )✧",
    trackId: "song-2"
  }
];

// ==========================================
// 1b. HELPER CONDIVISI (storage, IndexedDB, pannelli "+")
// ==========================================
const byId = (id) => document.getElementById(id);
const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const uid = (p) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// Database locale per file pesanti (mp3, copertine, foto caricate dal dispositivo)
const BLOB_DB_NAME = "mori_blobs_v1";
const blobDB = (() => {
  let dbPromise = null;
  const open = () => {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error("IndexedDB non disponibile"));
      const req = indexedDB.open(BLOB_DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore("blobs");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  };
  const run = (mode, fn) => open().then((db) => new Promise((resolve, reject) => {
    const t = db.transaction("blobs", mode);
    const rq = fn(t.objectStore("blobs"));
    t.oncomplete = () => resolve(rq ? rq.result : undefined);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  }));
  return {
    put: (key, blob) => run("readwrite", (s) => s.put(blob, key)),
    get: (key) => run("readonly", (s) => s.get(key)),
    del: (key) => run("readwrite", (s) => s.delete(key))
  };
})();

// Un "ref" è un URL/percorso normale oppure "idb:chiave" (file salvato sul dispositivo)
const refUrlCache = new Map();
async function resolveRef(ref) {
  if (!ref) return "";
  if (typeof ref !== "string" || !ref.startsWith("idb:")) return ref;
  if (refUrlCache.has(ref)) return refUrlCache.get(ref);
  try {
    const blob = await blobDB.get(ref.slice(4));
    if (!blob) return "";
    const url = URL.createObjectURL(blob);
    refUrlCache.set(ref, url);
    return url;
  } catch {
    return "";
  }
}

async function dropRef(ref) {
  if (typeof ref !== "string" || !ref.startsWith("idb:")) return;
  const url = refUrlCache.get(ref);
  if (url) { URL.revokeObjectURL(url); refUrlCache.delete(ref); }
  try { await blobDB.del(ref.slice(4)); } catch {}
}

async function storeBlob(prefix, blob) {
  const key = uid(prefix);
  await blobDB.put(key, blob);
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch {}
  return `idb:${key}`;
}

// Ridimensiona le foto prima di salvarle (le GIF restano com'è per non perdere l'animazione)
function fileToImageBlob(file, maxSide = 1600, quality = 0.85) {
  return new Promise((resolve) => {
    if (!file.type || !file.type.startsWith("image/") || file.type === "image/gif" || file.type === "image/svg+xml") {
      return resolve(file);
    }
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const ratio = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      if (ratio === 1 && file.size < 900000) { URL.revokeObjectURL(url); return resolve(file); }
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.naturalWidth * ratio));
      c.height = Math.max(1, Math.round(img.naturalHeight * ratio));
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => resolve(b || file), "image/jpeg", quality);
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
    img.src = url;
  });
}

const flashTimers = new WeakMap();
function flash(el, msg, ms = 3000) {
  if (!el) return;
  el.textContent = msg;
  clearTimeout(flashTimers.get(el));
  flashTimers.set(el, setTimeout(() => { el.textContent = ""; }, ms));
}

// Bottone "+" che apre/chiude un pannello (nascosto di default)
function setupPlus(btnId, panelId, onOpen) {
  const btn = byId(btnId), panel = byId(panelId);
  const api = { open() {}, close() {}, toggle() {} };
  if (!btn || !panel) return api;
  const set = (open) => {
    panel.hidden = !open;
    btn.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", String(open));
    if (open && onOpen) onOpen();
  };
  btn.addEventListener("click", () => set(panel.hidden));
  api.open = () => set(true);
  api.close = () => set(false);
  api.toggle = () => set(panel.hidden);
  return api;
}

// ==========================================
// CODICE INIZIALE + EFFETTO BAKA (2s)
// ==========================================
const SECRET_CODE = "2004"; // Cambia qui il codice segreto

const lockScreen = document.getElementById("lockScreen");
const secretCodeInput = document.getElementById("secretCodeInput");
const unlockBtn = document.getElementById("unlockBtn");
const bakaFlash = document.getElementById("bakaFlash");

let bakaTimer = null;


function triggerBaka() {
  if (!bakaFlash) return;
  bakaFlash.classList.add("show");
  clearTimeout(bakaTimer);
  bakaTimer = setTimeout(() => {
    bakaFlash.classList.remove("show");
  }, 2000);
}

function tryUnlock() {
  if (!secretCodeInput) return;
  const val = secretCodeInput.value.trim();
  if (val === SECRET_CODE) {
    clearTimeout(bakaTimer);
    if (bakaFlash) bakaFlash.classList.remove("show");
    document.body.classList.remove("is-locked");
    if (lockScreen) lockScreen.classList.add("unlocked");
  } else {
    secretCodeInput.value = "";
    secretCodeInput.focus();
    triggerBaka();
  }
}

if (unlockBtn) {
  unlockBtn.addEventListener("click", tryUnlock);
}

if (secretCodeInput) {
  secretCodeInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") tryUnlock();
  });
  secretCodeInput.focus();
}

// ==========================================
// 2. OROLOGIO & NAVIGAZIONE SCHEDE
// ==========================================
const clockEl = document.getElementById("liveClock");
const channelEl = document.getElementById("activeChannelName");
const nowPlayingMiniEl = document.getElementById("nowPlayingMini");

function updateClock() {
  if (!clockEl) return;
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  clockEl.textContent = `${hh}:${mm}`;
}
updateClock();
setInterval(updateClock, 15000);

const tabButtons = document.querySelectorAll(".tab-btn");
const panels = document.querySelectorAll(".panel");

function syncArcadeLayout() {
  const arcadePanel = document.getElementById("tab-arcade");
  const tamaBox = document.getElementById("game-tama");
  const isTamaOpen = Boolean(
    arcadePanel &&
    arcadePanel.classList.contains("active") &&
    tamaBox &&
    tamaBox.classList.contains("active-game")
  );
  document.body.classList.toggle("arcade-expanded", isTamaOpen);
}

const navExtraGameBtn = document.getElementById("game-extra");
if (navExtraGameBtn) {
  navExtraGameBtn.addEventListener("click", () => {
    const arcadeTabBtn = document.querySelector('.tab-btn[data-tab="arcade"]');
    if (arcadeTabBtn) arcadeTabBtn.click();

    const extraSubBtn = document.querySelector('.arcade-switcher [data-game="extra"]');
    if (extraSubBtn) extraSubBtn.click();

    const extraFrame = document.getElementById("extraFrame");
    if (extraFrame) {
      extraFrame.loading = "eager";
      if (!extraFrame.getAttribute("src")) {
        extraFrame.src = "games/index.html";
      }
    }
  });
}

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.tab;
    tabButtons.forEach((b) => b.classList.remove("active"));
    panels.forEach((p) => p.classList.remove("active"));

    btn.classList.add("active");
    const targetPanel = document.getElementById(`tab-${target}`);
    if (targetPanel) targetPanel.classList.add("active");
    if (channelEl) channelEl.textContent = `${target.toUpperCase()}.EXE`;
    syncArcadeLayout();
  });
});

// ==========================================
// 3. LETTERA
// ==========================================
const toggleLetterBtn = document.getElementById("toggleLetterBtn");
const letterPaper = document.getElementById("letterPaper");

if (toggleLetterBtn && letterPaper) {
  toggleLetterBtn.addEventListener("click", () => {
    letterPaper.classList.toggle("open");
  });
}

// ==========================================
// 4. PLAYER MP3 STILE SPOTIFY
// ==========================================
const audio = document.getElementById("audioPlayer");
const playPauseBtn = document.getElementById("playPauseBtn");
const prevTrackBtn = document.getElementById("prevTrackBtn");
const nextTrackBtn = document.getElementById("nextTrackBtn");
const mp3Title = document.getElementById("mp3Title");
const mp3Artist = document.getElementById("mp3Artist");
const mp3Cover = document.getElementById("mp3Cover");
const mp3Seek = document.getElementById("mp3Seek");
const mp3Current = document.getElementById("mp3Current");
const mp3Duration = document.getElementById("mp3Duration");
const trackListEl = document.getElementById("trackList");

let currentTrackIdx = 0;

function getMimeTypeForCover(src) {
  const lower = (src || "").toLowerCase();
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function renderTrackList() {
  if (!trackListEl || !audio) return;
  trackListEl.innerHTML = "";
  TRACKS.forEach((track, idx) => {
    const li = document.createElement("li");
    li.className = `track-item ${idx === currentTrackIdx && !audio.paused ? "playing" : ""}`;
    const name = document.createElement("span");
    name.textContent = `${idx + 1}. ${track.title}`;
    const meta = document.createElement("span");
    meta.className = "track-meta";
    const artist = document.createElement("span");
    artist.textContent = track.artist;
    meta.appendChild(artist);
    if (track.custom) {
      const del = document.createElement("button");
      del.type = "button";
      del.className = "delete-note-btn";
      del.textContent = "✕";
      del.setAttribute("aria-label", "elimina brano");
      del.addEventListener("click", (e) => { e.stopPropagation(); deleteCustomTrack(idx); });
      meta.appendChild(del);
    }
    li.append(name, meta);
    li.addEventListener("click", () => {
      loadTrack(idx, true);
    });
    trackListEl.appendChild(li);
  });
}

function updateMediaSession(track) {
  if (!("mediaSession" in navigator) || !audio) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist,
      artwork: [
        { src: track.cover, sizes: "512x512", type: getMimeTypeForCover(track.cover) }
      ]
    });

    navigator.mediaSession.setActionHandler("play", () => audio.play().catch(() => {}));
    navigator.mediaSession.setActionHandler("pause", () => audio.pause());
    navigator.mediaSession.setActionHandler("previoustrack", () => loadTrack(currentTrackIdx - 1, true));
    navigator.mediaSession.setActionHandler("nexttrack", () => loadTrack(currentTrackIdx + 1, true));
  } catch {}
}

function loadTrack(idx, autoPlay = false) {
  if (!audio || TRACKS.length === 0) return;
  currentTrackIdx = (idx + TRACKS.length) % TRACKS.length;
  const track = TRACKS[currentTrackIdx];
  audio.src = track.src;

  if (mp3Title) mp3Title.textContent = track.title;
  if (mp3Artist) mp3Artist.textContent = track.artist;
  if (mp3Cover) {
    if (track.cover) {
      mp3Cover.style.display = "block";
      mp3Cover.src = track.cover;
    } else {
      mp3Cover.style.display = "none";
    }
  }

  if (nowPlayingMiniEl) nowPlayingMiniEl.textContent = `♪ ${track.title}`;

  updateMediaSession(track);
  renderTrackList();

  if (autoPlay) {
    audio.play().catch(() => {});
  }
}

if (playPauseBtn && audio) {
  playPauseBtn.addEventListener("click", () => {
    if (!audio.src) {
      loadTrack(0, true);
      return;
    }
    if (audio.paused) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  });
}

if (prevTrackBtn && audio) {
  prevTrackBtn.addEventListener("click", () => loadTrack(currentTrackIdx - 1, !audio.paused));
}

if (nextTrackBtn && audio) {
  nextTrackBtn.addEventListener("click", () => loadTrack(currentTrackIdx + 1, !audio.paused));
}

if (audio) {
  audio.addEventListener("play", () => {
    if (playPauseBtn) playPauseBtn.textContent = "❚❚ PAUSE";
    renderTrackList();
  });

  audio.addEventListener("pause", () => {
    if (playPauseBtn) playPauseBtn.textContent = "▶ PLAY";
    renderTrackList();
  });

  audio.addEventListener("ended", () => {
    loadTrack(currentTrackIdx + 1, true);
  });

  audio.addEventListener("timeupdate", () => {
    if (!audio.duration) return;
    if (mp3Seek) mp3Seek.value = (audio.currentTime / audio.duration) * 100;
    if (mp3Current) mp3Current.textContent = formatTime(audio.currentTime);
    if (mp3Duration) mp3Duration.textContent = formatTime(audio.duration);
  });
}

if (mp3Seek && audio) {
  mp3Seek.addEventListener("input", () => {
    if (!audio.duration) return;
    audio.currentTime = (mp3Seek.value / 100) * audio.duration;
  });
}

loadTrack(0, false);

// ==========================================
// 4b. BRANI AGGIUNTI DA TE (+ copertine) - salvati sul dispositivo
// ==========================================
const TRACKS_KEY = "mori_tracks_v2";
const COVER_OVER_KEY = "mori_cover_over_v1";

const trackPanel = setupPlus("trackPlusBtn", "trackAddPanel");
const newTrackFileInput = byId("newTrackFileInput");
const newTrackTitleInput = byId("newTrackTitleInput");
const newTrackArtistInput = byId("newTrackArtistInput");
const newTrackCoverFileInput = byId("newTrackCoverFileInput");
const newTrackCoverUrlInput = byId("newTrackCoverUrlInput");
const addTrackBtn = byId("addTrackBtn");
const trackMsg = byId("trackMsg");
const editTrackCoverFileInput = byId("editTrackCoverFileInput");
const editTrackCoverUrlInput = byId("editTrackCoverUrlInput");
const saveTrackCoverBtn = byId("saveTrackCoverBtn");

function showCoverOnPlayer(track) {
  if (!mp3Cover || !track) return;
  if (track.cover) {
    mp3Cover.style.display = "block";
    mp3Cover.src = track.cover;
  } else {
    mp3Cover.style.display = "none";
  }
}

async function loadCustomTracks() {
  await Promise.resolve(); // aspetta che tutto lo script sia caricato
  const metas = lsGet(TRACKS_KEY, []);
  const overrides = lsGet(COVER_OVER_KEY, {});
  for (const m of metas) {
    const src = await resolveRef(m.audio);
    if (!src) continue; // file non più disponibile sul dispositivo
    TRACKS.push({
      id: m.id,
      title: m.title,
      artist: m.artist,
      src,
      cover: await resolveRef(m.cover),
      custom: true,
      audioRef: m.audio,
      coverRef: m.cover || ""
    });
  }
  for (const t of TRACKS) {
    if (!t.custom && overrides[t.id]) {
      t.cover = await resolveRef(overrides[t.id]);
      t.coverRef = overrides[t.id];
    }
  }
  renderTrackList();
  refreshTrackSelects();
  showCoverOnPlayer(TRACKS[currentTrackIdx]);
  if (typeof renderMemoriesGrid === "function") renderMemoriesGrid();
}

function saveCustomTrackMetas() {
  const metas = TRACKS.filter((t) => t.custom).map((t) => ({
    id: t.id, title: t.title, artist: t.artist, audio: t.audioRef, cover: t.coverRef || ""
  }));
  return lsSet(TRACKS_KEY, metas);
}

if (addTrackBtn) {
  addTrackBtn.addEventListener("click", async () => {
    const file = newTrackFileInput.files[0];
    if (!file) return flash(trackMsg, "scegli prima un file audio ♪");
    addTrackBtn.disabled = true;
    const created = [];
    try {
      const audioRef = await storeBlob("au", file);
      created.push(audioRef);
      let coverRef = "";
      const coverFile = newTrackCoverFileInput.files[0];
      const coverUrl = newTrackCoverUrlInput.value.trim();
      if (coverFile) {
        coverRef = await storeBlob("cv", await fileToImageBlob(coverFile, 800));
        created.push(coverRef);
      } else if (coverUrl) {
        coverRef = coverUrl;
      }
      const track = {
        id: uid("trk"),
        title: newTrackTitleInput.value.trim() || file.name.replace(/\.[^.]+$/, ""),
        artist: newTrackArtistInput.value.trim() || "nuova song",
        src: await resolveRef(audioRef),
        cover: await resolveRef(coverRef),
        custom: true,
        audioRef,
        coverRef
      };
      TRACKS.push(track);
      if (!saveCustomTrackMetas()) throw new Error("spazio pieno");
      [newTrackFileInput, newTrackTitleInput, newTrackArtistInput, newTrackCoverFileInput, newTrackCoverUrlInput]
        .forEach((el) => { el.value = ""; });
      renderTrackList();
      refreshTrackSelects();
      flash(trackMsg, `"${track.title}" aggiunta alla playlist ♥`);
    } catch {
      const bad = TRACKS.findIndex((t) => t.custom && created.includes(t.audioRef));
      if (bad !== -1) TRACKS.splice(bad, 1);
      created.forEach(dropRef);
      flash(trackMsg, "salvataggio non riuscito (spazio pieno?)", 4500);
    }
    addTrackBtn.disabled = false;
  });
}

if (saveTrackCoverBtn) {
  saveTrackCoverBtn.addEventListener("click", async () => {
    const track = TRACKS[currentTrackIdx];
    if (!track) return;
    const file = editTrackCoverFileInput.files[0];
    const url = editTrackCoverUrlInput.value.trim();
    if (!file && !url) return flash(trackMsg, "scegli un'immagine o incolla un link");
    saveTrackCoverBtn.disabled = true;
    try {
      const newRef = file ? await storeBlob("cv", await fileToImageBlob(file, 800)) : url;
      const oldRef = track.coverRef;
      track.coverRef = newRef;
      track.cover = await resolveRef(newRef);
      if (track.custom) {
        saveCustomTrackMetas();
      } else {
        const over = lsGet(COVER_OVER_KEY, {});
        over[track.id] = newRef;
        lsSet(COVER_OVER_KEY, over);
      }
      if (oldRef && oldRef !== newRef) dropRef(oldRef);
      showCoverOnPlayer(track);
      updateMediaSession(track);
      editTrackCoverFileInput.value = "";
      editTrackCoverUrlInput.value = "";
      flash(trackMsg, "copertina aggiornata ✦");
    } catch {
      flash(trackMsg, "salvataggio non riuscito (spazio pieno?)", 4500);
    }
    saveTrackCoverBtn.disabled = false;
  });
}

function deleteCustomTrack(idx) {
  const track = TRACKS[idx];
  if (!track || !track.custom) return;
  if (!confirm(`eliminare "${track.title}" dalla playlist?`)) return;
  const wasCurrent = idx === currentTrackIdx;
  if (wasCurrent && audio) audio.pause();
  TRACKS.splice(idx, 1);
  saveCustomTrackMetas();
  dropRef(track.audioRef);
  dropRef(track.coverRef);
  if (wasCurrent) {
    loadTrack(0, false);
  } else {
    if (idx < currentTrackIdx) currentTrackIdx -= 1;
    renderTrackList();
  }
  refreshTrackSelects();
}

loadCustomTracks();

// ==========================================
// 5. MEMORIES & MODAL CON CAROSELLO + CANZONE (gallerie salvate sul dispositivo)
// ==========================================
const GAL_KEY = "mori_galleries_v2";
const memoriesGrid = document.getElementById("memoriesGrid");
const modal = document.getElementById("memoryModal");
const closeModalBtn = document.getElementById("closeModalBtn");
const modalTitle = document.getElementById("modalTitle");
const modalPhoto = document.getElementById("modalPhoto");
const photoCounter = document.getElementById("photoCounter");
const prevPhotoBtn = document.getElementById("prevPhotoBtn");
const nextPhotoBtn = document.getElementById("nextPhotoBtn");
const modalDate = document.getElementById("modalDate");
const modalDesc = document.getElementById("modalDesc");
const playMemorySongBtn = document.getElementById("playMemorySongBtn");

let activeMemory = null;
let activePhotoIdx = 0;
let photoToken = 0;

// Stato: gallerie predefinite (MEMORIES) + modifiche + gallerie nuove
function galState() {
  const s = lsGet(GAL_KEY, null);
  return {
    custom: Array.isArray(s && s.custom) ? s.custom : [],
    over: (s && s.over && typeof s.over === "object") ? s.over : {},
    del: Array.isArray(s && s.del) ? s.del : []
  };
}

function galList() {
  const st = galState();
  const defaults = MEMORIES
    .filter((m) => !st.del.includes(m.id))
    .map((m) => ({ ...m, ...(st.over[m.id] || {}), isDefault: true }));
  const custom = st.custom.map((c) => ({ ...c, isDefault: false }));
  return defaults.concat(custom).map((g) => ({ ...g, photos: Array.isArray(g.photos) ? [...g.photos] : [] }));
}

function saveGallery(g) {
  const st = galState();
  const data = {
    title: g.title,
    date: g.date,
    description: g.description,
    trackId: g.trackId || "",
    photos: [...g.photos]
  };
  if (g.isDefault) {
    st.over[g.id] = data;
  } else {
    const rec = { id: g.id, ...data };
    const i = st.custom.findIndex((c) => c.id === g.id);
    if (i >= 0) st.custom[i] = rec; else st.custom.push(rec);
  }
  return lsSet(GAL_KEY, st);
}

function refreshTrackSelects() {
  ["editGalleryTrackSelect", "newGalleryTrackSelect"].forEach((id) => {
    const sel = byId(id);
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = "";
    const none = document.createElement("option");
    none.value = "";
    none.textContent = "Nessun brano associato";
    sel.appendChild(none);
    TRACKS.forEach((t) => {
      const o = document.createElement("option");
      o.value = t.id;
      o.textContent = t.title;
      sel.appendChild(o);
    });
    sel.value = TRACKS.some((t) => t.id === prev) ? prev : "";
  });
}

function renderMemoriesGrid() {
  if (!memoriesGrid) return;
  const list = galList();
  memoriesGrid.innerHTML = "";
  if (list.length === 0) {
    const p = document.createElement("p");
    p.className = "helper-text";
    p.style.gridColumn = "1 / -1";
    p.textContent = "nessuna galleria: premi + per crearne una.";
    memoriesGrid.appendChild(p);
    return;
  }
  list.forEach((g) => {
    const card = document.createElement("div");
    card.className = "memory-card";
    const img = document.createElement("img");
    img.alt = g.title;
    img.addEventListener("error", () => { img.style.visibility = "hidden"; });
    resolveRef(g.photos[0] || g.thumb).then((u) => { if (u) img.src = u; else img.style.visibility = "hidden"; });
    const title = document.createElement("div");
    title.className = "memory-card-title";
    title.textContent = g.title;
    card.append(img, title);
    card.addEventListener("click", () => openMemory(g));
    memoriesGrid.appendChild(card);
  });
}

async function updateModalPhoto() {
  if (!activeMemory) return;
  const photos = activeMemory.photos;
  if (photos.length === 0) {
    if (modalPhoto) { modalPhoto.removeAttribute("src"); modalPhoto.alt = "nessuna foto"; }
    if (photoCounter) photoCounter.textContent = "0 / 0";
    return;
  }
  activePhotoIdx = (activePhotoIdx + photos.length) % photos.length;
  if (photoCounter) photoCounter.textContent = `${activePhotoIdx + 1} / ${photos.length}`;
  const token = ++photoToken;
  const url = await resolveRef(photos[activePhotoIdx]);
  if (token !== photoToken) return;
  if (modalPhoto) { modalPhoto.alt = "Foto galleria"; modalPhoto.src = url; }
}

function paintMemoryTexts() {
  if (!activeMemory) return;
  if (modalTitle) modalTitle.textContent = activeMemory.title.toUpperCase();
  if (modalDate) modalDate.textContent = activeMemory.date ? `Periodo: ${activeMemory.date}` : "";
  if (modalDesc) modalDesc.textContent = activeMemory.description || "";
  if (playMemorySongBtn) {
    const has = activeMemory.trackId && TRACKS.some((t) => t.id === activeMemory.trackId);
    playMemorySongBtn.style.display = has ? "" : "none";
  }
}

const editPanel = setupPlus("editGalleryToggleBtn", "editGalleryPanel");

function fillEditForm() {
  if (!activeMemory) return;
  byId("editGalleryTitleInput").value = activeMemory.title || "";
  byId("editGalleryDateInput").value = activeMemory.date || "";
  byId("editGalleryDescInput").value = activeMemory.description || "";
  refreshTrackSelects();
  byId("editGalleryTrackSelect").value = activeMemory.trackId || "";
  byId("addGalleryPhotosFileInput").value = "";
  byId("addGalleryPhotoUrlInput").value = "";
  flash(byId("editGalleryMsg"), "", 1);
}

function playAssociatedTrack(trackId) {
  if (!trackId || typeof loadTrack !== "function") return;
  const idx = TRACKS.findIndex((t) => t.id === trackId);
  if (idx !== -1) {
    loadTrack(idx, true);
  }
}

function closeMemoryModal() {
  if (!modal) return;
  modal.classList.add("hidden");
  editPanel.close();
}

function openMemory(mem) {
  activeMemory = { ...mem, photos: [...mem.photos] };
  activePhotoIdx = 0;
  paintMemoryTexts();
  fillEditForm();
  editPanel.close();
  updateModalPhoto();
  if (modal) modal.classList.remove("hidden");
  playAssociatedTrack(activeMemory.trackId);
}

if (prevPhotoBtn) {
  prevPhotoBtn.addEventListener("click", () => {
    activePhotoIdx -= 1;
    updateModalPhoto();
  });
}

if (nextPhotoBtn) {
  nextPhotoBtn.addEventListener("click", () => {
    activePhotoIdx += 1;
    updateModalPhoto();
  });
}

if (playMemorySongBtn) {
  playMemorySongBtn.addEventListener("click", () => {
    if (!activeMemory || !activeMemory.trackId) return;
    const idx = TRACKS.findIndex((t) => t.id === activeMemory.trackId);
    if (idx !== -1) {
      loadTrack(idx, true);
      if (modal) modal.classList.add("hidden");
    }
  });
}

if (closeModalBtn && modal) {
  closeModalBtn.addEventListener("click", closeMemoryModal);
}

if (modal) {
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeMemoryModal();
  });
}

// --- "+" NUOVA GALLERIA ---
const galleryPanel = setupPlus("galleryPlusBtn", "galleryAddPanel");
const galleryMsg = byId("galleryMsg");

async function storePhotoFiles(files) {
  const refs = [];
  for (const f of files) refs.push(await storeBlob("ph", await fileToImageBlob(f)));
  return refs;
}

const splitUrls = (s) => s.split(",").map((x) => x.trim()).filter(Boolean);

if (byId("createGalleryBtn")) {
  byId("createGalleryBtn").addEventListener("click", async () => {
    const btn = byId("createGalleryBtn");
    const files = [...byId("newGalleryPhotosFileInput").files];
    const urls = splitUrls(byId("newGalleryPhotoUrlInput").value);
    if (files.length === 0 && urls.length === 0) return flash(galleryMsg, "aggiungi almeno una foto ▣");
    btn.disabled = true;
    let stored = [];
    try {
      stored = await storePhotoFiles(files);
      const g = {
        id: uid("gal"),
        isDefault: false,
        title: byId("newGalleryTitleInput").value.trim() || "nuova galleria",
        date: byId("newGalleryDateInput").value.trim(),
        description: byId("newGalleryDescInput").value.trim(),
        trackId: byId("newGalleryTrackSelect").value,
        photos: urls.concat(stored)
      };
      if (!saveGallery(g)) throw new Error("spazio pieno");
      ["newGalleryTitleInput", "newGalleryDateInput", "newGalleryDescInput", "newGalleryPhotosFileInput", "newGalleryPhotoUrlInput"]
        .forEach((id) => { byId(id).value = ""; });
      byId("newGalleryTrackSelect").value = "";
      renderMemoriesGrid();
      galleryPanel.close();
    } catch {
      stored.forEach(dropRef);
      flash(galleryMsg, "salvataggio non riuscito (spazio pieno?)", 4500);
    }
    btn.disabled = false;
  });
}

if (byId("resetGalleriesBtn")) {
  byId("resetGalleriesBtn").addEventListener("click", () => {
    if (!confirm("ripristinare le gallerie di default? le gallerie nuove e le modifiche andranno perse.")) return;
    const st = galState();
    st.custom.forEach((c) => c.photos.forEach(dropRef));
    Object.values(st.over).forEach((o) => (o.photos || []).forEach(dropRef));
    try { localStorage.removeItem(GAL_KEY); } catch {}
    renderMemoriesGrid();
    galleryPanel.close();
  });
}

// --- MODIFICA GALLERIA (si apre con il bottone dentro la finestra) ---
const editMsg = byId("editGalleryMsg");

if (byId("saveGalleryEditsBtn")) {
  byId("saveGalleryEditsBtn").addEventListener("click", async () => {
    if (!activeMemory) return;
    const btn = byId("saveGalleryEditsBtn");
    btn.disabled = true;
    let stored = [];
    try {
      stored = await storePhotoFiles([...byId("addGalleryPhotosFileInput").files]);
      const urls = splitUrls(byId("addGalleryPhotoUrlInput").value);
      const next = {
        ...activeMemory,
        title: byId("editGalleryTitleInput").value.trim() || activeMemory.title,
        date: byId("editGalleryDateInput").value.trim(),
        description: byId("editGalleryDescInput").value.trim(),
        trackId: byId("editGalleryTrackSelect").value,
        photos: activeMemory.photos.concat(urls, stored)
      };
      if (!saveGallery(next)) throw new Error("spazio pieno");
      activeMemory = next;
      byId("addGalleryPhotosFileInput").value = "";
      byId("addGalleryPhotoUrlInput").value = "";
      paintMemoryTexts();
      updateModalPhoto();
      renderMemoriesGrid();
      flash(editMsg, "salvato ♥");
    } catch {
      stored.forEach(dropRef);
      flash(editMsg, "salvataggio non riuscito (spazio pieno?)", 4500);
    }
    btn.disabled = false;
  });
}

if (byId("removeCurrentPhotoBtn")) {
  byId("removeCurrentPhotoBtn").addEventListener("click", () => {
    if (!activeMemory || activeMemory.photos.length === 0) return;
    if (!confirm("rimuovere questa foto dalla galleria?")) return;
    const [ref] = activeMemory.photos.splice(activePhotoIdx, 1);
    saveGallery(activeMemory);
    dropRef(ref);
    if (activePhotoIdx >= activeMemory.photos.length) activePhotoIdx = 0;
    updateModalPhoto();
    renderMemoriesGrid();
  });
}

if (byId("deleteGalleryBtn")) {
  byId("deleteGalleryBtn").addEventListener("click", () => {
    if (!activeMemory) return;
    if (!confirm(`eliminare la galleria "${activeMemory.title}"?`)) return;
    const st = galState();
    if (activeMemory.isDefault) {
      if (!st.del.includes(activeMemory.id)) st.del.push(activeMemory.id);
      delete st.over[activeMemory.id];
    } else {
      st.custom = st.custom.filter((c) => c.id !== activeMemory.id);
    }
    lsSet(GAL_KEY, st);
    activeMemory.photos.forEach(dropRef);
    activeMemory = null;
    if (modal) modal.classList.add("hidden");
    renderMemoriesGrid();
  });
}

refreshTrackSelects();
renderMemoriesGrid();

// ==========================================
// 6. ARCADE GAMES (CUSTOM PAC-MAN + TAMAGOTCHI IFRAME)
// ==========================================
const subButtons = document.querySelectorAll(".arcade-switcher .retro-btn");
const gameBoxes = document.querySelectorAll(".game-box");

subButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    subButtons.forEach((b) => b.classList.remove("active-sub"));
    gameBoxes.forEach((g) => g.classList.remove("active-game"));

    btn.classList.add("active-sub");
    const targetBox = document.getElementById(`game-${btn.dataset.game}`);
    if (targetBox) {
      targetBox.classList.add("active-game");
    }
    syncArcadeLayout();
  });
});

// --- CUSTOM PAC-MAN (E, MANU, ELE, GAY) CON GABBIETTA E USCITA GRADUALE ---
const pacCanvas = document.getElementById("pacCanvas");
const pacCtx = pacCanvas ? pacCanvas.getContext("2d") : null;
const pacScoreEl = document.getElementById("pacScore");
const pacBestEl = document.getElementById("pacBest");
const startPacBtn = document.getElementById("startPacBtn");
const dpadButtons = document.querySelectorAll(".dpad-btn");

const TILE = 20;
const PAC_BEST_KEY = "mori_pacman_best_v1";

// 1 = muro, 0 = puntino, 2 = vuoto, 3 = gabbia, 4 = porta gabbia
const BASE_MAP = [
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,0,0,0,0,0,0,1,1,0,0,0,0,0,0,1],
  [1,0,1,1,0,1,0,0,0,0,1,0,1,1,0,1],
  [1,0,1,1,0,1,1,0,0,1,1,0,1,1,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,1,0,1,1,0,1,1,0,1,1,0,1,0,1],
  [1,0,0,0,0,0,0,4,4,0,0,0,0,0,0,1],
  [1,1,1,0,1,0,3,3,3,3,0,1,0,1,1,1],
  [1,1,1,0,1,0,3,3,3,3,0,1,0,1,1,1],
  [1,0,0,0,0,0,0,1,1,0,0,0,0,0,0,1],
  [1,0,1,1,0,1,0,0,0,0,1,0,1,1,0,1],
  [1,0,1,1,0,1,0,1,1,0,1,0,1,1,0,1],
  [1,0,0,0,0,0,0,1,1,0,0,0,0,0,0,1],
  [1,0,1,1,1,0,1,1,1,1,0,1,1,1,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];

let mapGrid = [];
let pac = { x: 1, y: 1, dir: { x: 1, y: 0 }, nextDir: { x: 1, y: 0 } };
let rivals = [];
let pacScore = 0;
let pacBest = Number(localStorage.getItem(PAC_BEST_KEY) || 0);
let pacTimer = null;
let pacGameOver = false;
let pacTick = 0;

if (pacBestEl) pacBestEl.textContent = pacBest;

function resetPacGame() {
  if (!pacCanvas || !pacCtx) return;
  mapGrid = BASE_MAP.map((row) => [...row]);
  pac = { x: 1, y: 1, dir: { x: 1, y: 0 }, nextDir: { x: 1, y: 0 } };

  rivals = [
    { name: "E", x: 7, y: 8, color: "#a98bec", dir: { x: 0, y: -1 }, released: true, releaseAt: 0, stepMod: 2 },
    { name: "MANU", x: 8, y: 8, color: "#5d5580", dir: { x: 0, y: -1 }, released: false, releaseAt: 16, stepMod: 2 },
    { name: "ELE", x: 6, y: 8, color: "#d9c8fb", dir: { x: 0, y: -1 }, released: false, releaseAt: 34, stepMod: 2 },
    { name: "GAY", x: 9, y: 8, color: "#8c8c8c", dir: { x: 0, y: -1 }, released: false, releaseAt: 52, stepMod: 2 }
  ];

  pacScore = 0;
  pacGameOver = false;
  pacTick = 0;
  if (pacScoreEl) pacScoreEl.textContent = "0";
  clearInterval(pacTimer);
  pacTimer = setInterval(stepPacGame, 170);
  drawPacGame();
}

function canMovePac(x, y) {
  if (y < 0 || y >= mapGrid.length || x < 0 || x >= mapGrid[0].length) return false;
  const cell = mapGrid[y][x];
  return cell !== 1 && cell !== 3 && cell !== 4;
}

function canMoveRival(x, y, canUseDoor) {
  if (y < 0 || y >= mapGrid.length || x < 0 || x >= mapGrid[0].length) return false;
  const cell = mapGrid[y][x];
  if (cell === 1) return false;
  if (cell === 4 && !canUseDoor) return false;
  return true;
}

function setPacDir(dirName) {
  const mapDirs = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 }
  };
  if (mapDirs[dirName]) {
    pac.nextDir = mapDirs[dirName];
  }
}

function stepPacGame() {
  if (pacGameOver) return;
  pacTick += 1;

  if (canMovePac(pac.x + pac.nextDir.x, pac.y + pac.nextDir.y)) {
    pac.dir = { ...pac.nextDir };
  }
  if (canMovePac(pac.x + pac.dir.x, pac.y + pac.dir.y)) {
    pac.x += pac.dir.x;
    pac.y += pac.dir.y;
  }

  if (mapGrid[pac.y][pac.x] === 0) {
    mapGrid[pac.y][pac.x] = 2;
    pacScore += 10;
    if (pacScoreEl) pacScoreEl.textContent = pacScore;
    if (pacScore > pacBest) {
      pacBest = pacScore;
      if (pacBestEl) pacBestEl.textContent = pacBest;
      localStorage.setItem(PAC_BEST_KEY, String(pacBest));
    }
  }

  const dirs = [
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 }
  ];

  rivals.forEach((r) => {
    if (!r.released && pacTick >= r.releaseAt) {
      r.released = true;
    }

    if (r.x === pac.x && r.y === pac.y) {
      pacGameOver = true;
      clearInterval(pacTimer);
      return;
    }

    if (!r.released) return;
    if (pacTick % r.stepMod !== 0) return;

    const insideCage = mapGrid[r.y][r.x] === 3;
    const valid = dirs.filter((d) => canMoveRival(r.x + d.x, r.y + d.y, insideCage));

    if (valid.length > 0) {
      if (insideCage) {
        const targetX = r.x < 7 ? 7 : r.x > 8 ? 8 : r.x;
        const targetY = 6;
        valid.sort((a, b) => {
          const da = Math.hypot(r.x + a.x - targetX, r.y + a.y - targetY);
          const db = Math.hypot(r.x + b.x - targetX, r.y + b.y - targetY);
          return da - db;
        });
        r.dir = valid[0];
      } else {
        const nonReverse = valid.filter((d) => !(d.x === -r.dir.x && d.y === -r.dir.y));
        const pool = nonReverse.length > 0 ? nonReverse : valid;
        if (Math.random() < 0.55) {
          r.dir = pool[Math.floor(Math.random() * pool.length)];
        } else {
          pool.sort((a, b) => {
            const da = Math.hypot(r.x + a.x - pac.x, r.y + a.y - pac.y);
            const db = Math.hypot(r.x + b.x - pac.x, r.y + b.y - pac.y);
            return da - db + (Math.random() - 0.5) * 3.5;
          });
          r.dir = pool[0];
        }
      }

      r.x += r.dir.x;
      r.y += r.dir.y;
    }

    if (r.x === pac.x && r.y === pac.y) {
      pacGameOver = true;
      clearInterval(pacTimer);
    }
  });

  drawPacGame();
}

function drawPacGame() {
  if (!pacCanvas || !pacCtx) return;
  pacCtx.clearRect(0, 0, pacCanvas.width, pacCanvas.height);

  for (let r = 0; r < mapGrid.length; r++) {
    for (let c = 0; c < mapGrid[r].length; c++) {
      const cell = mapGrid[r][c];
      if (cell === 1) {
        pacCtx.fillStyle = "#1a9585";
        pacCtx.fillRect(c * TILE + 1, r * TILE + 1, TILE - 2, TILE - 2);
      } else if (cell === 3) {
        pacCtx.fillStyle = "#137a6b";
        pacCtx.fillRect(c * TILE, r * TILE, TILE, TILE);
      } else if (cell === 4) {
        pacCtx.fillStyle = "#a98bec";
        pacCtx.fillRect(c * TILE + 2, r * TILE + TILE / 2 - 2, TILE - 4, 4);
      } else if (cell === 0) {
        pacCtx.fillStyle = "#d9c8fb";
        pacCtx.beginPath();
        pacCtx.arc(c * TILE + TILE / 2, r * TILE + TILE / 2, 2.5, 0, Math.PI * 2);
        pacCtx.fill();
      }
    }
  }

  // Pac-Man
  pacCtx.fillStyle = "#ffd84d";
  pacCtx.beginPath();
  pacCtx.arc(
    pac.x * TILE + TILE / 2,
    pac.y * TILE + TILE / 2,
    TILE * 0.42,
    0.2 * Math.PI,
    1.8 * Math.PI
  );
  pacCtx.lineTo(pac.x * TILE + TILE / 2, pac.y * TILE + TILE / 2);
  pacCtx.fill();

  // Nemici con nome: E, MANU, ELE, GAY
  rivals.forEach((r) => {
    const cx = r.x * TILE + TILE / 2;
    const cy = r.y * TILE + TILE / 2;
    pacCtx.fillStyle = r.color;
    pacCtx.beginPath();
    pacCtx.arc(cx, cy, TILE * 0.4, Math.PI, 0);
    pacCtx.lineTo(cx + TILE * 0.4, cy + TILE * 0.38);
    pacCtx.lineTo(cx - TILE * 0.4, cy + TILE * 0.38);
    pacCtx.closePath();
    pacCtx.fill();

    pacCtx.font = "bold 8px 'Space Mono', monospace";
    pacCtx.textAlign = "center";
    pacCtx.fillStyle = "#ffffff";
    pacCtx.fillText(r.name, cx, r.y * TILE - 1);
  });

  if (pacGameOver) {
    pacCtx.fillStyle = "rgba(0, 0, 0, 0.72)";
    pacCtx.fillRect(0, 0, pacCanvas.width, pacCanvas.height);
    pacCtx.fillStyle = "#a98bec";
    pacCtx.font = "20px 'Space Mono', monospace";
    pacCtx.textAlign = "center";
    pacCtx.fillText("GAME OVER", pacCanvas.width / 2, pacCanvas.height / 2 - 8);
    pacCtx.fillStyle = "#ffffff";
    pacCtx.font = "12px 'Space Mono', monospace";
    pacCtx.fillText("Premi PLAY / RESET", pacCanvas.width / 2, pacCanvas.height / 2 + 16);
  }
}

dpadButtons.forEach((btn) => {
  btn.addEventListener("click", () => setPacDir(btn.dataset.dir));
});

window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowUp") setPacDir("up");
  if (e.key === "ArrowDown") setPacDir("down");
  if (e.key === "ArrowLeft") setPacDir("left");
  if (e.key === "ArrowRight") setPacDir("right");
});

if (startPacBtn) {
  startPacBtn.addEventListener("click", resetPacGame);
}
resetPacGame();

// ==========================================
// 7. DIARIO PRIVATO (SEMPRE VISIBILE + ELIMINA)
// ==========================================
const DIARY_KEY = "nfc_private_diary_v1";
const DIARY_DRAFT_KEY = "nfc_private_diary_draft_v1";
const DIARY_BLUR_KEY = "nfc_private_diary_blur_v1";
const diaryInput = document.getElementById("diaryInput");
const diaryTitle = document.getElementById("diaryTitle");
const diaryMood = document.getElementById("diaryMood");
const saveDiaryBtn = document.getElementById("saveDiaryBtn");
const exportDiaryBtn = document.getElementById("exportDiaryBtn");
const diaryEntriesEl = document.getElementById("diaryEntries");
const dyStats = document.getElementById("dyStats");
const dyToday = document.getElementById("dyToday");
const dyCount = document.getElementById("dyCount");
const dyDraft = document.getElementById("dyDraft");
const dyCancelBtn = document.getElementById("dyCancelBtn");
const dyPromptBtn = document.getElementById("dyPromptBtn");
const dySearch = document.getElementById("dySearch");
const dyMoodFilter = document.getElementById("dyMoodFilter");
const dyFavFilter = document.getElementById("dyFavFilter");
const dyBlurBtn = document.getElementById("dyBlurBtn");

const DY_PROMPTS = [
  "una cosa che oggi mi ha fatto sorridere...",
  "se potessi dire una cosa senza conseguenze, direi...",
  "oggi sono grata per...",
  "una cosa che sto rimandando e perche'...",
  "la canzone che mi descrive oggi e'...",
  "una persona a cui penso e cosa vorrei dirle...",
  "cosa mi farebbe stare meglio adesso?",
  "una piccola vittoria di oggi...",
  "una paura che ho e cosa direbbe la me di tra un anno...",
  "il momento migliore della giornata e' stato...",
  "una cosa che voglio fare prima della fine del mese...",
  "oggi mi sono sentita... perche'..."
];

let dyEditingId = null;
let dyFavOnly = false;
let dyBlur = localStorage.getItem(DIARY_BLUR_KEY) === "1";
let dyDraftTimer = null;

function dyNormalize(e) {
  const ts = e.ts || parseInt(String(e.id).split("-")[0], 10) || Date.now();
  return { ...e, ts, title: e.title || "", fav: Boolean(e.fav), edited: Boolean(e.edited) };
}
function getDiaryEntries() {
  try {
    const list = JSON.parse(localStorage.getItem(DIARY_KEY) || "[]");
    return Array.isArray(list) ? list.map(dyNormalize) : [];
  } catch {
    return [];
  }
}

function saveDiaryEntries(entries) {
  try { localStorage.setItem(DIARY_KEY, JSON.stringify(entries)); }
  catch (err) { alert("Memoria piena: non riesco a salvare. Togli qualche foto o elimina una nota vecchia."); throw err; }
  if (window.dySyncPush) window.dySyncPush(entries);
}

function deleteDiaryEntry(id) {
  if (!confirm("Eliminare questa nota? Non si puo' annullare.")) return;
  saveDiaryEntries(getDiaryEntries().filter((item) => item.id !== id));
  if (dyEditingId === id) dyResetForm();
  renderDiaryEntries();
}
function applyMoodPublishedStyle() {
  if (!diaryMood) return;
  diaryMood.classList.add("diary-published-text");
  diaryMood.style.setProperty("color", "#ff4fa3", "important");
  diaryMood.style.setProperty("font-weight", "bold", "important");
}

const dyWords = (s) => (s.trim() ? s.trim().split(/\s+/).length : 0);
const dyDayKey = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
function dyMoodClass(m) {
  const s = String(m).toLowerCase();
  if (s.includes("chill")) return "dy-m-chill";
  if (s.includes("happy")) return "dy-m-happy";
  if (s.includes("overthinker")) return "dy-m-over";
  if (s.includes("power")) return "dy-m-power";
  if (s.includes("tired")) return "dy-m-tired";
  return "";
}
function dyDayLabel(ts) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d = new Date(ts); d.setHours(0, 0, 0, 0);
  const diff = Math.round((today - d) / 86400000);
  if (diff === 0) return "oggi";
  if (diff === 1) return "ieri";
  return new Date(ts).toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function dyRenderStats(entries) {
  if (!dyStats) return;
  const days = new Set(entries.map((e) => dyDayKey(e.ts)));
  let streak = 0;
  const cur = new Date();
  if (!days.has(dyDayKey(cur.getTime()))) cur.setDate(cur.getDate() - 1);
  while (days.has(dyDayKey(cur.getTime()))) { streak++; cur.setDate(cur.getDate() - 1); }
  const counts = {};
  entries.forEach((e) => { counts[e.mood] = (counts[e.mood] || 0) + 1; });
  const top = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
  const words = entries.reduce((a, e) => a + dyWords(e.text), 0);
  dyStats.innerHTML = "";
  [
    [String(entries.length), "note"],
    [`${streak}🔥`, "giorni di fila"],
    [String(words), "parole"],
    [top ? top : "-", "mood top"]
  ].forEach(([v, l]) => {
    const box = document.createElement("div");
    box.className = "dy-stat";
    const b = document.createElement("b"); b.textContent = v;
    if (l === "mood top" && top) b.className = `dy-mood ${dyMoodClass(top)}`;
    const s = document.createElement("span"); s.textContent = l;
    box.append(b, s);
    dyStats.appendChild(box);
  });
}

function renderDiaryEntries() {
  if (!diaryEntriesEl) return;
  const all = getDiaryEntries();
  dyRenderStats(all);
  diaryEntriesEl.innerHTML = "";

  if (all.length === 0) {
    diaryEntriesEl.innerHTML = `<p class="helper-text">scriviiiii amooooo</p>`;
    return;
  }

  const q = (dySearch ? dySearch.value : "").trim().toLowerCase();
  const mf = dyMoodFilter ? dyMoodFilter.value : "";
  const entries = all.filter((e) =>
    (!dyFavOnly || e.fav) &&
    (!mf || e.mood === mf) &&
    (!q || `${e.title} ${e.text} ${e.mood}`.toLowerCase().includes(q))
  );
  if (entries.length === 0) {
    diaryEntriesEl.innerHTML = `<p class="helper-text">nessuna nota trovata ( ・_・)</p>`;
    return;
  }

  let lastDay = "";
  entries.forEach((entry) => {
    const dk = dyDayKey(entry.ts);
    if (dk !== lastDay) {
      lastDay = dk;
      const h = document.createElement("div");
      h.className = "dy-day";
      h.textContent = dyDayLabel(entry.ts);
      diaryEntriesEl.appendChild(h);
    }

    const card = document.createElement("article");
    card.className = "diary-note dy-note" + (entry.fav ? " is-fav" : "") + (dyBlur ? " dy-blurred" : "");

    const head = document.createElement("div");
    head.className = "diary-note-head";
    const meta = document.createElement("div");
    meta.className = "dy-meta";
    const time = document.createElement("span");
    time.className = "dy-time";
    time.textContent = new Date(entry.ts).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }) + (entry.edited ? " · modificata" : "");
    const mood = document.createElement("span");
    mood.className = `dy-mood ${dyMoodClass(entry.mood)}`;
    mood.textContent = entry.mood;
    meta.append(time, mood);

    const favBtn = document.createElement("button");
    favBtn.type = "button";
    favBtn.className = "dy-icon-btn" + (entry.fav ? " on" : "");
    favBtn.setAttribute("aria-label", "preferita");
    favBtn.textContent = entry.fav ? "★" : "☆";
    favBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const list = getDiaryEntries();
      const it = list.find((x) => x.id === entry.id);
      if (it) { it.fav = !it.fav; saveDiaryEntries(list); renderDiaryEntries(); }
    });
    head.append(meta, favBtn);
    card.appendChild(head);

    if (entry.title) {
      const t = document.createElement("div");
      t.className = "dy-title";
      t.textContent = entry.title;
      card.appendChild(t);
    }
    const body = document.createElement("div");
    body.className = "dy-body";
    body.textContent = entry.text;
    card.appendChild(body);
    if (window.dyFotoRender) dyFotoRender(card, entry.photos);

    const foot = document.createElement("div");
    foot.className = "dy-foot";
    const wc = document.createElement("span");
    wc.textContent = `${dyWords(entry.text)} parole`;
    const acts = document.createElement("span");
    acts.className = "dy-acts";
    const editBtn = document.createElement("button");
    editBtn.type = "button"; editBtn.className = "dy-link"; editBtn.textContent = "MODIFICA";
    editBtn.addEventListener("click", (ev) => { ev.stopPropagation(); dyStartEdit(entry); });
    const delBtn = document.createElement("button");
    delBtn.type = "button"; delBtn.className = "delete-note-btn"; delBtn.textContent = "ELIMINA";
    delBtn.addEventListener("click", (ev) => { ev.stopPropagation(); deleteDiaryEntry(entry.id); });
    acts.append(editBtn, delBtn);
    foot.append(wc, acts);
    card.appendChild(foot);

    card.addEventListener("click", () => { if (dyBlur) card.classList.toggle("dy-revealed"); });
    diaryEntriesEl.appendChild(card);
  });
}

function dyUpdateCount() {
  if (dyCount && diaryInput) dyCount.textContent = `${dyWords(diaryInput.value)} parole`;
}
function dyResetForm() {
  dyEditingId = null;
  if (window.dyFotoReset) dyFotoReset();
  if (diaryInput) diaryInput.value = "";
  if (diaryTitle) diaryTitle.value = "";
  if (saveDiaryBtn) saveDiaryBtn.textContent = "salva nota";
  if (dyCancelBtn) dyCancelBtn.hidden = true;
  localStorage.removeItem(DIARY_DRAFT_KEY);
  if (dyDraft) dyDraft.textContent = "";
  dyUpdateCount();
}
function dyStartEdit(entry) {
  dyEditingId = entry.id;
  diaryInput.value = entry.text;
  diaryTitle.value = entry.title || "";
  diaryMood.value = entry.mood;
  if (window.dyFotoLoad) dyFotoLoad(entry.photos);
  saveDiaryBtn.textContent = "aggiorna nota";
  dyCancelBtn.hidden = false;
  dyUpdateCount();
  diaryInput.scrollIntoView({ behavior: "smooth", block: "center" });
  diaryInput.focus();
}
function dySaveDraft() {
  if (dyEditingId) return;
  clearTimeout(dyDraftTimer);
  dyDraftTimer = setTimeout(() => {
    const text = diaryInput.value, title = diaryTitle.value;
    if (text.trim() || title.trim()) {
      localStorage.setItem(DIARY_DRAFT_KEY, JSON.stringify({ text, title, mood: diaryMood.value }));
      dyDraft.textContent = "bozza salvata ✓";
    } else {
      localStorage.removeItem(DIARY_DRAFT_KEY);
      dyDraft.textContent = "";
    }
  }, 500);
}

if (saveDiaryBtn && diaryInput && diaryMood) {
  if (dyToday) dyToday.textContent = new Date().toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });

  if (dyMoodFilter) {
    dyMoodFilter.innerHTML = `<option value="">tutti i mood</option>` +
      Array.from(diaryMood.options).map((o) => `<option value="${o.value.replace(/"/g, "&quot;")}">${o.textContent}</option>`).join("");
    dyMoodFilter.addEventListener("change", renderDiaryEntries);
  }
  if (dySearch) dySearch.addEventListener("input", renderDiaryEntries);
  if (dyFavFilter) dyFavFilter.addEventListener("click", () => {
    dyFavOnly = !dyFavOnly;
    dyFavFilter.setAttribute("aria-pressed", String(dyFavOnly));
    dyFavFilter.classList.toggle("on", dyFavOnly);
    renderDiaryEntries();
  });
  if (dyBlurBtn) {
    dyBlurBtn.setAttribute("aria-pressed", String(dyBlur));
    dyBlurBtn.classList.toggle("on", dyBlur);
    dyBlurBtn.addEventListener("click", () => {
      dyBlur = !dyBlur;
      localStorage.setItem(DIARY_BLUR_KEY, dyBlur ? "1" : "0");
      dyBlurBtn.setAttribute("aria-pressed", String(dyBlur));
      dyBlurBtn.classList.toggle("on", dyBlur);
      renderDiaryEntries();
    });
  }
  if (dyPromptBtn) dyPromptBtn.addEventListener("click", () => {
    const p = DY_PROMPTS[Math.floor(Math.random() * DY_PROMPTS.length)];
    diaryInput.value = diaryInput.value.trim() ? `${diaryInput.value.trim()}\n\n${p} ` : `${p} `;
    dyUpdateCount(); dySaveDraft(); diaryInput.focus();
  });
  if (dyCancelBtn) dyCancelBtn.addEventListener("click", dyResetForm);

  diaryInput.addEventListener("input", () => { dyUpdateCount(); dySaveDraft(); });
  diaryTitle.addEventListener("input", dySaveDraft);
  diaryMood.addEventListener("change", dySaveDraft);

  // ripristina bozza
  try {
    const d = JSON.parse(localStorage.getItem(DIARY_DRAFT_KEY) || "null");
    if (d && (d.text || d.title)) {
      diaryInput.value = d.text || ""; diaryTitle.value = d.title || "";
      if (d.mood) diaryMood.value = d.mood;
      dyDraft.textContent = "bozza ripristinata";
    }
  } catch {}
  dyUpdateCount();

  saveDiaryBtn.addEventListener("click", () => {
    const text = diaryInput.value.trim();
    const fotos = window.dyFotoGet ? dyFotoGet() : [];
    if (!text && !fotos.length) return;
    const title = diaryTitle.value.trim();

    const entries = getDiaryEntries();

    if (dyEditingId) {
      const it = entries.find((x) => x.id === dyEditingId);
      if (it) { it.text = text; it.title = title; it.mood = diaryMood.value; it.edited = true; it.photos = fotos; }
    } else {
      const ts = Date.now();
      entries.unshift({
        id: `${ts}-${Math.random().toString(36).slice(2, 7)}`,
        ts,
        date: new Date(ts).toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" }),
        mood: diaryMood.value,
        title,
        text,
        fav: false,
        published: true,
        photos: fotos
      });
    }

    saveDiaryEntries(entries);
    dyResetForm();
    renderDiaryEntries();
    applyMoodPublishedStyle();
  });
}

if (exportDiaryBtn) {
  exportDiaryBtn.addEventListener("click", () => {
    const entries = getDiaryEntries();
    const content = entries
      .map((e) => `[${new Date(e.ts).toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" })}] (${e.mood})${e.fav ? " ★" : ""}\n${e.title ? e.title + "\n" : ""}${e.text}\n-------------------`)
      .join("\n");
    const blob = new Blob([content || "Nessuna nota salvata."], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "diario-privato.txt";
    a.click();
    URL.revokeObjectURL(url);
  });
}

renderDiaryEntries();





// ===== EXTRAS: interazioni in più (non toccano la logica esistente) =====
(() => {
  const $ = (id) => document.getElementById(id);
  let ac = null;
  function pop(freq) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = "square"; o.frequency.value = freq;
      g.gain.setValueAtTime(0.06, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.06);
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.06);
    } catch {}
  }
  const buzz = (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };

  // 1. cuoricini dove tocchi
  const glyphs = ["♥", "✦", "★", "♡"], cols = ["#a98bec", "#d9c8fb", "#22b3a0"];
  document.addEventListener("pointerdown", (e) => {
    if (e.target.closest("input, textarea, select, .bubble-grid, canvas")) return;
    for (let i = 0; i < 3; i++) {
      const s = document.createElement("span");
      s.className = "fx-heart";
      s.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
      s.style.left = e.clientX - 8 + "px"; s.style.top = e.clientY - 8 + "px";
      s.style.color = cols[Math.floor(Math.random() * cols.length)];
      s.style.fontSize = 12 + Math.random() * 10 + "px";
      s.style.setProperty("--dx", (Math.random() - 0.5) * 60 + "px");
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 950);
    }
  }, { passive: true });

  // 2. countdown a compleanno
 const letterBody = document.querySelector("#tab-letter .panel-body");
if (letterBody) {
  const box = document.createElement("div");
  box.className = "countdown";

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const targetYear = (now.getMonth() > 3 || (now.getMonth() === 3 && now.getDate() > 20))
    ? now.getFullYear() + 1
    : now.getFullYear();
  const targetDate = new Date(targetYear, 3, 20);

  const days = Math.round((targetDate - today) / 864e5);

  box.innerHTML = days === 0
    ? "★ <strong>お誕生日おめでとう！！！</strong> ★"
    : `compleanno tra <strong>${days}</strong> ${days === 1 ? "giorno" : "giorni"} ♥`;

  letterBody.prepend(box);
}
  // 3. barra LCD = play/pausa dal mini player
  const mini = $("nowPlayingMini"), audio = $("audioPlayer");
  if (mini && audio) mini.addEventListener("click", () => (audio.paused ? audio.play().catch(() => {}) : audio.pause()));

  // 4. memories: swipe sulla foto + tastiera
  const photo = $("modalPhoto"), modal = $("memoryModal");
  if (photo) {
    let sx = 0;
    photo.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true });
    photo.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 40) $(dx < 0 ? "nextPhotoBtn" : "prevPhotoBtn").click();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (!modal || modal.classList.contains("hidden")) return;
    if (e.key === "ArrowRight") $("nextPhotoBtn").click();
    if (e.key === "ArrowLeft") $("prevPhotoBtn").click();
    if (e.key === "Escape") $("closeModalBtn").click();
  });

  // 5. Pac-Man: swipe sul canvas (iPhone/iPad)
  const pc = $("pacCanvas");
  if (pc && typeof setPacDir === "function") {
    let tx = 0, ty = 0;
    pc.addEventListener("touchstart", (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
    pc.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
      setPacDir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
    });
  }
  const hint = document.querySelector("#game-pacman .helper-text");
  if (hint) hint.textContent = "Frecce, pulsanti o swipe sul gioco. Nemici: E, MANU, ELE, GAY.";

  // 6. bubble wrap infinito
  const grid = $("bubbleGrid"), cnt = $("bubbleCount"), tot = $("bubbleTotal"), KEY = "mori_bubbles_total_v1";
  if (grid) {
    let total = Number(localStorage.getItem(KEY) || 0), left = 0;
    const N = () => (window.innerWidth >= 700 ? 64 : 48);
    const fill = () => {
      grid.innerHTML = ""; left = N();
      for (let i = 0; i < left; i++) {
        const b = document.createElement("div"); b.className = "bubble"; grid.appendChild(b);
      }
      cnt.textContent = "0";
    };
    const popEl = (el) => {
      if (!el || !el.classList.contains("bubble") || el.classList.contains("popped")) return;
      el.classList.add("popped"); buzz(15); pop(300 + Math.random() * 500);
      total++; left--; cnt.textContent = String(N() - left); tot.textContent = total;
      try { localStorage.setItem(KEY, String(total)); } catch {}
      if (left === 0) setTimeout(fill, 600);
    };
    let down = false;
    grid.addEventListener("pointerdown", (e) => { down = true; popEl(e.target); });
    grid.addEventListener("pointermove", (e) => { if (down) popEl(document.elementFromPoint(e.clientX, e.clientY)); });
    ["pointerup", "pointercancel", "pointerleave"].forEach((t) => grid.addEventListener(t, () => (down = false)));
    $("resetBubblesBtn").addEventListener("click", fill);
    tot.textContent = total; fill();
  }
})();
// ===== EXTRAS 2: personalizza qui i testi! =====
const OPEN_WHEN = [];
const FORTUNES = [
"oggi qualcuno ti penserà senza motivo, poi si ricorderà di quanto ti ama e sorriderà come una baby. 💗",
"amore, anche nei giorni più normali riesci a essere la mia parte preferita.",
"ti aspetta una giornata bella, ma non quanto quando finalmente ci vediamo.",
"ogni tanto il mio cervello tira fuori un ricordo di te. oggi potrebbe succedere anche al tuo. ♡",
"piccolino, se oggi ti sembra di non combinare niente ricordati che hai già reso felice una persona semplicemente esistendo.",
"la fortuna oggi è dalla tua parte. io invece sono sempre dalla tua, anche quando hai torto.",
"oggi riceverai un abbraccio, magari non subito, ma sappi che te ne devo già tantissimi.",
"amore, non serve fare qualcosa di speciale per farmi innamorare ancora di te. mi basta che tu sia tu.",
"sei il mio buongiorno preferito, anche quando arriva alle quattro del pomeriggio.",
"oggi qualcuno avrà voglia di sentirti parlare per ore, anche se stai raccontando una cosa completamente senza senso.",
"piccolina, il mondo può aspettare. io intanto ti mando un bacio.",
"la tua fortuna è avere qualcuno che ti ama anche quando sei insopportabile. e sì, sono io.",
"oggi ti meriti tutte le cose belle che spesso dimentichi di desiderare.",
"se potessi conservare un momento della giornata, sceglierei sempre uno di quelli passati con te.",
"amore, sei una delle coincidenze più belle che mi siano capitate. 💞",
"anche se oggi non ci vediamo, sappi che da qualche parte c'è una persona che vorrebbe averti vicino.",
"il tuo sorriso ha un effetto collaterale: mi fa dimenticare cosa stavo dicendo.",
"oggi non devi essere perfetto, devi solo essere il mio solito adorabile disastro.",
"piccolino, ti amo anche quando dici una cosa e due secondi dopo ne dici un'altra completamente diversa.",
"la giornata sarà migliore quando potrò raccontarti tutto e chiederti com'è andata la tua.",
"se ti senti un po' perso, vieni da me. non so sempre cosa dire, ma so sempre quanto ti voglio bene.",
"oggi ti aspetta una piccola felicità. magari una chiamata, un messaggio o semplicemente sapere che ci sono.",
"non so cosa abbia fatto per meritarmi una persona come te, ma non ho intenzione di lamentarmi.",
"sei bellissimo anche quando non te ne accorgi. soprattutto quando non te ne accorgi.",
"ti auguro una giornata leggera, amore. e se non lo sarà, almeno avrai me a romperti le scatole.",
"ogni ricordo con te è una piccola cosa che vorrei rivivere almeno altre cento volte.",
"buona fortuna amore, anche se la fortuna più grande è averti incontrato.",
"oggi ricordati di quanto vali. e se te ne dimentichi, te lo ricordo io.",
"non importa quanto sia lunga la giornata: c'è sempre un momento in cui non vedo l'ora di sentirti.",
"ti amo ++++++++. e questa, per oggi, è la previsione più importante. <3 "
];
const EGG_MESSAGES = {
  led: "hai trovato il segreto n.1 ✦ nessuno sa che l'hai trovato. tranne me. ti voglio bene.",
  title: "segreto n.2 ★ sei la mia persona preferita, e questo sito è la prova. ( ˘ ³˘)♥"
};

(() => {
  const $ = (id) => document.getElementById(id);
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  // --- OPEN WHEN ---
  const list = $("owList");
  if (list) {
    const opened = get("mori_openwhen_v1", {});
    OPEN_WHEN.forEach((it) => {
      const locked = it.unlock && new Date() < new Date(it.unlock + "T00:00:00");
      const div = document.createElement("div");
      div.className = "ow-item" + (locked ? " locked" : "") + (opened[it.id] && !locked ? " open" : "");
      const head = document.createElement("button");
      head.type = "button"; head.className = "ow-head";
      const t = document.createElement("span"); t.textContent = it.label;
      const st = document.createElement("span");
      const upd = () => (st.textContent = locked ? "🔒 " + new Date(it.unlock).toLocaleDateString("it-IT") : div.classList.contains("open") ? "✉ aperta" : "✉ apri");
      head.append(t, st);
      const body = document.createElement("div"); body.className = "ow-body"; body.textContent = it.text;
      head.addEventListener("click", () => {
        if (locked) { head.classList.add("shake"); setTimeout(() => head.classList.remove("shake"), 500); if (navigator.vibrate) navigator.vibrate(30); return; }
        div.classList.toggle("open"); opened[it.id] = true; set("mori_openwhen_v1", opened); upd();
      });
      div.append(head, body); list.appendChild(div); upd();
    });
  }

  // --- BISCOTTO (una frase diversa ogni giorno, uguale per tutto il giorno) ---
  const cookie = $("cookieBtn"), slip = $("cookieSlip");
  if (cookie && slip && FORTUNES.length) {
    const now = new Date();
    const pad2 = (n) => String(n).padStart(2, "0");
    const dayKey = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
    const dayNum = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
    // ordine "mescolato" ma fisso: due giorni di fila non hanno mai la stessa frase,
    // e nessuna frase torna prima di aver finito tutte le altre
    const seeded = ((a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(2027);
    const order = FORTUNES.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const k = Math.floor(seeded() * (i + 1)); [order[i], order[k]] = [order[k], order[i]]; }
    const todayText = FORTUNES[order[((dayNum % order.length) + order.length) % order.length]];
    const paint = () => {
      slip.textContent = todayText;
      const s = document.createElement("small");
      s.textContent = `biscotto del ${pad2(now.getDate())}/${pad2(now.getMonth() + 1)} ♥ torna domani per un altro`;
      slip.appendChild(s);
      slip.classList.add("show");
    };
    if (get("mori_cookie_v2", "") === dayKey) paint();
    cookie.addEventListener("click", () => {
      cookie.classList.remove("shake"); void cookie.offsetWidth; cookie.classList.add("shake");
      if (navigator.vibrate) navigator.vibrate(20);
      set("mori_cookie_v2", dayKey);
      paint();
    });
  }

  // --- EASTER EGG ---
  function egg(msg) {
    const o = document.createElement("div"); o.className = "egg-overlay";
    o.innerHTML = '<div class="egg-card"><div class="window-header"><span class="win-title">★ SECRET.EXE</span><span class="win-tag">TOP SECRET</span></div><p></p></div>';
    o.querySelector("p").textContent = msg; o.addEventListener("click", () => o.remove()); document.body.appendChild(o);
    if (navigator.vibrate) navigator.vibrate([40, 40, 80]);
  }
  const multiTap = (el, n, msg) => {
    if (!el) return; let c = 0, t;
    el.addEventListener("click", () => { c++; clearTimeout(t); t = setTimeout(() => (c = 0), 1500); if (c >= n) { c = 0; egg(msg); } });
  };
  multiTap(document.querySelector(".status-led"), 5, EGG_MESSAGES.led);
  multiTap(document.querySelector(".main-title"), 7, EGG_MESSAGES.title);
})();
// ===== EXTRAS 3 (personalizza le costanti qui) =====
(() => {
  const FRIEND_SINCE = "2022-07-08"; // metti qui la data (AAAA-MM-GG) per mostrare il contatore "insieme da"
  const VOUCHERS = ["1 abbraccio stritolante", "1 serata film (scelgo io, no lamentele)", "1 sushi offerto", "1 call senza interruzioni", "1 consiglio non richiesto (valido per sempre)", "1 'va bene amo' a comando", "1 foto in un photobooth vero", "1 uscita improvvisa, no scuse"];
  const BUCKET = ["mangiare sushi insieme", "maratona di film con tutti gli snack", "tornare al mare", "un viaggio solo noi due", "una foto in un photobooth vero", "un concerto", "una serata senza telefono (ci proviamo)"];
  const QUIZ = [];
  const END = [[3, "mmm... ripassa la chat baka ＞︿＜"], [6, "non male! ma potevi fare meglio (¬_¬)"], [8, "wow, mi conosci davvero! ♥"], [10, "perfetta. sei la mia persona. non c'è altro da dire ★"]];

  const $ = (id) => document.getElementById(id);
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const buzz = (n) => { try { navigator.vibrate && navigator.vibrate(n); } catch {} };

  // contatore amicizia
  const lb = document.querySelector("#tab-letter .panel-body");
  if (lb && FRIEND_SINCE) {
    const a = new Date(FRIEND_SINCE + "T00:00:00"), n = new Date();
    const days = Math.floor((n - a) / 864e5);
    let y = n.getFullYear() - a.getFullYear(), m = n.getMonth() - a.getMonth();
    if (m < 0 || (m === 0 && n.getDate() < a.getDate())) { y--; m += 12; }
    const box = mk("div", "countdown"); box.innerHTML = `ci conosciamo da <strong>${days}</strong> giorni (${y} anni e ${(m + 12) % 12} mesi) ♥`;
    lb.prepend(box);
  }

  // sezioni BOX: gestite nel blocco "8. TODO & TIMER" in fondo al file

  // QUIZ
  const qz = $("quizArea");
  if (qz) {
    let i = 0, score = 0;
    const shuf = (a) => a.map((v, k) => [Math.random(), k]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
    const render = () => {
      qz.innerHTML = "";
      if (i >= QUIZ.length) {
        const best = Math.max(get("mori_quiz_best_v1", 0), score); set("mori_quiz_best_v1", best);
        const w = mk("div", "quiz-end"); w.append(mk("div", "quiz-score", `${score}/${QUIZ.length}`), mk("p", "", END.find((e) => score <= e[0])[1]), mk("p", "helper-text", `record: ${best}/${QUIZ.length}`));
        const r = mk("button", "retro-btn pink-accent", "RIFAI"); r.type = "button"; r.onclick = () => { i = 0; score = 0; render(); };
        w.append(r); qz.append(w); return;
      }
      const [q, opts, ok, fb] = QUIZ[i];
      const pr = mk("div", "quiz-prog"); pr.append(mk("span", "", `domanda ${i + 1}/${QUIZ.length}`), mk("span", "", `punti: ${score}`));
      const ul = mk("div", "quiz-opts"), f = mk("div", "quiz-fb"), btns = [];
      shuf(opts).forEach((oi) => {
        const b = mk("button", "retro-btn", opts[oi]); b.type = "button"; btns.push([b, oi]);
        b.onclick = () => {
          btns.forEach(([x, k]) => { x.disabled = true; if (k === ok) x.classList.add("ok"); else if (x === b) x.classList.add("no"); });
          if (oi === ok) { score++; buzz(20); } else buzz([30, 40, 30]);
          f.textContent = fb; f.classList.add("show");
          const nx = mk("button", "retro-btn green-accent full-width", i + 1 < QUIZ.length ? "AVANTI ▶" : "VEDI RISULTATO"); nx.type = "button"; nx.onclick = () => { i++; render(); }; f.after(nx);
        };
        ul.append(b);
      });
      qz.append(pr, mk("div", "quiz-q", q), ul, f);
    };
    render();
  }

  // BUONI
  const vl = $("voucherList");
  if (vl) {
    const used = get("mori_vouchers_v1", {});
    VOUCHERS.forEach((v, idx) => {
      const row = mk("div", "vch"), left = mk("span", "", v), btn = mk("button", "retro-btn small-btn pink-accent", "RISCATTA");
      btn.type = "button"; const small = mk("small");
      const paint = () => { row.classList.toggle("used", !!used[idx]); if (used[idx]) { small.textContent = "riscattato il " + used[idx]; btn.style.display = "none"; } };
      btn.onclick = () => { if (confirm("riscattare questo buono? poi non si torna indietro ♥")) { used[idx] = new Date().toLocaleDateString("it-IT"); set("mori_vouchers_v1", used); buzz(40); paint(); } };
      left.append(small); row.append(left, btn); vl.append(row); paint();
    });
  }

  // BUCKET LIST
  const bl = $("bucketList");
  if (bl) {
    let items = get("mori_bucket_v1", null) || BUCKET.map((t) => ({ t, d: false, own: false }));
    const save = () => set("mori_bucket_v1", items);
    const draw = () => {
      bl.innerHTML = "";
      items.forEach((it, k) => {
        const r = mk("label", "bk" + (it.d ? " done" : "")), c = mk("input"); c.type = "checkbox"; c.checked = it.d;
        c.onchange = () => { it.d = c.checked; save(); buzz(15); draw(); };
        r.append(c, mk("span", "", it.t));
        if (it.own) { const x = mk("button", "delete-note-btn", "✕"); x.type = "button"; x.onclick = (e) => { e.preventDefault(); items.splice(k, 1); save(); draw(); }; r.append(x); }
        bl.append(r);
      });
      $("bucketCount").textContent = `${items.filter((i) => i.d).length}/${items.length} fatte`;
    };
    $("bucketAddBtn").onclick = () => { const inp = $("bucketInput"), t = inp.value.trim(); if (!t) return; items.push({ t, d: false, own: true }); inp.value = ""; save(); draw(); };
    $("bucketInput").addEventListener("keydown", (e) => { if (e.key === "Enter") $("bucketAddBtn").click(); });
    draw();
  }

  // PHOTOBOOTH
  const vid = $("pbVideo"), cv = $("pbCanvas");
  if (vid && cv) {
    const ctx = cv.getContext("2d"); let stream = null, frame = 0;
    const stk = { "♥": true, "★": true, BAKA: false }, FR = [["#a98bec", "#f8f5ff"], ["#22b3a0", "#ffffff"], ["#3b2f63", "#d9c8fb"]];
    const hint = $("pbHint"), cnt = $("pbCount"), dl = $("pbDownload");
    const show = (c) => { vid.style.display = c ? "none" : "block"; cv.style.display = c ? "block" : "none"; };
    const compose = (src, sw, sh) => {
      cv.width = 480; cv.height = 640; const r = Math.max(480 / sw, 640 / sh), w = sw * r, h = sh * r;
      ctx.save(); ctx.translate(480, 0); ctx.scale(-1, 1); ctx.drawImage(src, (480 - w) / 2, (640 - h) / 2, w, h); ctx.restore();
      const [c1, c2] = FR[frame]; ctx.lineWidth = 26; ctx.strokeStyle = c1; ctx.strokeRect(13, 13, 454, 614); ctx.lineWidth = 4; ctx.strokeStyle = c2; ctx.strokeRect(30, 30, 420, 580);
      ctx.fillStyle = c1; ctx.fillRect(0, 590, 480, 50); ctx.fillStyle = c2; ctx.font = "bold 18px 'Space Mono', monospace"; ctx.textAlign = "center"; ctx.fillText("SOFT.SIGNAL ♥ " + new Date().toLocaleDateString("it-IT"), 240, 622);
      ctx.font = "56px sans-serif"; if (stk["♥"]) { ctx.fillStyle = "#a98bec"; ctx.fillText("♥", 70, 110); ctx.fillText("♥", 410, 520); }
      if (stk["★"]) { ctx.fillStyle = "#ffd84d"; ctx.fillText("★", 410, 110); ctx.fillText("✦", 70, 520); }
      if (stk.BAKA) { ctx.font = "bold 84px 'Space Mono', monospace"; ctx.lineWidth = 8; ctx.strokeStyle = "#3b2f63"; ctx.strokeText("BAKA", 240, 330); ctx.fillStyle = "#a98bec"; ctx.fillText("BAKA", 240, 330); }
      dl.href = cv.toDataURL("image/png"); dl.style.display = "inline-block"; show(true); buzz(30);
    };
    $("pbStart").onclick = async () => {
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false }); vid.srcObject = stream; await vid.play(); hint.style.display = "none"; show(false); dl.style.display = "none"; }
      catch { hint.textContent = "camera non disponibile: usa 'CARICA FOTO' qui sotto"; }
    };
    $("pbShot").onclick = () => {
      if (!stream) return $("pbStart").click(); show(false); let n = 3; cnt.textContent = n;
      const t = setInterval(() => { n--; if (n > 0) { cnt.textContent = n; buzz(10); } else { clearInterval(t); cnt.textContent = ""; compose(vid, vid.videoWidth, vid.videoHeight); } }, 900);
    };
    $("pbFile").onchange = (e) => { const f = e.target.files[0]; if (!f) return; const im = new Image(); im.onload = () => { hint.style.display = "none"; compose(im, im.width, im.height); }; im.src = URL.createObjectURL(f); };
    $("pbFrame").onclick = () => { frame = (frame + 1) % FR.length; };
    document.querySelectorAll("[data-stk]").forEach((b) => { b.onclick = () => { stk[b.dataset.stk] = !stk[b.dataset.stk]; b.classList.toggle("on", stk[b.dataset.stk]); }; b.classList.toggle("on", stk[b.dataset.stk]); });
  }

  // INTRO "BOOT" dopo il codice
  const lock = $("lockScreen");
  if (lock) new MutationObserver((_, ob) => {
    if (!lock.classList.contains("unlocked")) return; ob.disconnect();
    const o = mk("div", "boot"), lines = ["SOFT.SIGNAL v3.0 booting...", "carico i ricordi ........ <b>OK</b>", "cerco la persona preferita ... <b>trovata ♥</b>", "sblocco il portachiavi ... <b>OK</b>"];
    o.innerHTML = '<div id="bt"></div><div class="bar"><i></i></div><small>tocca per saltare</small>'; document.body.append(o);
    const done = () => { o.classList.add("out"); setTimeout(() => o.remove(), 450); }; o.onclick = done;
    let k = 0; const t = setInterval(() => { if (k < lines.length) { o.querySelector("#bt").innerHTML += lines[k++] + "<br>"; } else { clearInterval(t); setTimeout(done, 500); } }, 520);
    requestAnimationFrame(() => (o.querySelector(".bar i").style.width = "100%"));
  }).observe(lock, { attributes: true, attributeFilter: ["class"] });

  // PWA
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw_mori.js").catch(() => {});
})();

// ==========================================
// 8. TODO (appunti + checklist + calendario) & TIMER
// ==========================================
(() => {
  const $ = byId;
  const buzz = (n) => { try { navigator.vibrate && navigator.vibrate(n); } catch {} };
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const pad = (n) => String(n).padStart(2, "0");

  // ---------- BOX: cambio sezione (TODO / TIMER / LUOGHI / SUONERIE) ----------
  const switchBtns = document.querySelectorAll("#boxSwitcher .retro-btn");
  const boxSecs = document.querySelectorAll(".box-sec");
  switchBtns.forEach((b) => b.addEventListener("click", () => {
    switchBtns.forEach((x) => x.classList.remove("active-sub"));
    boxSecs.forEach((s) => s.classList.remove("active"));
    b.classList.add("active-sub");
    const target = $("box-" + b.dataset.box);
    if (target) target.classList.add("active");
  }));

  // ---------- TODO ----------
  const TODO_KEY = "mori_todo_v2";
  let items = lsGet(TODO_KEY, []);
  if (!Array.isArray(items)) items = [];
  const save = () => lsSet(TODO_KEY, items);

  const todoPanel = setupPlus("todoPlusBtn", "todoAddPanel", () => $("todoInput").focus());
  const listEl = $("todoList"), statsEl = $("todoStats"), msgEl = $("todoMsg");

  const dueKey = (it) => (it.date ? it.date + "T" + (it.time || "23:59") : "");
  const isOverdue = (it) => !it.done && it.date && new Date(dueKey(it)) < new Date();

  function whenLabel(it) {
    const [y, m, d] = it.date.split("-");
    return `📅 ${d}/${m}/${y}${it.time ? " · " + it.time : ""}`;
  }

  // --- calendario: file .ics (si apre/importa in Notion Calendar, Google Calendar, Apple Calendar) ---
  const icsEscape = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  const fold = (line) => { const out = []; let rest = line; while (rest.length > 70) { out.push(rest.slice(0, 70)); rest = " " + rest.slice(70); } out.push(rest); return out.join("\r\n"); };
  const compact = (date, time) => date.replace(/-/g, "") + (time ? "T" + time.replace(":", "") + "00" : "");
  function endOf(it) {
    const [y, m, d] = it.date.split("-").map(Number);
    if (it.time) {
      const [hh, mm] = it.time.split(":").map(Number);
      const e = new Date(y, m - 1, d, hh + 1, mm);
      return `${e.getFullYear()}${pad(e.getMonth() + 1)}${pad(e.getDate())}T${pad(e.getHours())}${pad(e.getMinutes())}00`;
    }
    const e = new Date(y, m - 1, d + 1);
    return `${e.getFullYear()}${pad(e.getMonth() + 1)}${pad(e.getDate())}`;
  }
  function eventLines(it) {
    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const lines = ["BEGIN:VEVENT", `UID:${it.id}@softsignal`, `DTSTAMP:${stamp}`];
    lines.push(it.time ? `DTSTART:${compact(it.date, it.time)}` : `DTSTART;VALUE=DATE:${compact(it.date)}`);
    lines.push(it.time ? `DTEND:${endOf(it)}` : `DTEND;VALUE=DATE:${endOf(it)}`);
    lines.push(`SUMMARY:${icsEscape(it.text)}`);
    if (it.note) lines.push(`DESCRIPTION:${icsEscape(it.note)}`);
    if (it.time) lines.push("BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", `DESCRIPTION:${icsEscape(it.text)}`, "END:VALARM");
    lines.push("END:VEVENT");
    return lines;
  }
  function buildIcs(list) {
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SOFT.SIGNAL//TODO//IT", "CALSCALE:GREGORIAN"];
    list.forEach((it) => lines.push(...eventLines(it)));
    lines.push("END:VCALENDAR");
    return lines.map(fold).join("\r\n") + "\r\n";
  }
  function download(name, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  function googleUrl(it) {
    const p = new URLSearchParams({ action: "TEMPLATE", text: it.text, dates: `${compact(it.date, it.time)}/${endOf(it)}` });
    if (it.note) p.set("details", it.note);
    return "https://calendar.google.com/calendar/render?" + p.toString();
  }

  function render() {
    if (!listEl) return;
    const order = [...items].sort((a, b) => (a.done - b.done) || (dueKey(a) || "9").localeCompare(dueKey(b) || "9"));
    listEl.innerHTML = "";
    if (order.length === 0) listEl.appendChild(mk("p", "helper-text", "niente da fare per ora. premi + per aggiungere qualcosa ♥"));
    order.forEach((it) => {
      const row = mk("div", "todo-item" + (it.done ? " done" : ""));
      const cb = mk("input"); cb.type = "checkbox"; cb.checked = !!it.done; cb.setAttribute("aria-label", "fatto");
      cb.addEventListener("change", () => { it.done = cb.checked; save(); buzz(15); render(); });
      const main = mk("div", "todo-main");
      main.appendChild(mk("div", "todo-title", it.text));
      if (it.note) main.appendChild(mk("div", "todo-note", it.note));
      if (it.date) main.appendChild(mk("span", "todo-when" + (isOverdue(it) ? " overdue" : ""), whenLabel(it)));
      const side = mk("div", "todo-side");
      if (it.date) {
        const ics = mk("button", "delete-note-btn todo-icon-btn", "📅 .ics"); ics.type = "button"; ics.title = "Scarica evento per calendario";
        ics.addEventListener("click", () => download("todo.ics", buildIcs([it]), "text/calendar;charset=utf-8"));
        const g = mk("a", "delete-note-btn todo-icon-btn", "↗ GCAL"); g.href = googleUrl(it); g.target = "_blank"; g.rel = "noopener noreferrer"; g.title = "Aggiungi a Google Calendar";
        side.append(ics, g);
      }
      const del = mk("button", "delete-note-btn todo-icon-btn", "✕"); del.type = "button"; del.setAttribute("aria-label", "elimina");
      del.addEventListener("click", () => { items = items.filter((x) => x.id !== it.id); save(); render(); });
      side.appendChild(del);
      row.append(cb, main, side);
      listEl.appendChild(row);
    });
    if (statsEl) statsEl.textContent = `${items.filter((i) => i.done).length}/${items.length} fatte`;
  }

  function addTodo() {
    const input = $("todoInput");
    const text = input.value.trim();
    if (!text) { flash(msgEl, "scrivi prima cosa devi fare ✎"); input.focus(); return; }
    const date = $("todoDate").value, time = date ? $("todoTime").value : "";
    items.unshift({ id: uid("td"), text, note: $("todoNote").value.trim(), date, time, done: false });
    if (!save()) { items.shift(); return flash(msgEl, "salvataggio non riuscito (spazio pieno?)", 4000); }
    input.value = ""; $("todoNote").value = ""; $("todoDate").value = ""; $("todoTime").value = "";
    buzz(20);
    render();
    todoPanel.close();
  }

  if ($("todoAddBtn")) {
    $("todoAddBtn").addEventListener("click", addTodo);
    $("todoInput").addEventListener("keydown", (e) => { if (e.key === "Enter") addTodo(); });
    $("todoClearDoneBtn").addEventListener("click", () => {
      if (!items.some((i) => i.done)) return flash(msgEl, "nessuna attività completata");
      items = items.filter((i) => !i.done); save(); render();
    });
    $("todoExportBtn").addEventListener("click", () => {
      const withDate = items.filter((i) => i.date && !i.done);
      if (withDate.length === 0) return flash(msgEl, "nessuna attività con data da esportare", 4000);
      download("todo-calendario.ics", buildIcs(withDate), "text/calendar;charset=utf-8");
    });
  }
  render();

  // ---------- TIMER / POMODORO ----------
  const POMO_KEY = "mori_pomo_v1";
  const display = $("pomoDisplay"), label = $("pomoLabel"), status = $("pomoStatus"), bar = $("pomoBarFill"), countEl = $("pomoCount");
  if (!display) return;
  const presets = document.querySelectorAll("#timerPresets .retro-btn");
  const LABELS = { 25: "SESSIONE FOCUS", 5: "PAUSA BREVE", 15: "PAUSA LUNGA" };

  let minutes = 25, totalMs = 25 * 60000, remainingMs = totalMs, endAt = null, timer = null, ac = null;

  const todayKey = () => { const n = new Date(); return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`; };
  const getDone = () => { const s = lsGet(POMO_KEY, null); return s && s.day === todayKey() ? s.n : 0; };
  const paintCount = () => { if (countEl) countEl.textContent = `sessioni focus completate oggi: ${getDone()}`; };

  function beep() {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      [0, 0.28, 0.56].forEach((t, i) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = "square"; o.frequency.value = [660, 880, 1100][i];
        g.gain.setValueAtTime(0.07, ac.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + t + 0.22);
        o.connect(g); g.connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + 0.24);
      });
    } catch {}
  }

  function paint() {
    const s = Math.max(0, Math.ceil(remainingMs / 1000));
    display.textContent = `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
    if (label) label.textContent = LABELS[minutes] || "TIMER";
    if (bar) bar.style.width = `${Math.min(100, Math.max(0, (1 - remainingMs / totalMs) * 100))}%`;
  }

  function persist() { lsSet("mori_timer_state_v1", { minutes, remainingMs, endAt }); }

  function stopLoop() { clearInterval(timer); timer = null; }

  function finish(silent) {
    stopLoop(); endAt = null; remainingMs = 0; paint(); persist();
    if (minutes === 25) {
      const s = lsGet(POMO_KEY, null);
      lsSet(POMO_KEY, { day: todayKey(), n: (s && s.day === todayKey() ? s.n : 0) + 1 });
      paintCount();
    }
    if (status) status.textContent = minutes === 25 ? "tempo scaduto! bravissima ♥ ora fai una pausa." : "pausa finita. si riparte? ✦";
    if (!silent) { beep(); buzz([200, 100, 200, 100, 400]); }
  }

  function loop() {
    remainingMs = endAt - Date.now();
    if (remainingMs <= 0) return finish(false);
    paint();
  }

  function start() {
    if (timer) return;
    if (remainingMs <= 0) remainingMs = totalMs;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); } catch {}
    endAt = Date.now() + remainingMs;
    timer = setInterval(loop, 250);
    if (status) status.textContent = minutes === 25 ? "focus in corso... tu puoi ✦" : "pausa in corso... respira ☾";
    persist(); loop();
  }

  function pause() {
    if (!timer) return;
    remainingMs = Math.max(0, endAt - Date.now());
    stopLoop(); endAt = null; persist(); paint();
    if (status) status.textContent = "in pausa.";
  }

  function reset() {
    stopLoop(); endAt = null; remainingMs = totalMs; persist(); paint();
    if (status) status.textContent = "pronto.";
  }

  function setPreset(min) {
    stopLoop(); endAt = null;
    minutes = min; totalMs = min * 60000; remainingMs = totalMs;
    presets.forEach((b) => b.classList.toggle("active-sub", Number(b.dataset.minutes) === min));
    persist(); paint();
    if (status) status.textContent = "pronto.";
  }

  presets.forEach((b) => b.addEventListener("click", () => setPreset(Number(b.dataset.minutes))));
  $("pomoStartBtn").addEventListener("click", start);
  $("pomoPauseBtn").addEventListener("click", pause);
  $("pomoResetBtn").addEventListener("click", reset);

  // ripristina il timer se la pagina è stata chiusa/ricaricata mentre girava
  const saved = lsGet("mori_timer_state_v1", null);
  if (saved && LABELS[saved.minutes]) {
    minutes = saved.minutes; totalMs = minutes * 60000;
    presets.forEach((b) => b.classList.toggle("active-sub", Number(b.dataset.minutes) === minutes));
    if (saved.endAt) {
      remainingMs = saved.endAt - Date.now();
      if (remainingMs <= 0) { endAt = saved.endAt; finish(true); if (status) status.textContent = "il timer è finito mentre eri via ♥"; }
      else { endAt = saved.endAt; timer = setInterval(loop, 250); if (status) status.textContent = "timer in corso..."; paint(); }
    } else {
      remainingMs = Math.min(totalMs, Math.max(0, saved.remainingMs || totalMs));
      paint();
    }
  } else {
    paint();
  }
  paintCount();
})();
