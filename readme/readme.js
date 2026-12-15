// READ-ME.EXE: icona in basso a sinistra con il tutorial e gli strumenti del sito.
// Pagine: tutorial, novità, impostazioni, PIN diario, scrivimi, backup.
// Si configura da site-config.js (window.SITE) e usa extras/extras.js (window.SS).
// File condiviso da tutti i siti: per toglierlo basta cancellare readme/ e le righe in index.html.
(() => {
  const SS = window.SS || null;
  const SITE = window.SITE || {};
  const SEEN_KEY = "rm_seen_v1";
  const BACKUP_KEY = "rm_last_backup_v1";
  const APP_ID = "soft-signal-backup";
  const PREFIXES = (SITE.storagePrefixes && SITE.storagePrefixes.length ? SITE.storagePrefixes : ["nfc_"]).slice();
  const EXTRA_KEYS = ["rm_settings_v1"];
  const DB_NAMES = SITE.dbNames || [];
  // BACKUP TOTALE: salva TUTTE le chiavi del sito, tranne quelle tecniche qui sotto.
  // Cosi' una sezione nuova (con qualsiasi nome di chiave) finisce nel backup senza toccare la config.
  const SKIP = [/^g_state$/, /^_grecaptcha/, /^rm_seen/, /^firebase:/, /^loglevel/];
  const mine = (k) => EXTRA_KEYS.includes(k) || PREFIXES.some((p) => k.startsWith(p)) || !SKIP.some((r) => r.test(k));

  const ua = navigator.userAgent || "";
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;

  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const has = (id) => !!document.getElementById(id);
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const mb = (n) => (n / 1048576).toFixed(1);

  /* ================= BACKUP ================= */
  const openExisting = (name) => new Promise((res, rej) => {
    const r = indexedDB.open(name);
    r.onupgradeneeded = () => { try { r.transaction.abort(); } catch {} };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.onblocked = () => rej(new Error("blocked"));
  });

  // in import: se il database non esiste ancora (telefono nuovo) lo crea con gli stessi "scaffali" del backup
  const openOrCreate = (name, metas) => new Promise((res, rej) => {
    const r = indexedDB.open(name);
    r.onupgradeneeded = () => {
      const db = r.result;
      for (const m of metas) {
        if (db.objectStoreNames.contains(m.store)) continue;
        const opt = { autoIncrement: !!m.ai };
        if (m.kp !== null && m.kp !== undefined) opt.keyPath = m.kp;
        db.createObjectStore(m.store, opt);
      }
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.onblocked = () => rej(new Error("blocked"));
  });

  async function dbNames() {
    const out = new Set(DB_NAMES);
    try {
      if (window.indexedDB && indexedDB.databases) {
        for (const d of await indexedDB.databases()) if (d.name) out.add(d.name);
      }
    } catch {}
    if (!out.size) out.add("nfc_blobs_v1");
    return [...out];
  }
  const okDb = (n) => !!n;

  const toDataUrl = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });

  async function ser(v) {
    if (v instanceof Blob) return { __blob: await toDataUrl(v), type: v.type || "", name: v.name || null };
    if (v instanceof Date) return { __date: v.toISOString() };
    if (Array.isArray(v)) { const a = []; for (const x of v) a.push(await ser(x)); return a; }
    if (v && typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype) { const o = {}; for (const k of Object.keys(v)) o[k] = await ser(v[k]); return o; }
    return v;
  }
  async function deser(v) {
    if (Array.isArray(v)) { const a = []; for (const x of v) a.push(await deser(x)); return a; }
    if (v && typeof v === "object") {
      if (typeof v.__blob === "string") { const b = await (await fetch(v.__blob)).blob(); return new Blob([b], { type: v.type || b.type }); }
      if (typeof v.__date === "string") return new Date(v.__date);
      const o = {}; for (const k of Object.keys(v)) o[k] = await deser(v[k]); return o;
    }
    return v;
  }
  const readStore = (db, name) => new Promise((res, rej) => {
    const tx = db.transaction(name, "readonly"), s = tx.objectStore(name);
    const kq = s.getAllKeys(), vq = s.getAll();
    tx.oncomplete = () => res({ kp: s.keyPath, ai: s.autoIncrement, keys: kq.result, vals: vq.result });
    tx.onerror = tx.onabort = () => rej(tx.error);
  });

  async function buildBackup(progress) {
    const ls = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && mine(k)) ls[k] = localStorage.getItem(k); }
    const parts = [`{"app":${JSON.stringify(APP_ID)},"site":${JSON.stringify(SITE.id || "")},"v":2,"created":${JSON.stringify(new Date().toISOString())},"title":${JSON.stringify(document.title)},"ls":${JSON.stringify(ls)},"idb":[`];
    let firstDb = true, files = 0;
    for (const name of await dbNames()) {
      let db; try { db = await openExisting(name); } catch { continue; }
      parts.push((firstDb ? "" : ",") + `{"name":${JSON.stringify(name)},"stores":[`); firstDb = false;
      let firstSt = true;
      for (const sn of [...db.objectStoreNames]) {
        const info = await readStore(db, sn);
        parts.push((firstSt ? "" : ",") + `{"store":${JSON.stringify(sn)},"kp":${JSON.stringify(info.kp)},"ai":${info.ai ? "true" : "false"},"items":[`); firstSt = false;
        for (let i = 0; i < info.vals.length; i++) { parts.push((i ? "," : "") + JSON.stringify([info.keys[i], await ser(info.vals[i])])); files++; if (progress) progress(files); }
        parts.push("]}");
      }
      parts.push("]}"); db.close();
    }
    parts.push("]}");
    return { blob: new Blob(parts, { type: "application/json" }), files, texts: Object.keys(ls).length, keys: Object.keys(ls).filter((k) => !/^rm_/.test(k)) };
  }

  async function saveFile(blob, name) {
    const file = new File([blob], name, { type: "application/json" });
    const touch = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    if (touch && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: name }); return true; } catch (e) { if (e && e.name === "AbortError") return false; }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return true;
  }
  async function readBackup(file) {
    const data = JSON.parse(await file.text());
    if (!data || data.app !== APP_ID || typeof data.ls !== "object") throw new Error("file non valido");
    if (data.site && SITE.id && data.site !== SITE.id) throw new Error("altro sito");
    return data;
  }
  async function applyBackup(data) {
    for (const [k, v] of Object.entries(data.ls || {})) if (mine(k) && typeof v === "string") lsSet(k, v);
    for (const d of data.idb || []) {
      if (!d || !okDb(d.name)) continue;
      let db; try { db = await openOrCreate(d.name, d.stores || []); } catch { continue; }
      for (const s of d.stores || []) {
        if (!db.objectStoreNames.contains(s.store)) continue;
        const vals = [];
        for (const [k, v] of s.items || []) vals.push([k, await deser(v)]);
        await new Promise((res, rej) => {
          const tx = db.transaction(s.store, "readwrite"), os = tx.objectStore(s.store);
          for (const [k, v] of vals) { if (os.keyPath !== null) os.put(v); else os.put(v, k); }
          tx.oncomplete = res; tx.onerror = tx.onabort = () => rej(tx.error);
        });
      }
      db.close();
    }
  }
  const fmtDate = (iso) => { try { return new Date(iso).toLocaleString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }); } catch { return ""; } };
  const slug = (s) => (s || "sito").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

  function initBackup(root) {
    const box = el("div", "rm-actions");
    const exp = el("button", "rm-btn rm-accent rm-wide", "⬇ EXPORT BACKUP"); exp.type = "button";
    const imp = el("button", "rm-btn rm-wide", "⬆ IMPORT BACKUP"); imp.type = "button";
    const ok = el("button", "rm-btn rm-next rm-wide", "✓ CONFIRM: OVERWRITE DATA"); ok.type = "button"; ok.hidden = true;
    const file = el("input"); file.type = "file"; file.accept = ".json,application/json"; file.hidden = true;
    const st = el("p", "rm-status"); st.setAttribute("role", "status");
    const last = lsGet(BACKUP_KEY);
    st.textContent = last ? `last backup: ${fmtDate(last)}` : "no backup made yet.";
    box.append(exp, imp, ok, file, st); root.append(box);
    let pending = null, busy = false;

    exp.addEventListener("click", async () => {
      if (busy) return; busy = true; exp.disabled = true; ok.hidden = true; pending = null;
      try {
        st.textContent = "preparing backup...";
        const { blob, files, texts, keys } = await buildBackup((n) => { st.textContent = `preparing backup... (${n} file)`; });
        const name = `backup-${slug(SITE.id || document.title)}-${new Date().toISOString().slice(0, 10)}.json`;
        const saved = await saveFile(blob, name);
        if (saved) { lsSet(BACKUP_KEY, new Date().toISOString()); st.textContent = `fatto ✓ ${texts} dati + ${files} file (${mb(blob.size)} MB). conservalo in un posto sicuro. salvati: ${keys.map((k) => k.replace(/_v\d+$/, "")).join(", ") || "niente"}`; }
        else st.textContent = "save cancelled.";
      } catch (e) { st.textContent = "couldn't create the backup (file too large or out of storage)."; }
      busy = false; exp.disabled = false;
    });
    imp.addEventListener("click", () => { ok.hidden = true; pending = null; file.value = ""; file.click(); });
    file.addEventListener("change", async () => {
      const f = file.files && file.files[0]; if (!f) return;
      try {
        st.textContent = "reading file...";
        pending = await readBackup(f);
        st.textContent = `backup del ${fmtDate(pending.created)}. attenzione: i dati di questo dispositivo con lo stesso nome verranno sovrascritti.`;
        ok.hidden = false;
      } catch (e) { pending = null; ok.hidden = true; st.textContent = e && e.message === "altro sito" ? "this backup is from another site." : "this file is not a valid backup for this site."; }
    });
    ok.addEventListener("click", async () => {
      if (!pending || busy) return; busy = true; ok.disabled = true;
      try { st.textContent = "importing..."; await applyBackup(pending); st.textContent = "done ✓ reloading..."; setTimeout(() => location.reload(), 1200); }
      catch { st.textContent = "import failed. current data may be only partly updated: try again."; ok.disabled = false; busy = false; }
    });
  }

  /* ================= PAGINE EXTRA (impostazioni, scrivimi) ================= */
  const seg = (opts, current, onChange) => {
    const w = el("div", "rm-seg");
    opts.forEach((o) => {
      const b = el("button", "rm-btn" + (o === current ? " on" : ""), o); b.type = "button"; b.setAttribute("aria-pressed", o === current ? "true" : "false");
      b.addEventListener("click", () => { [...w.children].forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); onChange(o); });
      w.append(b);
    });
    return w;
  };
  const toggle = (val, onChange) => {
    const b = el("button", "rm-btn" + (val ? " on" : ""), val ? "ON" : "OFF"); b.type = "button"; b.setAttribute("aria-pressed", val ? "true" : "false");
    b.addEventListener("click", () => { val = !val; b.classList.toggle("on", val); b.textContent = val ? "ON" : "OFF"; b.setAttribute("aria-pressed", val ? "true" : "false"); onChange(val); });
    return b;
  };
  const row = (label, ctl) => { const r = el("div", "rm-row"); r.append(el("span", "", label), ctl); return r; };

  function initSettings(root) {
    const S = SS.settings.get();
    const box = el("div", "rm-set");
    box.append(row("theme", seg(SS.settings.themes, S.theme, (v) => SS.settings.set("theme", v))));
    box.append(row("text", seg(SS.settings.sizes, S.size, (v) => SS.settings.set("size", v))));
    box.append(row("fewer animations", toggle(S.calm, (v) => SS.settings.set("calm", v))));
    box.append(row("sounds & haptics", toggle(S.sound, (v) => SS.settings.set("sound", v))));
    root.append(box);
  }

  function initContact(root) {
    const c = SS.contact.cfg(), box = el("div", "rm-actions");
    const ta = el("textarea", "rm-input"); ta.placeholder = "write a message (or pick a quick one)"; ta.maxLength = 500;
    const st = el("p", "rm-status"); st.setAttribute("role", "status");
    const presets = (c.presets && c.presets.length ? c.presets : []);
    presets.forEach((p) => { const b = el("button", "rm-btn rm-wide", esc(p)); b.type = "button"; b.addEventListener("click", () => { ta.value = p; }); box.append(b); });
    box.append(ta);
    const send = (kind) => {
      const text = ta.value.trim();
      if (!text) { st.className = "rm-status rm-err"; st.textContent = "write or pick a message."; return; }
      if (kind === "wa") { window.open(SS.contact.waUrl(text), "_blank", "noopener"); st.textContent = ""; return; }
      const done = () => { st.className = "rm-status rm-ok"; st.textContent = "message copied: paste it in the chat ✓"; window.open(SS.contact.tgUrl(), "_blank", "noopener"); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done); else done();
    };
    if (SS.contact.hasWa()) { const b = el("button", "rm-btn rm-accent rm-wide", "SEND ON WHATSAPP"); b.type = "button"; b.addEventListener("click", () => send("wa")); box.append(b); }
    if (SS.contact.hasTg()) { const b = el("button", "rm-btn rm-wide", "OPEN TELEGRAM"); b.type = "button"; b.addEventListener("click", () => send("tg")); box.append(b); }
    box.append(st); root.append(box);
  }

  /* ================= PAGINE ================= */
  const installHtml = () => {
    if (standalone) return `<p>✓ you're already using the site as an app — nice!</p><p class="rm-note">if you switch phones, remember to make a backup (dedicated page).</p>`;
    const ios = `<p><b>iPhone / iPad (Safari)</b></p><ol><li>open the site in <b>Safari</b> (not inside another app).</li><li>tap <b>Share</b> (square with upward arrow: bottom on iPhone, top-right on iPad).</li><li>scroll and tap <b>Add to Home Screen</b>.</li><li>tap <b>Add</b>. the icon appears with your apps.</li></ol>`;
    const and = `<p><b>Android (Chrome)</b></p><ol><li>open the site in <b>Chrome</b>.</li><li>tap the <b>three dots</b> top-right.</li><li>choose <b>Install app</b> (or <b>Add to Home Screen</b>) and confirm.</li></ol>`;
    return `<p>so the site opens fullscreen like an app, with its own Home Screen icon.</p>` + (isAndroid ? and + ios : ios + and)
      + `<p class="rm-note">on iPhone/iPad this is the real protection against the browser clearing saved data. after installing, always open from that icon — and keep using backup as a safety net.</p>`;
  };
  const newsHtml = () => {
    const list = SS ? SS.news.entries(3) : [];
    if (!list.length) return "<p>no news for now.</p>";
    return list.map((c) => `<div class="rm-news"><b class="v">v${esc(c.v)}${c.date ? " · " + esc(c.date) : ""}</b><ul>${(c.items || []).map((i) => `<li>${esc(i)}</li>`).join("")}</ul></div>`).join("");
  };

  function buildPages() {
    const P = [];
    const unseen = SS && SS.news.unseen();
    if (unseen) P.push({ id: "news", t: "🆕 news", h: newsHtml, on: () => { SS.news.markSeen(); paintBadge(); } });
    P.push(
      { id: "welcome", t: "★ welcome", h: () => `<p>this is your space: music, photos, mini-games, a private diary, a style wishlist, and a few handy tools.</p><p>everything you write, add, or check stays saved <b>on your device</b>: it doesn't go online and won't move by itself to another phone. if you switch phones or clear browser data you lose it — that's why there's <b>💾 backup</b>.</p><p>this tutorial takes about a minute: use <b>NEXT</b> / <b>BACK</b> below. reopen anytime from the <b>read-me.exe</b> icon.</p>` },
      { id: "move", t: "☰ how to move around", h: () => `<ul><li>tabs at the top: <span class="rm-tag">MP3</span> <span class="rm-tag">MEMORIES</span> <span class="rm-tag">GAMES</span> <span class="rm-tag">DIARY</span> <span class="rm-tag">BOX</span></li><li>the <b>CHANNEL</b> bar under the title shows the track: tap it to play/pause.</li><li>on the left, above read-me.exe, the <b>★</b> button opens Home, Habits, and Countdown.</li>` + (has("styleFab") ? `<li>the <b>✦ STYLE</b> button opens your clothing wishlist.</li>` : "") + `<li>hearts ♥ appear when you tap (you can turn them off in <b>⚙ settings</b>).</li><li><b>+</b> buttons open add panels, and close with + again.</li><li>the read-me.exe icon hides while you scroll and returns when you stop.</li></ul>` },
      { id: "star", t: "★ Aura, Habits, Countdown", h: () => `<p>the <b>★</b> button opens three extra tools:</p><ul><li><b>(◕‿◕) aura</b>: dashboard with greeting, today's mood, habits, next countdown, open todos, latest diary note, and now playing. jump to other sections from here.</li><li><b>(•̀ᴗ•́)و habits</b>: habit tracker. add your own or pick suggestions (water, reading, sport, skincare…). check them off daily and watch your <b>streak</b>.</li><li><b>(｀・ω・´) countdown</b>: important dates (birthday, trip, exam…). see how many days are left. free title or quick suggestion.</li></ul><p class="rm-note">these are included in the 💾 backup too.</p>` },
      { id: "mp3", t: "♫ MP3 & MEMORIES", h: () => `<p><b>MP3</b>: pick a track from the list, use PREV / PLAY / NEXT and the seek bar. with <b>+</b> add your own mp3 with title and cover (GIF works too).</p><p><b>MEMORIES</b>: photo galleries. tap one for fullscreen, swipe or use arrows. with <b>+</b> create a new one; inside a gallery, <b>+</b> edits it, adds photos, or links a song.</p>` },
      { id: "games", t: "XD GAMES", h: () => `<p>pick a game with the buttons in the <span class="rm-tag">GAMES</span> tab.</p><ul><li><b>pac-man</b>: press PLAY, move with arrows, buttons, or swipe.</li><li><b>bubbles</b>: tap or drag on the bubble wrap. stress relief.</li><li>other games are played by touching the screen directly.</li></ul>` },
      { id: "diary", t: "✎ DIARY", h: () => `<ul><li>at the top you see <b>stats</b>: notes, words, favorites, and writing streak.</li><li>pick a <b>mood</b>, optional title, optional <b>tags</b>, and write. press <b>save note</b>.</li><li>stuck? press <b>✦ prompt</b>.</li><li>puoi cercare, filtrare le <b>★ preferite</b> e usare <b>👁 privacy</b> per sfocare il text se qualcuno guarda.</li><li><b>on this day</b> shows notes from the same day/month in past years.</li><li><b>esporta .txt</b> scarica tutto il diario come file di text.</li><li>you can lock the diary with a <b>PIN</b> from settings.</li></ul>` },
      { id: "box1", t: "✉ BOX: todo, places & sites", h: () => `<p>the <b>BOX</b> tab has 4 sections: <span class="rm-tag">TODO</span> <span class="rm-tag">LUOGHI</span> <span class="rm-tag">SITES</span> <span class="rm-tag">SUONERIE</span></p><p><b>TODO</b>: notes and tasks in one list. with <b>+</b> add a task, with date/time if you want. <b>export calendar</b> makes an .ics file for Notion or Google Calendar.</p><p><b>PLACES</b>: maps with spots to visit.</p><p><b>SITES</b>: your favorite links. with <b>+</b> add name and URL; icon can be the site favicon, an emoji, or your image. tap a card to open it.</p>` },
      { id: "suonerie", t: "♪ BOX: ringtones", h: () => `<ol><li>press <b>CHOOSE AUDIO</b> (video works too).</li><li>drag the selection on the waveform or use the <b>start</b> and <b>length</b> sliders (max 29 seconds).</li><li>press <b>PREVIEW</b> to listen, then <b>MAKE RINGTONE</b>.</li><li>on iPhone use <b>SAVE TO IPHONE</b> and follow the steps (GarageBand → Share → Ringtone).</li></ol><p>you can use audio you already have (mp3, m4a, wav), voice notes, or a video you shot. if the format fails, use <b>CONVERT AUDIO</b> and try again.</p>` },
      { id: "install", t: "📲 on the Home Screen", h: installHtml }
    );
    if (has("styleFab")) {
      const at = P.findIndex((x) => x.id === "install");
      P.splice(at, 0, { id: "style", t: "✦ STYLE", h: () => `<p>il bottone <b>✦ STYLE</b> apre la tua <b>wishlist</b>: i capi che vorresti.</p><ul><li>col <b>+</b> aggiungi un capo: nome, costo, negozio, perché lo vuoi, descrizione e una foto.</li><li>la foto è sempre un <b>quadrato</b>: quando premi SALVA si apre il ritaglio, trascini la foto e ingrandisci con lo slider.</li><li>tocca un capo per aprire la scheda: la foto sta sotto le info (a destra su iPad). <b>✂ RITAGLIA</b> la rifà, <b>ELIMINA</b> toglie il capo, <b>← INDIETRO</b> torna alla lista.</li></ul><p class="rm-note">anche la wishlist finisce nel 💾 backup.</p>` });
    }
    if (SS) {
      P.push(
        { id: "settings", t: "⚙ settings", h: () => `<p>cambia l'aspetto del sito: <b>theme</b> (classic, night, contrast), <b>text</b> (small, normal, large), <b>fewer animations</b> e <b>sounds & haptics</b>.</p><p class="rm-note">applies only on this device, and is included in the backup.</p>`, init: initSettings },
        { id: "update", t: "🔄 if it won't update", h: () => `<p>if after an update you still see the old version (especially on iPhone/iPad):</p><ol><li>fully close the site or the Home Screen app (swipe up from the app switcher).</li><li>reopen it, wait a few seconds, and close it again.</li><li>open it again — you should have the new version.</li></ol><p class="rm-note">the red dot on read-me.exe means there's news. always make a 💾 backup before clearing site data.</p>` }
      );
      if (SS.contact.any()) P.push({ id: "contact", t: "✉ message me", h: () => `<p>${esc((SS.contact.cfg().intro) || "vuoi dirmi qualcosa? scegli un messaggio o scrivine uno.")}</p>`, init: initContact });
    }
    P.push({ id: "backup", t: "💾 backup", h: () => `<p>your data lives only on this device. backup makes a file to keep safe (iCloud, Drive, or send it to yourself) — needed if you switch phones or the browser clears data.</p><p><b>export</b> saves everything on the site: diary, todos, sites, style wishlist, galleries, added tracks and photos, settings and PIN. after export it lists what was saved so you can check. <b>import</b> restores data and overwrites what's currently here.</p><p class="rm-note">back up from the same place you use the site: on iPhone/iPad, Safari and the Home Screen icon have separate data. lots of photos/mp3 can make a large file.</p>`, init: initBackup });
    if (!unseen && SS && (SITE.changelog || []).length) P.push({ id: "news", t: "🆕 news", h: newsHtml, on: () => { SS.news.markSeen(); paintBadge(); } });
    return P;
  }

  /* ================= UI ================= */
  let PAGES = [], page = 0;
  const icon = el("button", "rm-icon");
  icon.type = "button"; icon.setAttribute("aria-label", "Open read-me.exe");
  const iconImg = el("span", "rm-icon-img", "📄");
  const badge = el("span", "rm-badge"); badge.hidden = true; badge.setAttribute("aria-hidden", "true");
  iconImg.append(badge);
  icon.append(iconImg, el("span", "rm-icon-label", "read-me.exe"));
  function paintBadge() { badge.hidden = !(SS && SS.news.unseen()); }

  const overlay = el("div", "rm-overlay");
  overlay.hidden = true; overlay.setAttribute("role", "dialog"); overlay.setAttribute("aria-modal", "true"); overlay.setAttribute("aria-label", "read-me.exe");
  const win = el("div", "rm-win");
  const head = el("div", "rm-head");
  head.append(el("span", "rm-title", "◈ READ-ME.EXE"));
  const headBtns = el("div", "rm-head-btns");
  const mkHead = (txt, label) => { const b = el("button", "rm-close", txt); b.type = "button"; b.setAttribute("aria-label", label); return b; };
  const setBtn = mkHead("⚙", "Settings"), bkBtn = mkHead("💾", "Backup"), closeBtn = mkHead("✕", "Close");
  headBtns.append(setBtn, bkBtn, closeBtn); head.append(headBtns);
  const body = el("div", "rm-body"), dots = el("div", "rm-dots"), foot = el("div", "rm-foot");
  const prev = el("button", "rm-btn", "◀ BACK"); prev.type = "button";
  const count = el("span", "rm-count");
  const next = el("button", "rm-btn rm-next", "NEXT ▶"); next.type = "button";
  foot.append(prev, count, next);
  win.append(head, el("div", "rm-strip"), body, dots, foot); overlay.append(win);

  function show(i) {
    page = Math.max(0, Math.min(PAGES.length - 1, i));
    const p = PAGES[page];
    body.innerHTML = "<h2></h2>" + p.h();
    body.firstChild.textContent = p.t;
    if (p.init) p.init(body);
    if (p.on) p.on();
    body.scrollTop = 0;
    count.textContent = `${page + 1}/${PAGES.length}`;
    prev.disabled = page === 0;
    next.textContent = page === PAGES.length - 1 ? "DONE ✓" : "NEXT ▶";
    [...dots.children].forEach((d, k) => d.classList.toggle("on", k === page));
  }
  const goTo = (id) => { const i = PAGES.findIndex((p) => p.id === id); if (i >= 0) show(i); };

  // mentre il read-me è aperto, nasconde i tasti DAILY MEME e STYLE
  document.head.append(el("style", "", "body.rm-open #dmFab,body.rm-open #styleFab,body.rm-open #dailyMemeBtn,body.rm-open #starMenu{display:none!important}"));

  function open(id) {
    PAGES = buildPages();
    dots.innerHTML = "";
    PAGES.forEach((_, i) => { const d = el("button", "rm-dot"); d.type = "button"; d.setAttribute("aria-label", "Page " + (i + 1)); d.addEventListener("click", () => show(i)); dots.append(d); });
    overlay.hidden = false; document.body.classList.add("rm-open");
    if (id) goTo(id); else show(0);
    closeBtn.focus();
  }
  function close() { overlay.hidden = true; document.body.classList.remove("rm-open"); icon.focus(); paintBadge(); }

  icon.addEventListener("click", () => open());
  setBtn.addEventListener("click", () => goTo("settings"));
  bkBtn.addEventListener("click", () => goTo("backup"));
  closeBtn.addEventListener("click", close);
  prev.addEventListener("click", () => show(page - 1));
  next.addEventListener("click", () => (page === PAGES.length - 1 ? close() : show(page + 1)));
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
  document.addEventListener("keydown", (e) => {
    if (overlay.hidden) return;
    const t = e.target && e.target.tagName;
    if (e.key === "Escape") close();
    else if (t !== "INPUT" && t !== "TEXTAREA" && e.key === "ArrowRight") next.click();
    else if (t !== "INPUT" && t !== "TEXTAREA" && e.key === "ArrowLeft") prev.click();
  });

  // l'icona si nasconde mentre scorri e torna quando ti fermi
  let awayT;
  window.addEventListener("scroll", () => { icon.classList.add("rm-away"); clearTimeout(awayT); awayT = setTimeout(() => icon.classList.remove("rm-away"), 700); }, { passive: true });

  document.body.append(icon, overlay);
  paintBadge();

  // prima volta: si apre da sola dopo codice d'accesso + intro (una volta sola)
  function autoOpen() {
    if (lsGet(SEEN_KEY) === "1") return;
    let tries = 0;
    const t = setInterval(() => {
      tries++;
      if (!document.querySelector(".boot") || tries > 40) {
        clearInterval(t);
        setTimeout(() => {
          if (!overlay.hidden || lsGet(SEEN_KEY) === "1") return;
          lsSet(SEEN_KEY, "1");
          if (SS) SS.news.markSeen();
          open();
        }, 500);
      }
    }, 300);
  }
  const lock = document.getElementById("lockScreen");
  if (!lock || lock.classList.contains("unlocked")) setTimeout(autoOpen, 800);
  else new MutationObserver((_, ob) => { if (!lock.classList.contains("unlocked")) return; ob.disconnect(); setTimeout(autoOpen, 600); }).observe(lock, { attributes: true, attributeFilter: ["class"] });
})();
