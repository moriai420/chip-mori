// DAILY MEME // un meme al giorno dalla cartella pubblica di Google Drive (foto, video o audio)
// - ogni giorno ne esce uno diverso: prima passano tutti, poi il giro ricomincia in un ordine nuovo
// - se e' un audio c'e' il player per farlo partire
// - sotto il meme si vede il nome del file
// OPZIONALE in config.js: ORDER: "alfabetico"  -> invece dell'ordine casuale segue l'ordine dei nomi (a, b, c...)
const CFG = window.DAILY_MEME_CONFIG || {};
const $ = (id) => document.getElementById(id);
const stage = $("dmStage"), player = $("dmPlayer"), audio = $("dmAudio"),
  playBtn = $("dmPlay"), seek = $("dmSeek"), vol = $("dmVol"), timeEl = $("dmTime"),
  desc = $("dmDesc");
const API = "https://www.googleapis.com/drive/v3/files";
const SCOPES = "https://www.googleapis.com/auth/drive.readonly";

let accessToken = "";
let tokenClient = null;
let memes = [], seeking = false;

const authHeaders = () => ({
  Authorization: `Bearer ${accessToken}`
});

const media = (id) => `${API}/${id}?alt=media`;

const STORAGE_KEY = "daily_meme_google_auth";

function saveAuth(response) {
  const expiresAt = Date.now() + (Number(response.expires_in || 3600) * 1000) - 60000;

  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    accessToken: response.access_token,
    expiresAt: expiresAt,
    email: response.email || ""
  }));

  accessToken = response.access_token;
}

function loadSavedAuth() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");

    if (!saved || !saved.accessToken) return null;
    if (Date.now() >= saved.expiresAt) return null;

    accessToken = saved.accessToken;
    return saved;
  } catch {
    return null;
  }
}

function requestAccess(options = {}) {
  return new Promise((resolve, reject) => {
    if (!window.google?.accounts?.oauth2) {
      reject(new Error("Google Identity Services non caricato"));
      return;
    }

    if (!tokenClient) {
      tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: CFG.CLIENT_ID,
        scope: SCOPES,
        callback: (response) => {
          if (response.error) {
            localStorage.removeItem(STORAGE_KEY);
            reject(new Error(response.error + " - " + (response.error_description || "")));
            return;
          }

          saveAuth(response);
          resolve(accessToken);
        }
      });
    }

    tokenClient.requestAccessToken(options);
  });
}


// il nome del file e il vecchio menu (frecce, dado, contatore) sono gestiti qui, senza toccare html/css
(() => {
  const st = document.createElement("style");
  st.textContent = `.dm-nav, .dm-count { display: none !important; }
  .dm-name { margin: 8px 0 0; padding: 6px 10px; text-align: center; font-family: "Space Mono", monospace; font-weight: 700; font-size: 12px; word-break: break-all; background: #fffaf4; border: 1px solid var(--border, #2c2f36); border-radius: 5px; color: var(--ink, #1e1f24); }
  .dm-name:empty { display: none; }`;
  document.head.appendChild(st);
  if (!$("dmName")) {
    const p = document.createElement("p");
    p.id = "dmName"; p.className = "dm-name";
    stage.insertAdjacentElement("afterend", p);
  }
})();
const nameEl = $("dmName");

const baseName = (n) => n.replace(/\.[^.]+$/, "").trim().toLowerCase();
const thumb = (id) => `https://drive.google.com/thumbnail?id=${id}&sz=w1200`;
const fmtTime = (sec) => {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
};

function msg(html) { stage.innerHTML = `<p class="dm-msg">${html}</p>`; player.hidden = true; desc.textContent = ""; nameEl.textContent = ""; }


async function listFiles() {
  const q = encodeURIComponent(`'${CFG.FOLDER_ID}' in parents and trashed=false`);
  let files = [], token = "";

  do {
    const url =
      `${API}?q=${q}&pageSize=1000&orderBy=name` +
      `&fields=nextPageToken,files(id,name,mimeType,description)` +
      (token ? `&pageToken=${token}` : "");

    const r = await fetch(url, { headers: authHeaders() });

    if (!r.ok) throw new Error("Drive " + r.status);

    const j = await r.json();
    files = files.concat(j.files || []);
    token = j.nextPageToken || "";
  } while (token);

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

// ---- quale meme esce oggi ----
function dayNumber() { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); }

function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// ordine casuale ma fisso per ogni "giro": tutti i meme escono una volta prima che si ripetano
function rawOrder(n, cycle) {
  const arr = Array.from({ length: n }, (_, i) => i), r = mulberry32(cycle * 7919 + 12345);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}
function orderFor(n, cycle) {
  const o = rawOrder(n, cycle);
  // evita che l'ultimo del giro prima sia uguale al primo di questo
  if (cycle > 0 && rawOrder(n, cycle - 1)[n - 1] === o[0]) [o[0], o[1]] = [o[1], o[0]];
  return o;
}
function todayIndex() {
  const n = memes.length, d = dayNumber();
  if (n < 2) return 0;
  if (CFG.ORDER === "alfabetico" || n === 2) return d % n;
  return orderFor(n, Math.floor(d / n))[d % n];
}

// ---- audio ----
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
  const m = memes[i];
  resetAudio();
  stage.innerHTML = "";

  if (m.vid) {
  const vid = document.createElement("video");
  vid.controls = true;
  vid.playsInline = true;
  vid.preload = "metadata";

  const blob = await fetch(media(m.vid.id), { headers: authHeaders() })
    .then(r => {
      if (!r.ok) throw new Error("Video non accessibile");
      return r.blob();
    });

  vid.src = URL.createObjectURL(blob);
  stage.appendChild(vid);
}

  if (m.img) {
  const img = new Image();
  img.alt = m.key;

  const blob = await fetch(media(m.img.id), { headers: authHeaders() })
    .then(r => {
      if (!r.ok) throw new Error("Immagine non accessibile");
      return r.blob();
    });

  img.src = URL.createObjectURL(blob);
  stage.appendChild(img);
}

if (m.aud) {
  const badge = document.createElement("div");
  badge.className = "dm-audio-badge";
  badge.textContent = "🔊 AUDIO MEME";
  stage.appendChild(badge);

  player.hidden = false;
  player.classList.toggle("hero", !m.img && !m.vid);
  audio.volume = Number(vol.value);

  const response = await fetch(media(m.aud.id), { headers: authHeaders() });

  if (!response.ok) {
    throw new Error("Audio non accessibile: " + response.status);
  }

  const blob = await response.blob();
  audio.src = URL.createObjectURL(blob);
} else {
  player.hidden = true;
  player.classList.remove("hero");
}

  // nome del file (tutti i file di questo meme, es. "gatto.jpg + gatto.mp3")
  nameEl.textContent = [m.vid, m.img, m.aud].filter(Boolean).map((f) => f.name).join(" + ");

  desc.textContent = (m.img && m.img.description) || (m.vid && m.vid.description) || (m.aud && m.aud.description) || "";
  if (m.txt) {
    try { const r = await fetch(media(m.txt.id)); if (r.ok && memes[i] === m) desc.textContent = (await r.text()).trim(); } catch {}
  }
}

playBtn.addEventListener("click", () => {
  if (audio.paused) {
    audio.play().catch(() => { timeEl.textContent = "audio non riproducibile"; });
  } else {
    audio.pause();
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
audio.addEventListener("play", () => { playBtn.textContent = "❚❚ PAUSA"; player.classList.add("playing"); });
audio.addEventListener("pause", () => { playBtn.textContent = "▶ ASCOLTA"; player.classList.remove("playing"); });
audio.addEventListener("ended", () => {
  playBtn.textContent = "▶ ASCOLTA"; player.classList.remove("playing");
  seek.value = 0; timeEl.textContent = `0:00 / ${fmtTime(audio.duration)}`;
});

// da cambiare intero 
$("dmChangeAccount").addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  accessToken = "";
  tokenClient = null;

  requestAccess({ prompt: "select_account" })
    .then(() => location.reload())
    .catch((e) => {
      msg("Non sono riuscita a cambiare account.<br><small>" + (e.message || "") + "</small>");
    });
});

async function show(i) {
  if (!memes.length) return;

  const m = memes[i];
  resetAudio();
  stage.innerHTML = "";

  try {
    if (m.vid) {
      const vid = document.createElement("video");
      vid.controls = true;
      vid.playsInline = true;
      vid.preload = "metadata";

      const response = await fetch(media(m.vid.id), { headers: authHeaders() });

      if (!response.ok) throw new Error("Video non accessibile: " + response.status);

      const blob = await response.blob();
      vid.src = URL.createObjectURL(blob);
      stage.appendChild(vid);
    }

    if (m.img) {
      const img = new Image();
      img.alt = m.key;

      const response = await fetch(media(m.img.id), { headers: authHeaders() });

      if (!response.ok) throw new Error("Immagine non accessibile: " + response.status);

      const blob = await response.blob();
      img.src = URL.createObjectURL(blob);
      stage.appendChild(img);
    }

    if (m.aud) {
      const badge = document.createElement("div");
      badge.className = "dm-audio-badge";
      badge.textContent = "🔊 AUDIO MEME";
      stage.appendChild(badge);

      player.hidden = false;
      player.classList.toggle("hero", !m.img && !m.vid);
      audio.volume = Number(vol.value);

      const response = await fetch(media(m.aud.id), { headers: authHeaders() });

      if (!response.ok) {
        throw new Error("Audio non accessibile: " + response.status);
      }

      const blob = await response.blob();
      audio.src = URL.createObjectURL(blob);
    } else {
      player.hidden = true;
      player.classList.remove("hero");
    }

    nameEl.textContent = [m.vid, m.img, m.aud]
      .filter(Boolean)
      .map(f => f.name)
      .join(" + ");

    desc.textContent =
      (m.img && m.img.description) ||
      (m.vid && m.vid.description) ||
      (m.aud && m.aud.description) ||
      "";

    if (m.txt) {
      const response = await fetch(media(m.txt.id), { headers: authHeaders() });

      if (response.ok && memes[i] === m) {
        desc.textContent = (await response.text()).trim();
      }
    }
  } catch (error) {
    console.error(error);
    msg("Non riesco a mostrare questo meme.<br><small>" + error.message + "</small>");
  }
}
  
