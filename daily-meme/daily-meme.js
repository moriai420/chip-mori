const CFG = window.DAILY_MEME_CONFIG || {};
const $ = (id) => document.getElementById(id);

const stage = $("dmStage");
const player = $("dmPlayer");
const audio = $("dmAudio");
const playBtn = $("dmPlay");
const seek = $("dmSeek");
const vol = $("dmVol");
const timeEl = $("dmTime");
const desc = $("dmDesc");

const API = "https://www.googleapis.com/drive/v3/files";
const SCOPES = "https://www.googleapis.com/auth/drive.readonly";
const STORAGE_KEY = "daily_meme_google_auth";

let accessToken = "";
let tokenClient = null;
let memes = [];
let seeking = false;

const authHeaders = () => ({
  Authorization: `Bearer ${accessToken}`
});

const media = (id) => `${API}/${id}?alt=media`;

function saveAuth(response) {
  const expiresAt =
    Date.now() + (Number(response.expires_in || 3600) * 1000) - 60000;

  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    accessToken: response.access_token,
    expiresAt: expiresAt
  }));

  accessToken = response.access_token;
}

function loadSavedAuth() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");

    if (!saved || !saved.accessToken) return false;
    if (Date.now() >= saved.expiresAt) return false;

    accessToken = saved.accessToken;
    return true;
  } catch {
    return false;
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
            reject(new Error(
              response.error + " - " +
              (response.error_description || "")
            ));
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

const nameEl = $("dmName") || (() => {
  const p = document.createElement("p");
  p.id = "dmName";
  p.className = "dm-name";
  stage.insertAdjacentElement("afterend", p);
  return p;
})();

const style = document.createElement("style");
style.textContent = `
  .dm-nav, .dm-count { display: none !important; }
  .dm-name {
    margin: 8px 0 0;
    padding: 6px 10px;
    text-align: center;
    font-family: "Space Mono", monospace;
    font-weight: 700;
    font-size: 12px;
    word-break: break-all;
    background: #fffaf4;
    border: 1px solid #2c2f36;
    border-radius: 5px;
    color: #1e1f24;
  }
  .dm-name:empty { display: none; }
`;
document.head.appendChild(style);

const baseName = (name) =>
  name.replace(/\.[^.]+$/, "").trim().toLowerCase();

function msg(html) {
  stage.innerHTML = `<p class="dm-msg">${html}</p>`;
  player.hidden = true;
  desc.textContent = "";
  nameEl.textContent = "";
}

async function listFiles() {
  const query = encodeURIComponent(
    `'${CFG.FOLDER_ID}' in parents and trashed=false`
  );

  let files = [];
  let pageToken = "";

  do {
    const url =
      `${API}?q=${query}&pageSize=1000&orderBy=name` +
      `&fields=nextPageToken,files(id,name,mimeType,description)` +
      (pageToken ? `&pageToken=${pageToken}` : "");

    const response = await fetch(url, { headers: authHeaders() });

    if (!response.ok) {
      throw new Error("Drive " + response.status);
    }

    const data = await response.json();
    files = files.concat(data.files || []);
    pageToken = data.nextPageToken || "";
  } while (pageToken);

  return files;
}

function group(files) {
  const map = {};

  files.forEach((file) => {
    const key = baseName(file.name);
    const item = map[key] = map[key] || { key };

    if (file.mimeType?.startsWith("image/")) {
      item.img = file;
    } else if (
      file.mimeType?.startsWith("video/") ||
      /\.(mp4|webm|mov|m4v)$/i.test(file.name)
    ) {
      item.vid = file;
    } else if (
      file.mimeType?.startsWith("audio/") ||
      /\.(mp3|m4a|wav|ogg|aac)$/i.test(file.name)
    ) {
      item.aud = file;
    } else if (
      file.mimeType === "text/plain" ||
      /\.txt$/i.test(file.name)
    ) {
      item.txt = file;
    }
  });

  return Object.values(map)
    .filter((item) => item.img || item.vid || item.aud)
    .sort((a, b) =>
      a.key.localeCompare(b.key, "it", { numeric: true })
    );
}

function dayNumber() {
  const date = new Date();
  return Math.floor(
    Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate()
    ) / 86400000
  );
}

function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;

    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;

    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function rawOrder(total, cycle) {
  const items = Array.from({ length: total }, (_, index) => index);
  const random = mulberry32(cycle * 7919 + 12345);

  for (let i = total - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }

  return items;
}

function orderFor(total, cycle) {
  const order = rawOrder(total, cycle);

  if (cycle > 0 && rawOrder(total, cycle - 1)[total - 1] === order[0]) {
    [order[0], order[1]] = [order[1], order[0]];
  }

  return order;
}

function todayIndex() {
  const total = memes.length;
  const day = dayNumber();

  if (total < 2) return 0;

  if (CFG.ORDER === "alfabetico" || total === 2) {
    return day % total;
  }

  return orderFor(total, Math.floor(day / total))[day % total];
}

function resetAudio() {
  audio.pause();
  audio.removeAttribute("src");
  playBtn.textContent = "▶ ASCOLTA";
  seek.value = 0;
  timeEl.textContent = "0:00 / 0:00";
  player.classList.remove("playing");
}

async function fetchDriveFile(fileId, label) {
  const response = await fetch(media(fileId), { headers: authHeaders() });

  if (!response.ok) {
    throw new Error(`${label} non accessibile: ${response.status}`);
  }

  return response.blob();
}

async function show(index) {
  if (!memes.length) return;

  const meme = memes[index];

  resetAudio();

  const isWide = mediaWidth > mediaHeight;
  const isTall = mediaHeight > mediaWidth;

  stage.classList.add(isWide ? "dm-wide" : "dm-tall");
  stage.classList.remove("dm-wide", "dm-tall");
  stage.innerHTML = "";

  try {
    if (meme.vid) {
      const video = document.createElement("video");
      video.controls = true;
      video.playsInline = true;
      video.preload = "metadata";

      const blob = await fetchDriveFile(meme.vid.id, "Video");
      video.src = URL.createObjectURL(blob);
      stage.appendChild(video);
    }

    if (meme.img) {
  const image = new Image();
  image.alt = meme.key;

  const blob = await fetchDriveFile(meme.img.id, "Immagine");
  const objectUrl = URL.createObjectURL(blob);

  image.onload = () => {
    const isWide = image.naturalWidth > image.naturalHeight;
    const isTall = image.naturalHeight > image.naturalWidth;

    stage.classList.remove("dm-wide", "dm-tall");
    stage.classList.add(isWide ? "dm-wide" : "dm-tall");

    image.src = objectUrl;
    stage.appendChild(image);
  };

  image.onerror = () => {
    stage.classList.remove("dm-wide", "dm-tall");
    image.src = objectUrl;
    stage.appendChild(image);
  };

  image.src = objectUrl;
}

  const isWide = mediaWidth > mediaHeight;
  const isTall = mediaHeight > mediaWidth;

    stage.classList.add(isWide ? "dm-wide" : "dm-tall");
    stage.classList.add(isWide ? "dm-wide" : "dm-tall");

    if (meme.vid) {
  const video = document.createElement("video");
  video.controls = true;
  video.playsInline = true;
  video.preload = "metadata";

  const blob = await fetchDriveFile(meme.vid.id, "Video");
  const objectUrl = URL.createObjectURL(blob);

  video.onloadedmetadata = () => {
    const isWide = video.videoWidth > video.videoHeight;
    const isTall = video.videoHeight > video.videoWidth;

    stage.classList.remove("dm-wide", "dm-tall");
    stage.classList.add(isWide ? "dm-wide" : "dm-tall");

    video.src = objectUrl;
    stage.appendChild(video);
  };

  video.onerror = () => {
    stage.classList.remove("dm-wide", "dm-tall");
    video.src = objectUrl;
    stage.appendChild(video);
  };

  video.src = objectUrl;
}

    nameEl.textContent = [meme.vid, meme.img, meme.aud]
      .filter(Boolean)
      .map(file => file.name)
      .join(" + ");

    desc.textContent =
      meme.img?.description ||
      meme.vid?.description ||
      meme.aud?.description ||
      "";

    if (meme.txt) {
      const response = await fetch(media(meme.txt.id), {
        headers: authHeaders()
      });

      if (response.ok) {
        desc.textContent = (await response.text()).trim();
      }
    }
  } catch (error) {
    console.error(error);
    msg(
      "Non riesco a mostrare questo meme.<br><small>" +
      error.message +
      "</small>"
    );
  }
}

playBtn.addEventListener("click", () => {
  if (audio.paused) {
    audio.play().catch(() => {
      timeEl.textContent = "audio non riproducibile";
    });
  } else {
    audio.pause();
  }
});

audio.addEventListener("loadedmetadata", () => {
  timeEl.textContent = `0:00 / ${fmtTime(audio.duration)}`;
});

audio.addEventListener("timeupdate", () => {
  if (!audio.duration) return;

  if (!seeking) {
    seek.value = (audio.currentTime / audio.duration) * 100;
  }

  timeEl.textContent =
    `${fmtTime(audio.currentTime)} / ${fmtTime(audio.duration)}`;
});

seek.addEventListener("pointerdown", () => {
  seeking = true;
});

seek.addEventListener("input", () => {
  if (audio.duration) {
    audio.currentTime = (Number(seek.value) / 100) * audio.duration;
  }
});

seek.addEventListener("pointerup", () => {
  seeking = false;
});

vol.addEventListener("input", () => {
  audio.volume = Number(vol.value);
});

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

function fmtTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";

  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60);

  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

$("dmChangeAccount").addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  accessToken = "";
  tokenClient = null;

  requestAccess({ prompt: "select_account" })
    .then(() => location.reload())
    .catch((error) => {
      msg(
        "Non sono riuscita a cambiare account.<br><small>" +
        error.message +
        "</small>"
      );
    });
});

(async function init() {
  $("dmDate").textContent = new Date().toLocaleDateString("it-IT", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });

  if (!CFG.CLIENT_ID || !CFG.FOLDER_ID) {
    msg(
      "Configurazione incompleta.<br>Aggiungi <b>CLIENT_ID</b> e <b>FOLDER_ID</b> in config.js."
    );
    return;
  }

  try {
    const hasSavedAccess = loadSavedAuth();

    if (hasSavedAccess) {
      try {
        const files = await listFiles();
        memes = group(files);

        if (memes.length) {
          await show(todayIndex());
          return;
        }

        msg("Nessun meme riconosciuto nella cartella.");
        return;
      } catch (error) {
        console.error(error);
        localStorage.removeItem(STORAGE_KEY);
      }
    }

    await requestAccess({ prompt: "" });

    const files = await listFiles();
    memes = group(files);

    console.log("File trovati:", files.length);
    console.log("Meme riconosciuti:", memes.length);

    if (!memes.length) {
      msg(
        "Nessun meme riconosciuto.<br>Controlla che le foto, i video o gli audio siano direttamente nella cartella Drive."
      );
      return;
    }

    await show(todayIndex());
  } catch (error) {
    console.error(error);
    msg(
      "Accesso a Drive non riuscito.<br><small>" +
      error.message +
      "</small>"
    );
  }
})();