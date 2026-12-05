// DAILY MEME // galleria giornaliera da Google Drive tramite OAuth (CLIENT_ID + FOLDER_ID)
const CFG = window.DAILY_MEME_CONFIG || {};
const $ = (id) => document.getElementById(id);
const stage = $("dmStage"), player = $("dmPlayer"), audio = $("dmAudio"),
  playBtn = $("dmPlay"), seek = $("dmSeek"), vol = $("dmVol"), timeEl = $("dmTime"),
  desc = $("dmDesc"), countEl = $("dmCount"), prevBtn = $("dmPrev"), nextBtn = $("dmNext");

const API = "https://www.googleapis.com/drive/v3/files";
const SCOPE = "https://www.googleapis.com/auth/drive.readonly";
const CACHE_KEY = "daily_meme_cache_mori_oauth_v1", CACHE_MS = 10 * 60 * 1000;

let memes = [], order = [], idx = 0, seeking = false, accessToken = null;

const baseName = (n) => n.replace(/\.[^.]+$/, "").trim().toLowerCase();
const fmtTime = (sec) => {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
};

function msg(html) {
  stage.innerHTML = `<p class="dm-msg">${html}</p>`;
  player.hidden = true;
  desc.textContent = "";
}

function loadGis() {
  return new Promise((resolve, reject) => {
    if (window.google && window.google.accounts && window.google.accounts.oauth2) return resolve();
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Impossibile caricare Google Identity Services"));
    document.head.appendChild(s);
  });
}

async function getToken(interactive = false) {
  if (accessToken) return accessToken;
  await loadGis();
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: CFG.CLIENT_ID,
      scope: SCOPE,
      callback: (resp) => {
        if (resp && resp.access_token) {
          accessToken = resp.access_token;
          resolve(accessToken);
        } else {
          reject(new Error((resp && resp.error) || "Accesso OAuth annullato"));
        }
      },
      error_callback: (err) => reject(new Error((err && err.message) || "Errore OAuth"))
    });
    client.requestAccessToken({ prompt: interactive ? "consent" : "" });
  });
}

async function fetchWithAuth(url) {
  let token = await getToken(false);
  let r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (r.status === 401 || r.status === 403) {
    accessToken = null;
    token = await getToken(true);
    r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  }
  return r;
}

async function fetchBlobUrl(fileId) {
  const r = await fetchWithAuth(`${API}/${fileId}?alt=media`);
  if (!r.ok) throw new Error("Media " + r.status);
  const b = await r.blob();
  return URL.createObjectURL(b);
}

async function listFiles() {
  try {
    const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
    if (c && Date.now() - c.t < CACHE_MS) return c.files;
  } catch {}

  const q = encodeURIComponent(`'${CFG.FOLDER_ID}' in parents and trashed=false`);
  let files = [], pageToken = "";
  do {
    const url = `${API}?q=${q}&pageSize=1000&orderBy=name&fields=nextPageToken,files(id,name,mimeType,description)${pageToken ? "&pageToken=" + pageToken : ""}`;
    const r = await fetchWithAuth(url);
    if (!r.ok) throw new Error("Drive " + r.status);
    const j = await r.json();
    files = files.concat(j.files || []);
    pageToken = j.nextPageToken || "";
  } while (pageToken);

  if (files.length) {
    try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), files })); } catch {}
  }
  return files;
}

const isVid = (f) => (f.mimeType || "").startsWith("video/") || /\.(mp4|webm|mov|m4v)$/i.test(f.name);
const isAud = (f) => (f.mimeType || "").startsWith("audio/") || /\.(mp3|m4a|wav|ogg|aac)$/i.test(f.name);
const isImg = (f) => (f.mimeType || "").startsWith("image/");

function group(files) {
  const txt = {};
  files.forEach((f) => {
    if (f.mimeType === "text/plain" || /\.txt$/i.test(f.name)) txt[baseName(f.name)] = f;
  });
  return files
    .filter((f) => isImg(f) || isVid(f) || isAud(f))
    .map((f) => ({
      key: baseName(f.name),
      kind: isImg(f) ? "img" : isVid(f) ? "vid" : "aud",
      file: f,
      txt: txt[baseName(f.name)]
    }))
    .sort((a, b) => a.file.id.localeCompare(b.file.id));
}

function shuffle(arr, seed) {
  const a = arr.slice();
  let s = seed >>> 0;
  const rnd = () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function dayNumber() {
  const d = new Date();
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
}

function resetAudio() {
  audio.pause();
  audio.removeAttribute("src");
  playBtn.textContent = "▶ ASCOLTA";
  seek.value = 0;
  timeEl.textContent = "0:00 / 0:00";
  player.classList.remove("playing");
}

async function getDescription(m) {
  let text = m.file.description || "";
  if (m.txt) {
    try {
      const r = await fetchWithAuth(`${API}/${m.txt.id}?alt=media`);
      if (r.ok) text = (await r.text()).trim();
    } catch {}
  }
  return text;
}

async function renderGallery(list) {
  resetAudio();
  stage.innerHTML = "";
  player.hidden = true;
  desc.textContent = "";
  if (prevBtn && nextBtn) prevBtn.parentElement.style.display = "none";
  countEl.textContent = `${list.length} meme`;

  const grid = document.createElement("div");
  grid.className = "dm-gallery";
  stage.appendChild(grid);

  for (const m of list) {
    const card = document.createElement("article");
    card.className = "dm-card";

    if (m.kind === "img") {
      const img = new Image();
      img.alt = m.key;
      img.loading = "lazy";
      fetchBlobUrl(m.file.id).then((url) => { img.src = url; }).catch(() => { img.alt = `${m.key} (errore)`; });
      card.appendChild(img);
    } else if (m.kind === "vid") {
      const vid = document.createElement("video");
      vid.controls = true;
      vid.playsInline = true;
      vid.preload = "metadata";
      fetchBlobUrl(m.file.id).then((url) => { vid.src = url; }).catch(() => {});
      card.appendChild(vid);
    } else {
      const badge = document.createElement("div");
      badge.className = "dm-audio-badge";
      badge.textContent = `🔊 ${m.key.toUpperCase()}`;
      const aud = document.createElement("audio");
      aud.controls = true;
      aud.preload = "metadata";
      fetchBlobUrl(m.file.id).then((url) => { aud.src = url; }).catch(() => {});
      card.append(badge, aud);
    }

    const cap = document.createElement("p");
    cap.className = "dm-card-title";
    cap.textContent = m.key;
    card.appendChild(cap);

    const dText = await getDescription(m);
    if (dText) {
      const dEl = document.createElement("p");
      dEl.className = "dm-card-desc";
      dEl.textContent = dText;
      card.appendChild(dEl);
    }

    grid.appendChild(card);
  }
}

playBtn.addEventListener("click", () => {
  if (audio.paused) audio.play().catch(() => msg("audio non riproducibile"));
  else audio.pause();
});

function go(i) {
  if (!order.length) return;
  idx = ((i % order.length) + order.length) % order.length;
  countEl.textContent = `${idx + 1} / ${order.length}`;
}
prevBtn.addEventListener("click", () => go(idx - 1));
nextBtn.addEventListener("click", () => go(idx + 1));
document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") go(idx - 1);
  else if (e.key === "ArrowRight") go(idx + 1);
});

audio.addEventListener("loadedmetadata", () => { timeEl.textContent = `0:00 / ${fmtTime(audio.duration)}`; });
audio.addEventListener("timeupdate", () => {
  if (!audio.duration) return;
  if (!seeking) seek.value = (audio.currentTime / audio.duration) * 100;
  timeEl.textContent = `${fmtTime(audio.currentTime)} / ${fmtTime(audio.duration)}`;
});
seek.addEventListener("pointerdown", () => { seeking = true; });
seek.addEventListener("input", () => { if (audio.duration) audio.currentTime = (Number(seek.value) / 100) * audio.duration; });
seek.addEventListener("pointerup", () => { seeking = false; });
vol.addEventListener("input", () => { audio.volume = Number(vol.value); });
audio.addEventListener("play", () => { playBtn.textContent = "❚❚ PAUSA"; player.classList.add("playing"); });
audio.addEventListener("pause", () => { playBtn.textContent = "▶ ASCOLTA"; player.classList.remove("playing"); });
audio.addEventListener("ended", () => {
  playBtn.textContent = "▶ ASCOLTA";
  player.classList.remove("playing");
  seek.value = 0;
  timeEl.textContent = `0:00 / ${fmtTime(audio.duration)}`;
});

async function startWithAuth(interactive) {
  try {
    await getToken(interactive);
    const files = await listFiles();
    memes = group(files);
    if (!memes.length) {
      msg(files.length
        ? `Nella cartella ci sono ${files.length} file ma nessuna <b>foto</b>, <b>video</b> o <b>audio</b> riconosciuti.`
        : "La cartella risulta vuota.<br>Controlla che il <b>FOLDER_ID</b> in config.js sia quello giusto.");
      return;
    }

    const seed = CFG.DAILY === false ? Math.floor(Math.random() * 1e9) : dayNumber();
    order = shuffle(memes, seed);
    await renderGallery(order);
  } catch (e) {
    stage.innerHTML = `
      <p class="dm-msg">Serve l'accesso Google per leggere la cartella Drive.<br><small>(${(e && e.message) || "errore"})</small></p>
      <button id="dmLoginBtn" type="button" class="dm-btn pink">ACCEDI CON GOOGLE</button>
    `;
    const btn = document.getElementById("dmLoginBtn");
    if (btn) btn.addEventListener("click", () => startWithAuth(true));
  }
}

(async function init() {
  $("dmDate").textContent = new Date().toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" });
  if (!CFG.CLIENT_ID || !CFG.FOLDER_ID) {
    msg("Config incompleta.<br>Controlla <b>CLIENT_ID</b> e <b>FOLDER_ID</b> in <b>config.js</b>.");
    return;
  }
  await startWithAuth(false);
})();