// DAILY MEME // legge foto, video, audio e descrizione da una cartella pubblica di Google Drive
const CFG = window.DAILY_MEME_CONFIG || {};
const $ = (id) => document.getElementById(id);
const stage = $("dmStage"), player = $("dmPlayer"), audio = $("dmAudio"),
  playBtn = $("dmPlay"), seek = $("dmSeek"), vol = $("dmVol"), timeEl = $("dmTime"),
  desc = $("dmDesc"), countEl = $("dmCount");
const API = "https://www.googleapis.com/drive/v3/files";
const CACHE_KEY = "daily_meme_cache_mori_v2", CACHE_MS = 10 * 60 * 1000;

let memes = [], idx = 0, offset = 0, seeking = false;

const baseName = (n) => n.replace(/\.[^.]+$/, "").trim().toLowerCase();
const media = (id) => `${API}/${id}?alt=media&key=${encodeURIComponent(CFG.API_KEY)}`;
const thumb = (id) => `https://drive.google.com/thumbnail?id=${id}&sz=w1200`;
const fmtTime = (sec) => {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
};

function msg(html) { stage.innerHTML = `<p class="dm-msg">${html}</p>`; player.hidden = true; desc.textContent = ""; }

async function listFiles() {
  try {
    const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
    if (c && Date.now() - c.t < CACHE_MS) return c.files;
  } catch {}
  const q = encodeURIComponent(`'${CFG.FOLDER_ID}' in parents and trashed=false`);
  let files = [], token = "";
  do {
    const url = `${API}?q=${q}&pageSize=1000&orderBy=name&fields=nextPageToken,files(id,name,mimeType,description)&key=${encodeURIComponent(CFG.API_KEY)}${token ? "&pageToken=" + token : ""}`;
    const r = await fetch(url);
    if (!r.ok) throw new Error("Drive " + r.status);
    const j = await r.json();
    files = files.concat(j.files || []); token = j.nextPageToken || "";
  } while (token);
  if (files.length) { try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), files })); } catch {} }
  return files;
}

function group(files) {
  const map = {};
  files.forEach((f) => {
    const k = baseName(f.name);
    const m = (map[k] = map[k] || { key: k });
    if (f.mimeType.startsWith("image/")) m.img = f;
    else if (f.mimeType.startsWith("video/") || /\.(mp4|webm|mov|m4v)$/i.test(f.name)) m.vid = f;
    else if (f.mimeType.startsWith("audio/") || /\.(mp3|m4a|wav|ogg|aac)$/i.test(f.name)) m.aud = f;
    else if (f.mimeType === "text/plain" || /\.txt$/i.test(f.name)) m.txt = f;
  });
  return Object.values(map)
    .filter((m) => m.img || m.vid || m.aud)
    .sort((a, b) => a.key.localeCompare(b.key, "it", { numeric: true }));
}

function dayNumber() { const d = new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000); }

function resetAudio() {
  audio.pause();
  audio.removeAttribute("src");
  playBtn.textContent = "▶ ASCOLTA";
  seek.value = 0;
  timeEl.textContent = "0:00 / 0:00";
  player.classList.remove("playing");
}

async function show(i) {
  if (!memes.length) return;
  idx = ((i % memes.length) + memes.length) % memes.length;
  const m = memes[idx];
  resetAudio();
  stage.innerHTML = "";

  if (m.vid) {
    const vid = document.createElement("video");
    vid.controls = true;
    vid.playsInline = true;
    vid.preload = "metadata";
    vid.src = media(m.vid.id);
    stage.appendChild(vid);
  } else if (m.img) {
    const img = new Image();
    img.alt = m.key;
    img.onerror = () => { img.onerror = null; img.src = media(m.img.id); };
    img.src = thumb(m.img.id);
    stage.appendChild(img);
  } else if (m.aud) {
    const badge = document.createElement("div");
    badge.className = "dm-audio-badge";
    badge.textContent = `🔊 AUDIO MEME · ${m.key.toUpperCase()}`;
    stage.appendChild(badge);
  }

  if (m.aud) {
    player.hidden = false;
    player.classList.toggle("hero", !m.img && !m.vid);
    audio.volume = Number(vol.value);
    audio.src = media(m.aud.id);
  } else {
    player.hidden = true;
    player.classList.remove("hero");
  }

  countEl.textContent = `meme ${idx + 1} di ${memes.length}`;
  desc.textContent = (m.img && m.img.description) || (m.vid && m.vid.description) || (m.aud && m.aud.description) || "";
  if (m.txt) {
    try { const r = await fetch(media(m.txt.id)); if (r.ok && memes[idx] === m) desc.textContent = (await r.text()).trim(); } catch {}
  }
}

function seededRandom(seed) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function dailyRandomIndex() {
  if (!memes.length) return 0;

  const todaySeed = dayNumber();
  let index = Math.floor(seededRandom(todaySeed) * memes.length);

  if (memes.length > 1) {
    const yesterdayIndex = Math.floor(
      seededRandom(todaySeed - 1) * memes.length
    );

    if (index === yesterdayIndex) {
      index = (index + 1) % memes.length;
    }
  }

  return index;
}

const today = () => show(
  CFG.DAILY === false
    ? Math.floor(Math.random() * memes.length)
    : dailyRandomIndex()
);

playBtn.addEventListener("click", () => {
  if (audio.paused) {
    audio.play().then(() => (playBtn.textContent = "❚❚ PAUSA")).catch(() => msg("audio non riproducibile"));
  } else {
    audio.pause();
    playBtn.textContent = "▶ ASCOLTA";
  }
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
audio.addEventListener("ended", () => { playBtn.textContent = "▶ ASCOLTA"; seek.value = 0; timeEl.textContent = `0:00 / ${fmtTime(audio.duration)}`; });

$("dmPrev").addEventListener("click", () => show(idx - 1));
$("dmNext").addEventListener("click", () => show(idx + 1));
$("dmRand").addEventListener("click", () => show(Math.floor(Math.random() * memes.length)));
$("dmToday").addEventListener("click", () => { offset = 0; today(); });

(async function init() {
  $("dmDate").textContent = new Date().toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" });
  if (!CFG.API_KEY || !CFG.FOLDER_ID) { msg("Drive non collegato.<br>Apri <b>daily-meme/config.js</b> e inserisci <b>API_KEY</b> e <b>FOLDER_ID</b>."); return; }
  try {
    const files = await listFiles();
    memes = group(files);
    if (!memes.length) {
      msg(files.length
        ? "Nella cartella ci sono " + files.length + " file ma nessuna <b>foto</b>, <b>video</b> o <b>audio</b> riconosciuti.<br>Devono stare direttamente nella cartella, non in sottocartelle."
        : "La cartella risulta vuota.<br>Controlla che l'<b>ID</b> in config.js sia quello giusto e che la cartella sia condivisa con <b>chiunque abbia il link</b>.");
      return;
    }
    countEl.textContent = `${memes.length} meme in archivio`;
    today();
  } catch (e) {
    msg("Non riesco a leggere il Drive.<br>Controlla che la cartella sia condivisa con <b>chiunque abbia il link</b> e che la chiave API sia valida.<br><small>(" + ((e && e.message) || "errore") + ")</small>");
  }
})();

audio.addEventListener("play", () => {
  playBtn.textContent = "❚❚ PAUSA";
  player.classList.add("playing");
});
audio.addEventListener("pause", () => {
  playBtn.textContent = "▶ ASCOLTA";
  player.classList.remove("playing");
});
audio.addEventListener("ended", () => {
  playBtn.textContent = "▶ ASCOLTA";
  player.classList.remove("playing");
  seek.value = 0;
  timeEl.textContent = `0:00 / ${fmtTime(audio.duration)}`;
});