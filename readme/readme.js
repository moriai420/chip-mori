// READ-ME.EXE: icona in basso a sinistra che apre un mini tutorial del sito.
// - si nasconde mentre scorri la pagina
// - si apre da sola la prima volta (dopo codice + intro)
// - ha una pagina per aggiungere il sito alla schermata Home
// - ha il backup: esporta / importa (localStorage "nfc_*" + file salvati in IndexedDB)
// File esterno: per toglierlo basta cancellare readme/ e le due righe in index.html.
(() => {
  const SEEN_KEY = "rm_seen_v1";
  const BACKUP_KEY = "rm_last_backup_v1";
  const APP_ID = "soft-signal-backup";
  const LS_PREFIX = "nfc_";
  const DB_OK = /nfc|diar|foto|blob/i;

  const ua = navigator.userAgent || "";
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;

  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const has = (id) => !!document.getElementById(id);
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

  /* ================= BACKUP ================= */
  const openExisting = (name) => new Promise((res, rej) => {
    const r = indexedDB.open(name);
    r.onupgradeneeded = () => { try { r.transaction.abort(); } catch {} };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.onblocked = () => rej(new Error("blocked"));
  });

  async function dbNames() {
    const out = new Set(["nfc_blobs_v1"]);
    try {
      if (window.indexedDB && indexedDB.databases) {
        for (const d of await indexedDB.databases()) if (d.name && DB_OK.test(d.name)) out.add(d.name);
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
      if (k && k.startsWith(LS_PREFIX)) ls[k] = localStorage.getItem(k);
    }
    const parts = [`{"app":${JSON.stringify(APP_ID)},"v":1,"created":${JSON.stringify(new Date().toISOString())},"title":${JSON.stringify(document.title)},"ls":${JSON.stringify(ls)},"idb":[`];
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
      if (k.startsWith(LS_PREFIX) && typeof v === "string") lsSet(k, v);
    }
    for (const d of data.idb || []) {
      if (!d || !DB_OK.test(d.name || "")) continue;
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
      } catch (e) { st.textContent = "non sono riuscita a fare il backup (file troppo grande o memoria piena)."; }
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

  /* ================= PAGINE ================= */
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
      + (has("dailyMemePanel") ? `<p>c'è anche il bottone <b>daily meme</b>: ti fa vedere il meme del giorno, con audio e descrizione.</p>` : "") },
    { t: "♫ MP3 e MEMORIES", h: () =>
      `<p><b>MP3</b>: scegli un brano dalla lista, usa PREV / PLAY / NEXT e la barra per spostarti nel pezzo. col <b>+</b> aggiungi un tuo mp3 con titolo e copertina (anche una GIF).</p>
       <p><b>MEMORIES</b>: sono le gallerie foto. tocca una galleria per vederla a schermo intero, scorri con le frecce o con lo swipe. col <b>+</b> ne crei una nuova, e dentro la galleria il <b>+</b> serve a modificarla, aggiungere foto o associare una canzone.</p>` },
    { t: "⚡ GAMES", h: () =>
      `<p>in alto scegli il gioco con i bottoni della scheda <span class="rm-tag">GAMES</span>.</p>
       <ul>
        <li><b>pac-man</b>: premi PLAY, muoviti con le frecce, i pulsanti o lo swipe sullo schermo.</li>
        <li><b>bolle</b>: tocca o trascina il dito sul bubble wrap. antistress.</li>
        <li>gli altri giochi si giocano toccando direttamente lo schermo.</li>
       </ul>` },
    { t: "✎ DIARY", h: () =>
      `<ul>
        <li>scegli il <b>mood</b>, scrivi (il titolo è facoltativo) e premi <b>salva nota</b>.</li>
        <li>non sai cosa scrivere? premi <b>✦ spunto</b>.</li>
        <li>puoi cercare, filtrare per mood, mettere le note tra le <b>★ preferite</b> e usare <b>👁 privacy</b> per sfocare il testo se qualcuno guarda.</li>
        <li><b>esporta .txt</b> scarica tutto il diario come file di testo.</li>
       </ul>` },
    { t: "✉ BOX: todo e luoghi", h: () =>
      `<p>la scheda <b>BOX</b> ha 4 sezioni: <span class="rm-tag">TODO</span> <span class="rm-tag">LUOGHI</span> <span class="rm-tag">PHOTO</span> <span class="rm-tag">SUONERIE</span></p>
       <p><b>TODO</b>: appunti e cose da fare nella stessa lista. col <b>+</b> aggiungi un'attività, con data e ora se vuoi. <b>esporta calendario</b> crea un file .ics da aprire con Notion Calendar o Google Calendar.</p>
       <p><b>LUOGHI</b>: le mappe con i posti da visitare.</p>` },
    { t: "📷 BOX: photo", h: () =>
      `<p>il <b>photobooth y2k</b>: concedi l'accesso alla fotocamera quando il browser lo chiede, scatta e salva le strisce di foto.</p>
       <p>se la fotocamera non parte, controlla i permessi del browser o prova ad aprire il sito da Safari / Chrome invece che da un'app.</p>` },
    { t: "♪ BOX: suonerie", h: () =>
      `<ol>
        <li>premi <b>SCEGLI UN AUDIO</b> (va bene anche un video).</li>
        <li>trascina la zona chiara sull'onda o usa gli slider <b>inizio</b> e <b>durata</b> (massimo 29 secondi).</li>
        <li>premi <b>ANTEPRIMA</b> per ascoltare, poi <b>CREA SUONERIA</b>.</li>
        <li>su iPhone usa <b>SALVA SU IPHONE</b> e segui i passaggi che compaiono (GarageBand → Condividi → Suoneria).</li>
       </ol>
       <p>se il tuo file non è supportato, usa <b>CONVERTI AUDIO</b> e riprova.</p>` },
    { t: "📲 sulla schermata Home", h: installHtml },
    { t: "💾 backup", h: () =>
      `<p>i tuoi dati stanno solo su questo dispositivo. con il backup crei un file da tenere al sicuro (in iCloud, Drive, o mandandotelo): serve se cambi telefono o se il browser cancella i dati.</p>
       <p><b>esporta</b> salva diario, todo, gallerie, brani e foto aggiunti. <b>importa</b> li rimette (sovrascrive quelli attuali).</p>
       <p class="rm-note">se hai tante foto e mp3 il file può pesare parecchio.</p>`,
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
  icon.append(el("span", "rm-icon-img", "📄"), el("span", "rm-icon-label", "read-me.exe"));

  const overlay = el("div", "rm-overlay");
  overlay.hidden = true;
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "read-me.exe");

  const win = el("div", "rm-win");
  const head = el("div", "rm-head");
  head.append(el("span", "rm-title", "◈ READ-ME.EXE"));
  const headBtns = el("div", "rm-head-btns");
  const bkBtn = el("button", "rm-close", "💾"); bkBtn.type = "button"; bkBtn.setAttribute("aria-label", "Backup");
  const closeBtn = el("button", "rm-close", "✕"); closeBtn.type = "button"; closeBtn.setAttribute("aria-label", "Chiudi");
  headBtns.append(bkBtn, closeBtn);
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
    body.scrollTop = 0;
    count.textContent = `${page + 1}/${PAGES.length}`;
    prev.disabled = page === 0;
    next.textContent = page === PAGES.length - 1 ? "FINE ✓" : "AVANTI ▶";
    [...dots.children].forEach((d, k) => d.classList.toggle("on", k === page));
  }

  function open(at = 0) { show(at); overlay.hidden = false; closeBtn.focus(); }
  function close() { overlay.hidden = true; icon.focus(); }
  const backupIndex = PAGES.findIndex((p) => p.init === initBackup);

  icon.addEventListener("click", () => open(0));
  bkBtn.addEventListener("click", () => show(backupIndex));
  closeBtn.addEventListener("click", close);
  prev.addEventListener("click", () => show(page - 1));
  next.addEventListener("click", () => (page === PAGES.length - 1 ? close() : show(page + 1)));
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
  document.addEventListener("keydown", (e) => {
    if (overlay.hidden) return;
    const t = e.target && e.target.tagName;
    if (e.key === "Escape") close();
    else if (t !== "INPUT" && e.key === "ArrowRight") next.click();
    else if (t !== "INPUT" && e.key === "ArrowLeft") prev.click();
  });

  // l'icona si nasconde mentre scorri e torna quando ti fermi
  let awayT;
  window.addEventListener("scroll", () => {
    icon.classList.add("rm-away");
    clearTimeout(awayT);
    awayT = setTimeout(() => icon.classList.remove("rm-away"), 700);
  }, { passive: true });

  document.body.append(icon, overlay);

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
