// DIARIO // sincronizzazione tra dispositivi con l'account Google (Firebase Authentication + Firestore)
// Caricato come modulo: <script type="module" src="diario-sync.js"></script>  (dopo firebase-config.js e app_maro.js)
// Se firebase-config.js non e' compilato non fa nulla e il diario funziona come prima.
const cfg = window.FIREBASE_CONFIG;
if (cfg && cfg.apiKey && !String(cfg.apiKey).startsWith("INCOLLA")) start();

async function start() {
  const V = "10.14.1";
  const base = `https://www.gstatic.com/firebasejs/${V}/`;
  const [{ initializeApp }, A, F] = await Promise.all([
    import(base + "firebase-app.js"),
    import(base + "firebase-auth.js"),
    import(base + "firebase-firestore.js")
  ]);
  const app = initializeApp(cfg);
  const auth = A.getAuth(app);
  const db = F.getFirestore(app);

  const KEY = "nfc_private_diary_v1";       // stessa chiave del diario in app_maro.js
  const META = "nfc_diary_sync_meta_v1";    // cosa e' gia' sincronizzato, per utente
  let user = null, unsub = null, applying = false, chain = Promise.resolve();

  // ---------- interfaccia: una riga sopra le statistiche del diario ----------
  const st = document.createElement("style");
  st.textContent = ".dy-sync{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:6px 0 10px}.dy-sync-status{font-size:11px;opacity:.8}";
  document.head.appendChild(st);
  const bar = document.createElement("div");
  bar.className = "dy-sync";
  bar.innerHTML = '<button type="button" id="dySyncBtn" class="dy-chip">☁ accedi con Google</button><span id="dySyncStatus" class="dy-sync-status"></span>';
  const stats = document.getElementById("dyStats");
  if (stats && stats.parentNode) stats.parentNode.insertBefore(bar, stats); else return;
  const btn = bar.querySelector("#dySyncBtn"), statusEl = bar.querySelector("#dySyncStatus");
  const status = (t) => { statusEl.textContent = t || ""; };

  // ---------- utilita' ----------
  const readLocal = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(l) ? l : []; } catch { return []; } };
  const writeLocal = (l) => localStorage.setItem(KEY, JSON.stringify(l));
  const metaAll = () => { try { return JSON.parse(localStorage.getItem(META) || "{}"); } catch { return {}; } };
  const meta = () => (metaAll()[user.uid] || {});
  const saveMeta = (m) => { const a = metaAll(); a[user.uid] = m; localStorage.setItem(META, JSON.stringify(a)); };
  const clean = (e) => JSON.parse(JSON.stringify(e));
  function hash(e) {                                   // impronta di una nota (indipendente dall'ordine dei campi)
    const s = JSON.stringify(e, Object.keys(e).sort());
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36) + s.length;
  }
  const colRef = () => F.collection(db, "diari", user.uid, "note");
  const docRef = (id) => F.doc(db, "diari", user.uid, "note", id);

  // ---------- dal telefono al cloud ----------
  async function push(entries) {
    if (!user || applying) return;
    const m = meta(), ids = new Set();
    let n = 0;
    for (const e of entries) {
      ids.add(e.id);
      const h = hash(e);
      if (!m[e.id] || m[e.id].del || m[e.id].h !== h) {
        const u = Date.now();
        await F.setDoc(docRef(e.id), { ...clean(e), upd: u, deleted: false });
        m[e.id] = { h, u }; n++;
      }
    }
    for (const id of Object.keys(m)) {
      if (!ids.has(id) && !m[id].del) {                // nota eliminata: lascio un "segno" cosi' sparisce anche negli altri dispositivi
        const u = Date.now();
        await F.setDoc(docRef(id), { id, deleted: true, upd: u });
        m[id] = { del: true, u }; n++;
      }
    }
    saveMeta(m);
    status(n ? "sincronizzato ✓" : "");
  }
  window.dySyncPush = (entries) => {
    chain = chain.then(() => push(entries)).catch((err) => { console.error(err); status("errore di sincronizzazione (riprovo al prossimo salvataggio)"); });
  };

  // ---------- dal cloud al telefono ----------
  function apply(snap) {
    const m = meta();
    const map = new Map(readLocal().map((e) => [e.id, e]));
    let changed = false;
    snap.docChanges().forEach((ch) => {
      if (ch.type === "removed") return;
      const id = ch.doc.id, d = ch.doc.data(), k = m[id];
      if (k && k.u >= d.upd) return;                                    // gia' aggiornato
      const loc = map.get(id);
      if (loc && k && !k.del && hash(loc) !== k.h) return;              // modifica locale non ancora inviata: vince quella, parte con il prossimo invio
      if (d.deleted) {
        if (map.delete(id)) changed = true;
        m[id] = { del: true, u: d.upd };
      } else {
        const { upd, deleted, ...entry } = d;
        map.set(id, entry);
        m[id] = { h: hash(entry), u: upd };
        changed = true;
      }
    });
    saveMeta(m);
    if (changed) {
      applying = true;
      try {
        writeLocal(Array.from(map.values()).sort((a, b) => (b.ts || 0) - (a.ts || 0)));
        if (typeof window.renderDiaryEntries === "function") window.renderDiaryEntries();
      } finally { applying = false; }
    }
    status("sincronizzato ✓");
    window.dySyncPush(readLocal());                                     // invia le note che esistono solo qui
  }

  function listen() {
    if (unsub) unsub();
    status("sincronizzo...");
    unsub = F.onSnapshot(colRef(), apply, (err) => {
      console.error(err);
      if (err && err.code === "permission-denied") {
        status("questa mail non e' autorizzata");
        A.signOut(auth);
      } else status("errore di sincronizzazione");
    });
  }

  // ---------- accesso con Google ----------
  A.onAuthStateChanged(auth, (u) => {
    user = u;
    if (u) { btn.textContent = `☁ ${u.email} · esci`; listen(); }
    else { if (unsub) { unsub(); unsub = null; } btn.textContent = "☁ accedi con Google"; status("solo su questo dispositivo"); }
  });
  btn.addEventListener("click", async () => {
    if (user) { A.signOut(auth); return; }
    try {
      status("apro l'accesso Google...");
      await A.signInWithPopup(auth, new A.GoogleAuthProvider());
    } catch (err) {
      console.error(err);
      status(err.code === "auth/popup-blocked" ? "il browser ha bloccato la finestra: consenti i popup e riprova"
        : err.code === "auth/unauthorized-domain" ? "dominio non autorizzato in Firebase (vedi tutorial)"
        : err.code === "auth/popup-closed-by-user" ? "accesso annullato"
        : "accesso non riuscito");
    }
  });
}
