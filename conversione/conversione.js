// CONVERTI IN M4A // sceglie un audio qualsiasi, lo taglia e lo trasforma in .m4a (AAC) direttamente nel browser.
// M4A: il browser registra il suono in AAC mentre lo "suona" in silenzio, quindi dura quanto il taglio (max 40 s).
// WAV: conversione istantanea, utile come ripiego (GarageBand lo importa senza problemi).
const $ = (id) => document.getElementById(id);
const fileIn = $("cvFile"), nameEl = $("cvName"), cutBox = $("cvCut"), actBox = $("cvActions"),
  totalEl = $("cvTotal"), startIn = $("cvStart"), lenIn = $("cvLen"),
  prevBtn = $("cvPreview"), wholeBtn = $("cvWhole"), m4aBtn = $("cvM4a"), wavBtn = $("cvWav"),
  progWrap = $("cvProgWrap"), prog = $("cvProg"), msgEl = $("cvMsg"),
  resBox = $("cvResult"), resAudio = $("cvAudio"), dl = $("cvDownload"), shareBtn = $("cvShare");
const MAX_LEN = 40;
const AC = window.AudioContext || window.webkitAudioContext;

let aacMancante = false, buffer = null, baseName = "suoneria", resultUrl = null, previewCtx = null, busy = false;

$("cvBack").addEventListener("click", (e) => { if (history.length > 1) { e.preventDefault(); history.back(); } });

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const say = (t, err) => { msgEl.textContent = t || ""; msgEl.classList.toggle("err", !!err); };
const cleanName = (n) => (n.replace(/\.[^.]+$/, "").replace(/[^\w\-\u00C0-\u024F ]+/g, "").trim().replace(/\s+/g, "-") || "suoneria").slice(0, 60);

function range() {
  const total = buffer.duration;
  let start = Math.max(0, Number(startIn.value) || 0);
  if (start >= total) start = Math.max(0, total - 1);
  let len = Math.min(MAX_LEN, Math.max(0.5, Number(lenIn.value) || 29));
  len = Math.min(len, total - start);
  startIn.value = String(Math.round(start * 10) / 10);
  lenIn.value = String(Math.round(len * 10) / 10);
  return { start, len };
}

function stopPreview() {
  if (previewCtx) { try { previewCtx.close(); } catch {} previewCtx = null; }
  prevBtn.textContent = "▶ ASCOLTA IL TAGLIO";
}

fileIn.addEventListener("change", async () => {
  const f = fileIn.files && fileIn.files[0];
  if (!f) return;
  stopPreview(); resBox.hidden = true; say("");
  nameEl.textContent = "📄 " + f.name;
  baseName = cleanName(f.name);
  cutBox.hidden = true; actBox.hidden = true; buffer = null;
  if (!AC) { actBox.hidden = false; say("Questo browser non sa leggere l'audio.", true); return; }
  actBox.hidden = false; m4aBtn.disabled = wavBtn.disabled = true;
  say("leggo il file...");
  try {
    const ctx = new AC();
    const data = await f.arrayBuffer();
    buffer = await new Promise((ok, ko) => { const p = ctx.decodeAudioData(data, ok, ko); if (p && p.catch) p.catch(ko); });
    ctx.close && ctx.close();
    totalEl.textContent = fmt(buffer.duration);
    startIn.value = "0";
    lenIn.value = String(Math.min(29, Math.floor(buffer.duration * 10) / 10));
    cutBox.hidden = false;
    m4aBtn.disabled = wavBtn.disabled = false;
    say("");
  } catch {
    say("Non riesco a leggere questo file. Prova con un altro formato (mp3, wav, m4a).", true);
  }
});

wholeBtn.addEventListener("click", () => {
  if (!buffer) return;
  startIn.value = "0";
  lenIn.value = String(Math.min(MAX_LEN, Math.floor(buffer.duration * 10) / 10));
  if (buffer.duration > MAX_LEN) say(`Il file dura ${fmt(buffer.duration)}: la suoneria puo' durare al massimo ${MAX_LEN} secondi, quindi prendo i primi ${MAX_LEN}.`);
});

prevBtn.addEventListener("click", async () => {
  if (!buffer) return;
  if (previewCtx) { stopPreview(); return; }
  const { start, len } = range();
  previewCtx = new AC();
  try { await previewCtx.resume(); } catch {}
  const src = previewCtx.createBufferSource();
  src.buffer = buffer; src.connect(previewCtx.destination);
  src.onended = stopPreview;
  src.start(0, start, len);
  prevBtn.textContent = "■ FERMA";
});

function showResult(blob, ext) {
  if (resultUrl) URL.revokeObjectURL(resultUrl);
  resultUrl = URL.createObjectURL(blob);
  const fname = `${baseName}.${ext}`;
  resAudio.src = resultUrl;
  dl.href = resultUrl; dl.download = fname; dl.textContent = `⬇ SCARICA ${fname}`;
  const file = new File([blob], fname, { type: blob.type });
  shareBtn.hidden = !(navigator.canShare && navigator.canShare({ files: [file] }));
  shareBtn.onclick = () => navigator.share({ files: [file], title: fname }).catch(() => {});
  resBox.hidden = false;
  resBox.scrollIntoView({ behavior: "smooth", block: "center" });
}

// ---------- WAV ----------
function toWav(buf, start, len) {
  const ch = Math.min(2, buf.numberOfChannels), sr = buf.sampleRate;
  const from = Math.floor(start * sr), n = Math.min(buf.length - from, Math.floor(len * sr));
  const out = new DataView(new ArrayBuffer(44 + n * ch * 2));
  const w = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
  w(0, "RIFF"); out.setUint32(4, 36 + n * ch * 2, true); w(8, "WAVE"); w(12, "fmt ");
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true);
  out.setUint32(24, sr, true); out.setUint32(28, sr * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true);
  w(36, "data"); out.setUint32(40, n * ch * 2, true);
  const data = []; for (let c = 0; c < ch; c++) data.push(buf.getChannelData(c));
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) {
    const v = Math.max(-1, Math.min(1, data[c][from + i]));
    out.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2;
  }
  return new Blob([out], { type: "audio/wav" });
}
wavBtn.addEventListener("click", () => {
  if (!buffer || busy) return;
  const { start, len } = range();
  showResult(toWav(buffer, start, len), "wav");
  say("WAV pronto.");
});

// ---------- M4A (AAC) ----------
function m4aMime() {
  if (!window.MediaRecorder) return "";
  return ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/aac"].find((t) => MediaRecorder.isTypeSupported(t)) || "";
}

m4aBtn.addEventListener("click", async () => {
  if (!buffer || busy) return;
  const mime = m4aMime();
  if (!mime) { say("Questo browser non sa creare file m4a. Usa Safari (iPhone/iPad/Mac) o Chrome aggiornato, oppure scarica il WAV.", true); return; }
  const { start, len } = range();
  busy = true; m4aBtn.disabled = wavBtn.disabled = prevBtn.disabled = true;
  stopPreview(); resBox.hidden = true;
  progWrap.hidden = false; prog.style.width = "0";
  say(`converto... ci vogliono circa ${Math.ceil(len)} secondi, non chiudere la pagina e tieni lo schermo acceso.`);
  const ctx = new AC();
  try {
    await ctx.resume();
    const dest = ctx.createMediaStreamDestination();
    const src = ctx.createBufferSource();
    src.buffer = buffer; src.connect(dest);                 // non va alle casse: la conversione e' silenziosa
    const rec = new MediaRecorder(dest.stream, { mimeType: mime, audioBitsPerSecond: 192000 });
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    const done = new Promise((ok, ko) => { rec.onstop = ok; rec.onerror = (e) => ko(e.error || new Error("errore")); });
    const t0 = performance.now();
    const tick = setInterval(() => { prog.style.width = Math.min(100, ((performance.now() - t0) / 1000 / len) * 100) + "%"; }, 200);
    rec.start(250);
    src.start(0, start, len);
    src.onended = () => setTimeout(() => { if (rec.state !== "inactive") rec.stop(); }, 250);
    await done; clearInterval(tick);
    const blob = new Blob(chunks, { type: "audio/mp4" });
    if (!blob.size) throw new Error("vuoto");
    // alcuni browser (Chrome senza codec AAC) mettono Opus dentro l'mp4: l'iPhone non lo riconoscerebbe, quindi lo scarto
    const head = new TextDecoder("latin1").decode(await blob.slice(0, 8192).arrayBuffer());
    if (head.includes("Opus") || head.includes("fLaC")) { aacMancante = true; throw new Error("no-aac"); }
    prog.style.width = "100%";
    showResult(blob, "m4a");
    say("M4A pronto. Controlla con il player qui sotto che si senta bene.");
  } catch {
    say(aacMancante
      ? "Questo browser non sa creare m4a con codec AAC (quello che serve all'iPhone). Prova da Safari su iPhone/iPad/Mac o da Chrome aggiornato, oppure scarica il WAV."
      : "La conversione in m4a non e' riuscita su questo dispositivo. Scarica il WAV: funziona lo stesso per fare la suoneria.", true);
    aacMancante = false;
  } finally {
    try { ctx.close(); } catch {}
    busy = false; m4aBtn.disabled = wavBtn.disabled = prevBtn.disabled = false;
    setTimeout(() => { progWrap.hidden = true; }, 600);
  }
});
