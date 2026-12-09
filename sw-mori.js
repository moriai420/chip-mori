// sw-core.js — logica comune dei service worker di tutti i siti.
// Ogni sito ha un suo file (sw.js, sw_maro.js, ...) con solo:
//   importScripts("extras/sw-core.js"); SS_SW({ id: "mori", version: 6, core: [ ...file da avere subito... ] });
// Cosa fa:
//  - prima rete, poi copia salvata: il sito si aggiorna da solo quando sei online
//  - foto, audio e video visti (o scaricati col bottone "salva offline") restano nella cache "ss-<id>-assets",
//    che NON si cancella quando aggiorni la versione
//  - gli mp3 funzionano offline anche con le richieste "a pezzi" (Range) che fa il player
self.SS_SW = function (cfg) {
  const CORE = "softsignal-" + cfg.id + "-v" + cfg.version;
  const ASSETS = "ss-" + cfg.id + "-assets";
  const MEDIA = /\.(png|jpe?g|gif|webp|svg|ico|mp3|m4a|aac|wav|ogg|opus|mp4|webm|woff2?)$/i;

  self.addEventListener("install", (e) => {
    e.waitUntil(
      caches.open(CORE)
        .then((c) => Promise.all((cfg.core || []).map((u) => c.add(u).catch(() => {}))))
        .then(() => self.skipWaiting())
    );
  });

  self.addEventListener("activate", (e) => {
    e.waitUntil(
      caches.keys()
        .then((ks) => Promise.all(ks.filter((k) => k.startsWith("softsignal-" + cfg.id + "-") && k !== CORE).map((k) => caches.delete(k))))
        .then(() => self.clients.claim())
    );
  });

  // risposta "a pezzi" (206) costruita da un file intero salvato in cache
  async function sliceResponse(req, resp) {
    const buf = await resp.arrayBuffer();
    const size = buf.byteLength;
    const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get("range") || "");
    let s = 0, e = size - 1;
    if (m) {
      if (m[1] === "" && m[2] !== "") { s = Math.max(0, size - parseInt(m[2], 10)); }
      else { s = parseInt(m[1] || "0", 10); if (m[2] !== "") e = Math.min(size - 1, parseInt(m[2], 10)); }
    }
    if (s >= size || s > e) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
    return new Response(buf.slice(s, e + 1), {
      status: 206,
      headers: {
        "Content-Type": resp.headers.get("Content-Type") || "application/octet-stream",
        "Content-Range": "bytes " + s + "-" + e + "/" + size,
        "Content-Length": String(e - s + 1),
        "Accept-Ranges": "bytes",
      },
    });
  }

  self.addEventListener("fetch", (e) => {
    const req = e.request;
    if (req.method !== "GET") return;
    const url = new URL(req.url);
    if (url.origin !== location.origin) return;

    if (req.headers.get("range")) {
      e.respondWith((async () => {
        const hit = await caches.match(new Request(req.url));
        if (hit && hit.status === 200) return sliceResponse(req, hit);
        return fetch(req);
      })());
      return;
    }

    e.respondWith((async () => {
      try {
        const r = await fetch(req);
        if (r && r.status === 200) {
          const cp = r.clone();
          caches.open(MEDIA.test(url.pathname) ? ASSETS : CORE).then((c) => c.put(req, cp)).catch(() => {});
        }
        return r;
      } catch (err) {
        const hit = await caches.match(req);
        if (hit) return hit;
        if (req.mode === "navigate") {
          const idx = (await caches.match("index.html")) || (await caches.match("./"));
          if (idx) return idx;
        }
        return Response.error();
      }
    })());
  });

  // "salva tutto offline": la pagina manda l'elenco dei file, qui li scarichiamo uno a uno
  self.addEventListener("message", (e) => {
    const d = e.data || {};
    if (d.type !== "cache-urls" || !e.ports || !e.ports[0]) return;
    const port = e.ports[0];
    e.waitUntil((async () => {
      const urls = Array.from(new Set(d.urls || []));
      const cache = await caches.open(ASSETS);
      let done = 0, failed = 0, next = 0;
      const worker = async () => {
        while (next < urls.length) {
          const u = urls[next++];
          try {
            const r = await fetch(u, { cache: "no-cache" });
            if (r && r.status === 200) await cache.put(u, r); else failed++;
          } catch (err) { failed++; }
          done++;
          port.postMessage({ type: "progress", done, total: urls.length, failed });
        }
      };
      await Promise.all([worker(), worker(), worker()]);
      port.postMessage({ type: "done", done, total: urls.length, failed });
    })());
  });
};
