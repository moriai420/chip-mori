// READ-ME.EXE: icona in basso a sinistra che apre un mini tutorial, novita', impostazioni, scrivimi, offline e backup.
// - si nasconde mentre scorri la pagina
// - si apre da sola la prima volta (dopo codice + intro)
// - mostra un pallino quando c'e' una nuova versione in SITE.changelog
// - ha il backup: esporta / importa (localStorage + file salvati in IndexedDB)
(() => {
  const CFG = window.SITE || {};
  const SID = CFG.id || "mori";
  const SEEN_KEY = `rm_${SID}_seen_v1`;
  const BACKUP_KEY = `rm_${SID}_last_backup_v1`;
  const APP_ID = "soft-signal-backup";

  const prefixes = Array.isArray(CFG.storagePrefixes) && CFG.storagePrefixes.length
    ? [...new Set([...CFG.storagePrefixes, `${SID}_`, "nfc_"])]
    : [`${SID}_`, "nfc_"];

  const dbWhitelist = new Set([
    ...(Array.isArray(CFG.dbNames) ? CFG.dbNames : []),
    `${SID}_blobs_v1`,
    "nfc_blobs_v1"
  ]);
  const DB_OK = /nfc|mori|diar|foto|blob/i;

  const ua = navigator.userAgent || "";
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;

  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const has = (id) => !!document.getElementById(id);
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const matchesPrefix = (key) => prefixes.some((p) => key.startsWith(p));

  /* ================= NOVITA' & STATO ================= */
  const currentVersion = Number(CFG.version || 1);
  const seenVersionKey = `rm_${SID}_seen_ver`;
  const getSeenVersion = () => Number(lsGet(seenVersionKey) || 0);
  const hasUpdates = () => Array.isArray(CFG.changelog) && CFG.changelog.length > 0 && currentVersion > getSeenVersion();
  const markUpdatesSeen = () => {
    lsSet(seenVersionKey, String(currentVersion));
    updateBadge();
  };

  /* ================= BACKUP ================= */
  const openExisting = (name) => new Promise((res, rej) => {
    const r = indexedDB.open(name);
    r.onupgradeneeded = () => { try { r.transaction.abort(); } catch {} };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.onblocked = () => rej(new Error("blocked"));
  });

  async function dbNames() {
    const out = new Set(dbWhitelist);
    try {
      if (window.indexedDB && indexedDB.databases) {
        for (const d of await indexedDB.databases()) {
          if (d.name && (dbWhitelist.has(d.name) || DB_OK.test(d.name))) out.add(d.name);
        }
      }
    } catch {}
    return [...out];
  }

  const toDataUrl = (blob) => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(blob);
  });

  async function ser(v) {
    if (v instanceof Blob) return { __blob: await toDataUrl(v), type: v.type || "", name: v.name || null };
    if (v instanceof Date) return { __date: v.toISOString() };
    if (Array.isArray(v)) { const a = []; for (const x of v) a.push(await ser(x)); return a; }
    if (v && typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype) {
      const o = {}; for (const k of Object.keys(v)) o[k] = await ser(v[k]); return o;
    }
    return v;
  }

  async function deser(v) {
    if (Array.isArray(v)) { const a = []; for (const x of v) a.push(await deser(x)); return a; }
    if (v && typeof v === "object") {
      if (typeof v.__blob === "string") {
        const b = await (await fetch(v.__blob)).blob();
        return new Blob([b], { type: v.type || b.type });
      }
      if (typeof v.__date === "string") return new Date(v.__date);
      const o = {}; for (const k of Object.keys(v)) o[k] = await deser(v[k]); return o;
    }
    return v;
  }

  const readStore = (db, name) => new Promise((res, rej) => {
    const tx = db.transaction(name, "readonly");
    const s = tx.objectStore(name);
    const kq = s.getAllKeys(), vq = s.getAll();
    tx.oncomplete = () => res({ kp: s.keyPath, ai: s.autoIncrement, keys: kq.result, vals: vq.result });
    tx.onerror = tx.onabort = () => rej(tx.error);
  });

  async function buildBackup(progress) {
    const ls = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && matchesPrefix(k)) ls[k] = localStorage.getItem(k);
    }
    const parts = [`{"app":${JSON.stringify(APP_ID)},"v":1,"siteId":${JSON.stringify(SID)},"created":${JSON.stringify(new Date().toISOString())},"title":${JSON.stringify(document.title)},"ls":${JSON.stringify(ls)},"idb":[`];
    let firstDb = true, files = 0;
    for (const name of await dbNames()) {
      let db; try { db = await openExisting(name); } catch { continue; }
      parts.push((firstDb ? "" : ",") + `{"name":${JSON.stringify(name)},"stores":[`);
      firstDb = false;
      let firstSt = true;
      for (const sn of [...db.objectStoreNames]) {
        const info = await readStore(db, sn);
        parts.push((firstSt ? "" : ",") + `{"store":${JSON.stringify(sn)},"kp":${JSON.stringify(info.kp)},"ai":${info.ai ? "true" : "false"},"items":[`);
        firstSt = false;
        for (let i = 0; i < info.vals.length; i++) {
          parts.push((i ? "," : "") + JSON.stringify([info.keys[i], await ser(info.vals[i])]));
          files++; if (progress) progress(files);
        }
        parts.push("]}");
      }
      parts.push("]}");
      db.close();
    }
    parts.push("]}");
    return { blob: new Blob(parts, { type: "application/json" }), files, texts: Object.keys(ls).length };
  }

  async function saveFile(blob, name) {
    const file = new File([blob], name, { type: "application/json" });
    const touch = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    if (touch && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: name }); return true; }
      catch (e) { if (e && e.name === "AbortError") return false; }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return true;
  }

  async function readBackup(file) {
    const data = JSON.parse(await file.text());
    if (!data || data.app !== APP_ID || typeof data.ls !== "object") throw new Error("file non valido");
    return data;
  }

  async function applyBackup(data) {
    for (const [k, v] of Object.entries(data.ls || {})) {
      if (matchesPrefix(k) && typeof v === "string") lsSet(k, v);
    }
    for (const d of data.idb || []) {
      if (!d || (!dbWhitelist.has(d.name || "") && !DB_OK.test(d.name || ""))) continue;
      let db; try { db = await openExisting(d.name); } catch { continue; }
      for (const s of d.stores || []) {
        if (!db.objectStoreNames.contains(s.store)) continue;
        const vals = [];
        for (const [k, v] of s.items || []) vals.push([k, await deser(v)]);
        await new Promise((res, rej) => {
          const tx = db.transaction(s.store, "readwrite");
          const os = tx.objectStore(s.store);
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
    const exp = el("button", "rm-btn rm-accent rm-wide", "⬇ ESPORTA BACKUP"); exp.type = "button";
    const imp = el("button", "rm-btn rm-wide", "⬆ IMPORTA BACKUP"); imp.type = "button";
    const ok = el("button", "rm-btn rm-next rm-wide", "✓ CONFERMA: SOVRASCRIVI I DATI"); ok.type = "button"; ok.hidden = true;
    const file = el("input"); file.type = "file"; file.accept = ".json,application/json"; file.hidden = true;
    const st = el("p", "rm-status"); st.setAttribute("role", "status");
    const last = lsGet(BACKUP_KEY);
    st.textContent = last ? `ultimo backup: ${fmtDate(last)}` : "nessun backup fatto finora.";
    box.append(exp, imp, ok, file, st);
    root.append(box);
    let pending = null, busy = false;

    exp.addEventListener("click", async () => {
      if (busy) return; busy = true; exp.disabled = true; ok.hidden = true; pending = null;
      try {
        st.textContent = "preparo il backup...";
        const { blob, files, texts } = await buildBackup((n) => { st.textContent = `preparo il backup... (${n} file)`; });
        const name = `backup-${slug(document.title)}-${new Date().toISOString().slice(0, 10)}.json`;
        const saved = await saveFile(blob, name);
        if (saved) {
          lsSet(BACKUP_KEY, new Date().toISOString());
          st.textContent = `fatto ✓ ${texts} dati + ${files} file (${(blob.size / 1048576).toFixed(1)} MB). conservalo in un posto sicuro.`;
        } else st.textContent = "salvataggio annullato.";
      } catch { st.textContent = "non sono riuscita a fare il backup (file troppo grande o memoria piena)."; }
      busy = false; exp.disabled = false;
    });

    imp.addEventListener("click", () => { ok.hidden = true; pending = null; file.value = ""; file.click(); });

    file.addEventListener("change", async () => {
      const f = file.files && file.files[0]; if (!f) return;
      try {
        st.textContent = "leggo il file...";
        pending = await readBackup(f);
        st.textContent = `backup del ${fmtDate(pending.created)}. attenzione: i dati di questo dispositivo con lo stesso nome verranno sovrascritti.`;
        ok.hidden = false;
      } catch { pending = null; ok.hidden = true; st.textContent = "questo file non è un backup valido di questo sito."; }
    });

    ok.addEventListener("click", async () => {
      if (!pending || busy) return; busy = true; ok.disabled = true;
      try {
        st.textContent = "importo...";
        await applyBackup(pending);
        st.textContent = "fatto ✓ ricarico il sito...";
        setTimeout(() => location.reload(), 1200);
      } catch { st.textContent = "importazione non riuscita. i dati attuali potrebbero essere solo in parte aggiornati: riprova."; ok.disabled = false; busy = false; }
    });
  }

  /* ================= ASPETTO, OFFLINE & SCRIVIMI ================= */
  function initAppearance(root) {
    const ui = window.SS_UI;
    if (!ui) {
      root.append(el("p", "rm-note", "collega app.js per gestire temi, testo grande, animazioni e suoni."));
      return;
    }
    const p = ui.prefs;
    const box = el("div", "rm-actions");

    const themeRow = el("div", "rm-row-btns");
    [
      ["default", "TEMA BASE"],
      ["dark", "NOTTE"],
      ["contrast", "CONTRASTO ALTO"]
    ].forEach(([val, lbl]) => {
      const b = el("button", "rm-btn" + (p.theme === val ? " rm-accent" : ""), lbl);
      b.type = "button";
      b.addEventListener("click", () => {
        ui.setPref({ theme: val });
        show(page);
      });
      themeRow.append(b);
    });

    const bigBtn = el("button", "rm-btn rm-wide" + (p.largeText ? " rm-accent" : ""), p.largeText ? "✓ TESTO GRANDE: ON" : "TESTO GRANDE: OFF");
    bigBtn.type = "button";
    bigBtn.addEventListener("click", () => { ui.setPref({ largeText: !p.largeText }); show(page); });

    const motBtn = el("button", "rm-btn rm-wide" + (p.reduceMotion ? " rm-accent" : ""), p.reduceMotion ? "✓ MENO ANIMAZIONI: ON" : "MENO ANIMAZIONI: OFF");
    motBtn.type = "button";
    motBtn.addEventListener("click", () => { ui.setPref({ reduceMotion: !p.reduceMotion }); show(page); });

    const sndBtn = el("button", "rm-btn rm-wide" + (p.sound ? " rm-accent" : ""), p.sound ? "🔊 SUONI: ON" : "🔇 SUONI: OFF");
    sndBtn.type = "button";
    sndBtn.addEventListener("click", () => {
      ui.setPref({ sound: !p.sound });
      if (p.sound) ui.pop(660);
      show(page);
    });

    box.append(themeRow, bigBtn, motBtn, sndBtn);
    root.append(box);
  }

  function initOffline(root) {
    const ui = window.SS_UI;
    const box = el("div", "rm-actions");
    const btn = el("button", "rm-btn rm-next rm-wide", "⬇ SALVA FOTO E MP3 OFFLINE");
    btn.type = "button";
    const st = el("p", "rm-status");
    st.setAttribute("role", "status");

    btn.addEventListener("click", async () => {
      if (!ui || !ui.cacheOfflineAll) {
        st.textContent = "funzione offline non disponibile.";
        return;
      }
      btn.disabled = true;
      st.textContent = "salvo i file sul dispositivo...";
      try {
        const count = await ui.cacheOfflineAll((done, total) => {
          st.textContent = `salvo sul dispositivo... ${done}/${total}`;
        });
        st.textContent = `fatto ✓ ${count} file pronti anche senza internet.`;
      } catch {
        st.textContent = "impossibile salvare i file offline in questo momento.";
      }
      btn.disabled = false;
    });

    box.append(btn, st);
    root.append(box);
  }

  function initContact(root) {
    const contact = CFG.contact || {};
    const box = el("div", "rm-actions");
    const ta = el("textarea");
    ta.className = "rm-textarea";
    ta.rows = 3;
    ta.value = contact.defaultText || "Ciao! Ti scrivo dal sito ♥";

    const buildLinks = (msg) => {
      const enc = encodeURIComponent(msg.trim() || "Ciao!");
      const wa = (contact.whatsapp || "").replace(/\D/g, "");
      const tg = (contact.telegram || "").replace(/^@/, "");
      return {
        waUrl: wa ? `https://wa.me/${wa}?text=${enc}` : "",
        tgUrl: tg ? `https://t.me/${tg}?text=${enc}` : ""
      };
    };

    const st = el("p", "rm-status");
    const waBtn = el("button", "rm-btn rm-next rm-wide", "💬 APRI WHATSAPP"); waBtn.type = "button";
    const tgBtn = el("button", "rm-btn rm-accent rm-wide", "✈ APRI TELEGRAM"); tgBtn.type = "button";

    const syncButtons = () => {
      const { waUrl, tgUrl } = buildLinks(ta.value);
      waBtn.disabled = !waUrl;
      tgBtn.disabled = !tgUrl;
      if (!waUrl && !tgUrl) {
        st.textContent = "configura contact.whatsapp o contact.telegram in site-config.js per attivare i bottoni.";
      } else {
        st.textContent = "messaggio pronto: aprirà l'app senza passare da alcun server.";
      }
    };

    ta.addEventListener("input", syncButtons);
    waBtn.addEventListener("click", () => {
      const { waUrl } = buildLinks(ta.value);
      if (waUrl) window.open(waUrl, "_blank", "noopener,noreferrer");
    });
    tgBtn.addEventListener("click", () => {
      const { tgUrl } = buildLinks(ta.value);
      if (tgUrl) window.open(tgUrl, "_blank", "noopener,noreferrer");
    });

    box.append(ta, waBtn, tgBtn, st);
    root.append(box);
    syncButtons();
  }

  /* ================= PAGINE ================= */
  const changelogHtml = () => {
    const list = Array.isArray(CFG.changelog) ? CFG.changelog : [];
    if (!list.length) return `<p>nessuna nota di aggiornamento registrata.</p>`;
    return list.map((entry) => {
      const items = (entry.items || []).map((x) => `<li>${x}</li>`).join("");
      return `<p><b>v${entry.v}</b>${entry.date ? ` <span class="rm-note">(${entry.date})</span>` : ""}</p><ul>${items}</ul>`;
    }).join("");
  };

  const installHtml = () => {
    if (standalone) return `<p>✓ stai già usando il sito come app, perfetto!</p><p class="rm-note">se cambi telefono, ricordati di fare un backup (pagina dopo).</p>`;
    const ios = `<p><b>iPhone / iPad (Safari)</b></p>
      <ol>
        <li>apri il sito in <b>Safari</b> (non dentro un'altra app).</li>
        <li>tocca <b>Condividi</b> (il quadrato con la freccia in su: su iPhone è in basso, su iPad in alto a destra).</li>
        <li>scorri e tocca <b>Aggiungi alla schermata Home</b>.</li>
        <li>tocca <b>Aggiungi</b>. l'icona compare tra le tue app.</li>
      </ol>`;
    const and = `<p><b>Android (Chrome)</b></p>
      <ol>
        <li>apri il sito con <b>Chrome</b>.</li>
        <li>tocca i <b>tre puntini</b> in alto a destra.</li>
        <li>scegli <b>Installa app</b> (o <b>Aggiungi a schermata Home</b>) e conferma.</li>
      </ol>`;
    return `<p>così il sito si apre a schermo intero, come un'app, con la sua icona nella schermata Home.</p>`
      + (isAndroid ? and + ios : ios + and)
      + `<p class="rm-note">su iPhone/iPad aiuta anche a non perdere i dati salvati. dopo l'installazione, apri sempre il sito da quell'icona.</p>`;
  };

  const PAGES = [
    { t: "★ benvenuta", h: () =>
      `<p>questo è il tuo spazio: musica, foto, minigiochi, un diario privato e qualche strumento utile.</p>
       <p>tutto quello che scrivi, aggiungi o spunti resta salvato <b>sul tuo dispositivo</b> (non va online). se cambi telefono o cancelli i dati del browser, lo perdi: per questo c'è il <b>💾 backup</b>.</p>
       <p>questo tutorial dura un minuto: usa <b>AVANTI</b> / <b>INDIETRO</b> qui sotto. lo riapri quando vuoi dall'icona <b>read-me.exe</b>.</p>` },
    { t: "✦ novità", h: changelogHtml, onShow: markUpdatesSeen },
    { t: "☰ come ci si muove", h: () =>
      `<ul>
        <li>in alto trovi le schede: <span class="rm-tag">HOME</span> <span class="rm-tag">MP3</span> <span class="rm-tag">MEMORIES</span> <span class="rm-tag">GAMES</span> <span class="rm-tag">DIARY</span> <span class="rm-tag">BOX</span></li>
        <li>la barra <b>CHANNEL</b> sotto il titolo mostra la canzone: toccala per mettere play/pausa.</li>
        <li>ovunque tocchi compaiono dei cuoricini ♥</li>
        <li>i bottoni <b>+</b> aprono i moduli per aggiungere cose (si richiudono col +).</li>
        <li>l'icona read-me.exe si nasconde mentre scorri e torna quando ti fermi.</li>
       </ul>` },
    { t: "♥ HOME", h: () =>
      `<p>la lettera si apre e si chiude col bottone <b>apri / chiudi</b>.</p>`
      + (has("cookieBtn") ? `<p>sotto c'è il <b>biscotto della fortuna</b>: uno nuovo ogni giorno, toccalo per aprirlo 🥠</p>` : "")
      + (has("dmFab") || has("dailyMemePanel") ? `<p>c'è anche il bottone <b>daily meme</b>: ti fa vedere il meme del giorno.</p>` : "") },
    { t: "♫ MP3 e MEMORIES", h: () =>
      `<p><b>MP3</b>: scegli un brano dalla lista, usa PREV / PLAY / NEXT e la barra per spostarti nel pezzo. col <b>+</b> aggiungi un tuo mp3 con titolo e copertina (anche una GIF).</p>
       <p><b>MEMORIES</b>: sono le gallerie foto. tocca una galleria per vederla a schermo intero, scorri con le frecce o con lo swipe. col <b>+</b> ne crei una nuova, e dentro la galleria il <b>+</b> serve a modificarla, aggiungere foto o associare una canzone.</p>` },
    { t: "⚡ GAMES", h: () =>
      `<p>in alto scegli il gioco con i bottoni della scheda <span class="rm-tag">GAMES</span>.</p>
       <ul>
        <li><b>pac-man</b>: premi PLAY, muoviti con le frecce, i pulsanti o lo swipe sullo schermo.</li>
        <li><b>pou / giochi extra</b>: si giocano toccando o usando i comandi a schermo.</li>
       </ul>` },
    { t: "✎ DIARY (PIN privato)", h: () =>
      `<ul>
        <li>il diario ha un <b>PIN separato</b> dal codice d'ingresso: al primo accesso lo imposti tu, e quando esci dalla scheda si blocca di nuovo.</li>
        <li>scegli il <b>mood</b>, scrivi (il titolo è facoltativo) e premi <b>salva nota</b>.</li>
        <li>puoi usare <b>✦ spunto</b>, <b>★ preferite</b>, <b>👁 privacy</b> e <b>esporta .txt</b>.</li>
       </ul>` },
    { t: "✉ BOX: todo, timer, luoghi", h: () =>
      `<p>la scheda <b>BOX</b> ha 4 sezioni: <span class="rm-tag">TODO</span> <span class="rm-tag">TIMER</span> <span class="rm-tag">LUOGHI</span> <span class="rm-tag">SUONERIE</span></p>
       <p><b>TODO</b>: attività e appunti nella stessa lista, con data/ora ed esportazione calendario (.ics / Google Calendar).</p>
       <p><b>TIMER</b> e <b>LUOGHI</b>: sessioni focus e mappe dei posti salvati.</p>` },
    { t: "♪ BOX: suonerie", h: () =>
      `<ol>
        <li>premi <b>SCEGLI UN AUDIO</b> (va bene anche un video).</li>
        <li>trascina la zona chiara sull'onda o usa gli slider <b>inizio</b> e <b>durata</b> (massimo 29 secondi).</li>
        <li>premi <b>ANTEPRIMA</b> per ascoltare, poi <b>CREA SUONERIA</b>.</li>
        <li>su iPhone usa <b>SALVA SU IPHONE</b> e segui i passaggi (GarageBand → Condividi → Suoneria).</li>
       </ol>` },
    { t: "🎨 aspetto e suoni", h: () => `<p>personalizza tema, dimensione del testo, animazioni e suoni.</p>`, init: initAppearance },
    { t: "📡 uso offline", h: () => `<p>scarica in cache foto e brani del sito per aprirli anche senza connessione.</p>`, init: initOffline },
    { t: "✉ scrivimi", h: () => `<p>invia un messaggio già pronto su WhatsApp o Telegram senza bisogno di un server.</p>`, init: initContact },
    { t: "📲 sulla schermata Home", h: installHtml },
    { t: "💾 backup", h: () =>
      `<p>i tuoi dati stanno solo su questo dispositivo. con il backup crei un file da tenere al sicuro (in iCloud, Drive, o mandandotelo): serve se cambi telefono o se il browser cancella i dati.</p>
       <p><b>esporta</b> salva diario, todo, gallerie, brani e foto aggiunti. <b>importa</b> li rimette (sovrascrive quelli attuali).</p>`,
      init: initBackup },
    { t: "☆ ultime cose", h: () =>
      `<p>nel sito ci sono dei <b>segreti nascosti</b>... prova a toccare tante volte, di fila, le cose in alto vicino al titolo ★</p>
       <p>buon divertimento ♥</p>` },
  ];

  /* ================= UI ================= */
  let page = 0;
  const icon = el("button", "rm-icon");
  icon.type = "button";
  icon.setAttribute("aria-label", "Apri read-me.exe");
  const iconImg = el("span", "rm-icon-img", "📄");
  const badge = el("span", "rm-badge", "!");
  badge.hidden = true;
  iconImg.append(badge);
  icon.append(iconImg, el("span", "rm-icon-label", "read-me.exe"));

  function updateBadge() {
    badge.hidden = !hasUpdates();
  }
  updateBadge();

  const overlay = el("div", "rm-overlay");
  overlay.hidden = true;
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "read-me.exe");

  const win = el("div", "rm-win");
  const head = el("div", "rm-head");
  head.append(el("span", "rm-title", "◈ READ-ME.EXE"));
  const headBtns = el("div", "rm-head-btns");
  const newsBtn = el("button", "rm-close", "✦"); newsBtn.type = "button"; newsBtn.setAttribute("aria-label", "Novità");
  const bkBtn = el("button", "rm-close", "💾"); bkBtn.type = "button"; bkBtn.setAttribute("aria-label", "Backup");
  const closeBtn = el("button", "rm-close", "✕"); closeBtn.type = "button"; closeBtn.setAttribute("aria-label", "Chiudi");
  headBtns.append(newsBtn, bkBtn, closeBtn);
  head.append(headBtns);

  const body = el("div", "rm-body");
  const dots = el("div", "rm-dots");
  const foot = el("div", "rm-foot");
  const prev = el("button", "rm-btn", "◀ INDIETRO"); prev.type = "button";
  const count = el("span", "rm-count");
  const next = el("button", "rm-btn rm-next", "AVANTI ▶"); next.type = "button";
  foot.append(prev, count, next);
  win.append(head, el("div", "rm-strip"), body, dots, foot);
  overlay.append(win);

  PAGES.forEach((_, i) => {
    const d = el("button", "rm-dot"); d.type = "button"; d.setAttribute("aria-label", "Pagina " + (i + 1));
    d.addEventListener("click", () => show(i));
    dots.append(d);
  });

  function show(i) {
    page = Math.max(0, Math.min(PAGES.length - 1, i));
    const p = PAGES[page];
    body.innerHTML = "<h2></h2>" + p.h();
    body.firstChild.textContent = p.t;
    if (p.init) p.init(body);
    if (p.onShow) p.onShow();
    body.scrollTop = 0;
    count.textContent = `${page + 1}/${PAGES.length}`;
    prev.disabled = page === 0;
    next.textContent = page === PAGES.length - 1 ? "FINE ✓" : "AVANTI ▶";
    [...dots.children].forEach((d, k) => d.classList.toggle("on", k === page));
  }

  const newsIndex = PAGES.findIndex((p) => p.onShow === markUpdatesSeen);
  const backupIndex = PAGES.findIndex((p) => p.init === initBackup);

  function open(at = 0) { show(at); overlay.hidden = false; closeBtn.focus(); }
  function close() { overlay.hidden = true; icon.focus(); }

  icon.addEventListener("click", () => open(hasUpdates() && newsIndex >= 0 ? newsIndex : 0));
  newsBtn.addEventListener("click", () => show(newsIndex >= 0 ? newsIndex : 0));
  bkBtn.addEventListener("click", () => show(backupIndex >= 0 ? backupIndex : 0));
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

  let awayT;
  window.addEventListener("scroll", () => {
    icon.classList.add("rm-away");
    clearTimeout(awayT);
    awayT = setTimeout(() => icon.classList.remove("rm-away"), 700);
  }, { passive: true });

  document.body.append(icon, overlay);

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
          open(0);
        }, 500);
      }
    }, 300);
  }
  const lock = document.getElementById("lockScreen");
  if (!lock || lock.classList.contains("unlocked")) {
    setTimeout(autoOpen, 800);
  } else {
    new MutationObserver((_, ob) => {
      if (!lock.classList.contains("unlocked")) return;
      ob.disconnect();
      setTimeout(autoOpen, 600);
    }).observe(lock, { attributes: true, attributeFilter: ["class"] });
  }
})();