// SUONERIE // carica un audio, scegli il pezzo (max 29 s) e crea un file .m4r da salvare su iPhone
//MUX-START
function u32(n) { return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]; }
function u16(n) { return [(n >>> 8) & 255, n & 255]; }
function cat(parts) {
  let len = 0; parts.forEach((p) => (len += p.length));
  const out = new Uint8Array(len); let o = 0;
  parts.forEach((p) => { out.set(p, o); o += p.length; });
  return out;
}
function box(type, ...payload) {
  const body = cat(payload.map((p) => (p instanceof Uint8Array ? p : Uint8Array.from(p))));
  return cat([Uint8Array.from(u32(body.length + 8)), Uint8Array.from([...type].map((c) => c.charCodeAt(0))), body]);
}
function fullBox(type, version, flags, ...payload) { return box(type, [version, (flags >> 16) & 255, (flags >> 8) & 255, flags & 255], ...payload); }
function desc(tag, ...payload) {
  const body = cat(payload.map((p) => (p instanceof Uint8Array ? p : Uint8Array.from(p))));
  return cat([Uint8Array.from([tag, body.length]), body]);
}

// frames: array di Uint8Array (frame AAC grezzi da 1024 campioni), asc: AudioSpecificConfig
function muxM4A(frames, sampleRate, channels, asc) {
  const n = frames.length, dur = n * 1024;
  const esds = fullBox("esds", 0, 0,
    desc(0x03, [0, 0, 0],
      desc(0x04, [0x40, 0x15, 0, 0, 0], u32(0), u32(0), desc(0x05, asc)),
      desc(0x06, [0x02])));
  const mp4a = box("mp4a", [0, 0, 0, 0, 0, 0], u16(1), [0, 0, 0, 0, 0, 0, 0, 0], u16(channels), u16(16), u16(0), u16(0), u32(sampleRate * 65536 >>> 0), esds);
  const sizes = new Uint8Array(n * 4);
  frames.forEach((f, i) => sizes.set(u32(f.length), i * 4));
  const stbl = (offset) => box("stbl",
    fullBox("stsd", 0, 0, u32(1), mp4a),
    fullBox("stts", 0, 0, u32(1), u32(n), u32(1024)),
    fullBox("stsc", 0, 0, u32(1), u32(1), u32(n), u32(1)),
    fullBox("stsz", 0, 0, u32(0), u32(n), sizes),
    fullBox("stco", 0, 0, u32(1), u32(offset)));
  const matrix = [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0x40, 0, 0, 0];
  const moov = (offset) => box("moov",
    fullBox("mvhd", 0, 0, u32(0), u32(0), u32(sampleRate), u32(dur), u32(0x00010000), u16(0x0100), u16(0), u32(0), u32(0), matrix, new Uint8Array(24), u32(2)),
    box("trak",
      fullBox("tkhd", 0, 3, u32(0), u32(0), u32(1), u32(0), u32(dur), u32(0), u32(0), u16(0), u16(0), u16(0x0100), u16(0), matrix, u32(0), u32(0)),
      box("mdia",
        fullBox("mdhd", 0, 0, u32(0), u32(0), u32(sampleRate), u32(dur), u16(0x55c4), u16(0)),
        fullBox("hdlr", 0, 0, u32(0), [..."soun"].map((c) => c.charCodeAt(0)), u32(0), u32(0), u32(0), [0x53, 0x6f, 0x75, 0x6e, 0x64, 0]),
        box("minf",
          fullBox("smhd", 0, 0, u16(0), u16(0)),
          box("dinf", fullBox("dref", 0, 0, u32(1), fullBox("url ", 0, 1))),
          stbl(offset)))));
  const ftyp = box("ftyp", [..."M4A "].map((c) => c.charCodeAt(0)), u32(0), [..."M4A mp42isom"].map((c) => c.charCodeAt(0)));
  const moovSize = moov(0).length;
  const offset = ftyp.length + moovSize + 8;
  const mdatBody = cat(frames);
  return cat([ftyp, moov(offset), cat([Uint8Array.from(u32(mdatBody.length + 8)), Uint8Array.from([..."mdat"].map((c) => c.charCodeAt(0)))]), mdatBody]);
}
//MUX-END

(() => {
  const $ = (id) => document.getElementById(id);
  const fileIn = $("ringFile");
  if (!fileIn) return;
  const MAX = 29, SR = 44100;
  const info = $("ringInfo"), editor = $("ringEditor"), wave = $("ringWave"), wg = wave.getContext("2d");
  const startR = $("ringStart"), lenR = $("ringLen"), rangeLbl = $("ringRange"), fadeCb = $("ringFade");
  const playBtn = $("ringPlayBtn"), makeBtn = $("ringMakeBtn"), statusEl = $("ringStatus");
  const resBox = $("ringResult"), resAudio = $("ringResultAudio"), shareBtn = $("ringShareBtn"), dlLink = $("ringDownload");

  let ctx = null, buf = null, peaks = [], name = "suoneria", start = 0, len = MAX;
  let src = null, playT0 = 0, playing = false, raf = 0, resultFile = null, resultUrl = "";

  const getCtx = () => { if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC(); } if (ctx.state === "suspended") ctx.resume(); return ctx; };
  const fmt = (s) => { const m = Math.floor(s / 60); return m + ":" + (s - m * 60).toFixed(1).padStart(4, "0"); };
  const setStatus = (t) => { statusEl.textContent = t || ""; };

  function updateLabel() { rangeLbl.textContent = `${fmt(start)} → ${fmt(start + len)} (${len.toFixed(1)} s)`; }

  function computePeaks() {
    const n = 600, ch = buf.numberOfChannels, size = Math.max(1, Math.floor(buf.length / n));
    peaks = new Array(n).fill(0);
    for (let c = 0; c < ch; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < n; i++) {
        let m = 0; const from = i * size, to = Math.min(buf.length, from + size);
        for (let j = from; j < to; j += Math.max(1, (size / 40) | 0)) { const v = Math.abs(d[j]); if (v > m) m = v; }
        if (m > peaks[i]) peaks[i] = m;
      }
    }
  }

  function draw(head) {
    const W = wave.width, H = wave.height;
    const cs = getComputedStyle(document.documentElement);
    const bg = cs.getPropertyValue("--lcd-bg").trim() || "#22b3a0", fg = cs.getPropertyValue("--pink").trim() || "#a98bec", soft = cs.getPropertyValue("--pink-soft").trim() || "#d9c8fb";
    wg.fillStyle = bg; wg.fillRect(0, 0, W, H);
    if (!buf) return;
    const x0 = (start / buf.duration) * W, x1 = ((start + len) / buf.duration) * W;
    wg.fillStyle = "rgba(255,255,255,.18)"; wg.fillRect(x0, 0, x1 - x0, H);
    peaks.forEach((p, i) => {
      const h = Math.max(2, p * (H - 10));
      wg.fillStyle = i >= x0 && i <= x1 ? soft : fg;
      wg.globalAlpha = i >= x0 && i <= x1 ? 1 : 0.55;
      wg.fillRect(i, (H - h) / 2, 1, h);
    });
    wg.globalAlpha = 1;
    wg.strokeStyle = "#ffffff"; wg.lineWidth = 2; wg.strokeRect(x0 + 1, 1, Math.max(2, x1 - x0 - 2), H - 2);
    if (head != null) { const hx = ((start + head) / buf.duration) * W; wg.fillStyle = "#fff"; wg.fillRect(hx - 1, 0, 2, H); }
  }

  function setStart(v, fromSlider) {
    if (!buf) return;
    start = Math.max(0, Math.min(buf.duration - len, v));
    if (!fromSlider) startR.value = start;
    updateLabel(); draw();
  }
  function setLen(v) {
    if (!buf) return;
    len = Math.max(Math.min(5, buf.duration), Math.min(MAX, buf.duration, v));
    start = Math.max(0, Math.min(buf.duration - len, start));
    startR.max = Math.max(0, buf.duration - len); startR.value = start;
    updateLabel(); draw();
  }

  function stopPlay() {
    if (src) { try { src.onended = null; src.stop(); } catch {} src = null; }
    playing = false; cancelAnimationFrame(raf); playBtn.textContent = "▶ ANTEPRIMA"; draw();
  }
  function startPlay() {
    if (!buf) return;
    const main = $("audioPlayer"); if (main && !main.paused) main.pause();
    const ac = getCtx(); src = ac.createBufferSource(); src.buffer = buf;
    const g = ac.createGain(); src.connect(g); g.connect(ac.destination);
    const f = fadeCb.checked ? Math.min(0.4, len / 4) : 0, t = ac.currentTime + 0.05;
    if (f) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + f); g.gain.setValueAtTime(1, t + len - f); g.gain.linearRampToValueAtTime(0, t + len); }
    src.start(t, start, len); playT0 = t; playing = true; playBtn.textContent = "■ STOP";
    src.onended = () => stopPlay();
    const tick = () => { if (!playing) return; draw(Math.max(0, ctx.currentTime - playT0)); raf = requestAnimationFrame(tick); };
    tick();
  }
  playBtn.addEventListener("click", () => (playing ? stopPlay() : startPlay()));

  // ---- caricamento file ----
  async function decode(ab) {
    const ac = getCtx();
    return new Promise((res, rej) => { const p = ac.decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(rej); });
  }
  fileIn.addEventListener("change", async () => {
    const f = fileIn.files && fileIn.files[0]; if (!f) return;
    stopPlay(); resBox.hidden = true; setStatus("carico e leggo l'audio...");
    info.textContent = f.name;
    try {
      buf = await decode(await f.arrayBuffer());
    } catch (e) {
      buf = null; editor.hidden = true; info.textContent = "nessun file caricato.";
      setStatus("non riesco a leggere questo file. prova con mp3, m4a o wav."); return;
    }
    name = f.name.replace(/\.[^.]+$/, "").replace(/[^\w\- ]+/g, "").trim().slice(0, 40) || "suoneria";
    computePeaks();
    len = Math.min(MAX, buf.duration); start = 0;
    lenR.min = Math.min(5, buf.duration); lenR.max = Math.min(MAX, buf.duration); lenR.value = len;
    startR.max = Math.max(0, buf.duration - len); startR.value = 0;
    info.textContent = `${f.name} · durata ${fmt(buf.duration)}` + (buf.duration < MAX ? " (più corto di 29 s: uso tutto il brano)" : "");
    editor.hidden = false; setStatus(""); updateLabel(); draw();
  });
  startR.addEventListener("input", () => setStart(Number(startR.value), true));
  lenR.addEventListener("input", () => setLen(Number(lenR.value)));

  // trascina la zona chiara sull'onda
  let drag = null;
  const px = (e) => { const r = wave.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * buf.duration; };
  wave.addEventListener("pointerdown", (e) => {
    if (!buf) return; wave.setPointerCapture(e.pointerId);
    const t = px(e);
    drag = t >= start && t <= start + len ? t - start : len / 2;
    setStart(t - drag);
  });
  wave.addEventListener("pointermove", (e) => { if (drag != null && buf) setStart(px(e) - drag); });
  ["pointerup", "pointercancel"].forEach((n) => wave.addEventListener(n, () => (drag = null)));

  // ---- crea suoneria ----
  async function renderSel() {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const frames = Math.round(len * SR), off = new OAC(2, frames, SR);
    const s = off.createBufferSource(); s.buffer = buf;
    const g = off.createGain(); s.connect(g); g.connect(off.destination);
    const f = fadeCb.checked ? Math.min(0.4, len / 4) : 0;
    if (f) { g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(1, f); g.gain.setValueAtTime(1, len - f); g.gain.linearRampToValueAtTime(0, len); }
    s.start(0, start, len);
    return new Promise((res, rej) => { const p = off.startRendering(); if (p && p.then) p.then(res, rej); else off.oncomplete = (e) => res(e.renderedBuffer); });
  }

  const stripAdts = (u) => (u.length > 7 && u[0] === 0xff && (u[1] & 0xf0) === 0xf0 ? u.subarray(u[1] & 1 ? 7 : 9) : u);

  async function encodeAAC(rb) {
    if (!window.AudioEncoder || !window.AudioData) throw new Error("no webcodecs");
    const cfgs = [
      { codec: "mp4a.40.2", sampleRate: rb.sampleRate, numberOfChannels: 2, bitrate: 192000, aac: { format: "aac" } },
      { codec: "mp4a.40.2", sampleRate: rb.sampleRate, numberOfChannels: 2, bitrate: 192000 }
    ];
    let cfg = null;
    for (const c of cfgs) { try { const s = await AudioEncoder.isConfigSupported(c); if (s && s.supported) { cfg = c; break; } } catch {} }
    if (!cfg) throw new Error("aac non supportato");
    const frames = []; let asc = null, err = null;
    const enc = new AudioEncoder({
      output: (chunk, meta) => {
        const u = new Uint8Array(chunk.byteLength); chunk.copyTo(u); frames.push(stripAdts(u));
        const d = meta && meta.decoderConfig && meta.decoderConfig.description;
        if (d && !asc) asc = (ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : new Uint8Array(d)).slice();
      },
      error: (e) => { err = e; }
    });
    enc.configure(cfg);
    const L = rb.getChannelData(0), R = rb.numberOfChannels > 1 ? rb.getChannelData(1) : L, N = rb.length, STEP = 4096;
    for (let i = 0; i < N; i += STEP) {
      const m = Math.min(STEP, N - i), data = new Float32Array(m * 2);
      data.set(L.subarray(i, i + m), 0); data.set(R.subarray(i, i + m), m);
      const ad = new AudioData({ format: "f32-planar", sampleRate: rb.sampleRate, numberOfFrames: m, numberOfChannels: 2, timestamp: Math.round((i / rb.sampleRate) * 1e6), data });
      enc.encode(ad); ad.close();
      if (err) throw err;
    }
    await enc.flush(); enc.close();
    if (err || !frames.length) throw err || new Error("nessun frame");
    if (!asc) asc = Uint8Array.from([0x12, 0x10]); // AAC-LC, 44.1 kHz, stereo
    return new Blob([muxM4A(frames, rb.sampleRate, 2, asc)], { type: "audio/mp4" });
  }

  // alternativa (Safari più vecchi): registra l'anteprima in tempo reale come AAC
  async function recordAAC(rb) {
    if (!window.MediaRecorder) throw new Error("no recorder");
    const mime = ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/aac"].find((m) => MediaRecorder.isTypeSupported(m));
    if (!mime) throw new Error("no mp4 recorder");
    const ac = getCtx(), dest = ac.createMediaStreamDestination(), s = ac.createBufferSource();
    s.buffer = rb; s.connect(dest);
    const rec = new MediaRecorder(dest.stream, { mimeType: mime, audioBitsPerSecond: 192000 }), chunks = [];
    rec.ondataavailable = (e) => e.data && e.data.size && chunks.push(e.data);
    const done = new Promise((r) => (rec.onstop = r));
    rec.start(); s.start();
    let left = Math.round(rb.duration);
    const iv = setInterval(() => { left--; setStatus(`registro la suoneria in tempo reale... ancora ${Math.max(0, left)} s (tieni aperta la pagina)`); }, 1000);
    await new Promise((r) => (s.onended = r));
    setTimeout(() => rec.stop(), 200); await done; clearInterval(iv);
    return new Blob(chunks, { type: "audio/mp4" });
  }

  function encodeWav(rb) {
    const n = rb.length, ch = 2, out = new DataView(new ArrayBuffer(44 + n * ch * 2));
    const w = (o, s) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
    w(0, "RIFF"); out.setUint32(4, 36 + n * ch * 2, true); w(8, "WAVEfmt "); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true);
    out.setUint32(24, rb.sampleRate, true); out.setUint32(28, rb.sampleRate * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true); w(36, "data"); out.setUint32(40, n * ch * 2, true);
    const L = rb.getChannelData(0), R = rb.numberOfChannels > 1 ? rb.getChannelData(1) : L;
    for (let i = 0, o = 44; i < n; i++, o += 4) {
      out.setInt16(o, Math.max(-1, Math.min(1, L[i])) * 32767, true); out.setInt16(o + 2, Math.max(-1, Math.min(1, R[i])) * 32767, true);
    }
    return new Blob([out.buffer], { type: "audio/wav" });
  }

  makeBtn.addEventListener("click", async () => {
    if (!buf) return;
    stopPlay(); makeBtn.disabled = true; resBox.hidden = true; setStatus("creo la suoneria...");
    try {
      const rb = await renderSel();
      let blob, ext = "m4r", kind = "";
      try { blob = await encodeAAC(rb); }
      catch (e1) {
        try { setStatus("codifico in AAC..."); blob = await recordAAC(rb); }
        catch (e2) { blob = encodeWav(rb); ext = "wav"; kind = "wav"; }
      }
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      resultUrl = URL.createObjectURL(blob);
      const fname = `${name}_suoneria.${ext}`;
      resultFile = { blob, fname, ext };
      resAudio.src = resultUrl;
      dlLink.href = resultUrl; dlLink.download = fname;
      $("ringSteps").hidden = ext === "wav";
      shareBtn.textContent = ext === "wav" ? "📲 CONDIVIDI IL FILE" : "📲 SALVA SU IPHONE (come suoneria)";
      resBox.hidden = false;
      setStatus(kind === "wav"
        ? "questo browser non sa creare file AAC: ho salvato un .wav. su iPhone aprilo con GarageBand, oppure riprova da Safari aggiornato."
        : `fatto! ${fname} · ${len.toFixed(1)} s`);
      resBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } catch (e) {
      setStatus("qualcosa è andato storto nel creare la suoneria. riprova.");
    }
    makeBtn.disabled = false;
  });

  shareBtn.addEventListener("click", async () => {
    if (!resultFile) return;
    const { blob, fname, ext } = resultFile;
    const tries = ext === "wav"
      ? [new File([blob], fname, { type: "audio/wav" })]
      : [new File([blob], fname, { type: "audio/x-m4r" }), new File([blob], fname, { type: "audio/mp4" })];
    for (const f of tries) {
      try {
        if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: fname }); return; }
      } catch (e) { if (e && e.name === "AbortError") return; }
    }
    dlLink.click();
    setStatus("condivisione non disponibile qui: ho scaricato il file. aprilo da File e segui i passaggi qui sotto.");
  });
})();
