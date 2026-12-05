// CONVERTI IN MP3 // sceglie un audio qualsiasi, lo taglia e lo codifica in .mp3 direttamente nel browser.
const $ = (id) => document.getElementById(id);
const fileIn = $("cvFile"), nameEl = $("cvName"), cutBox = $("cvCut"), actBox = $("cvActions"),
  totalEl = $("cvTotal"), startIn = $("cvStart"), lenIn = $("cvLen"),
  prevBtn = $("cvPreview"), wholeBtn = $("cvWhole"), mp3Btn = $("cvMp3"), wavBtn = $("cvWav"),
  progWrap = $("cvProgWrap"), prog = $("cvProg"), msgEl = $("cvMsg"),
  resBox = $("cvResult"), resAudio = $("cvAudio"), dl = $("cvDownload"), shareBtn = $("cvShare");
const MAX_LEN = 40;
const AC = window.AudioContext || window.webkitAudioContext;

let buffer = null, baseName = "suoneria", resultUrl = null, previewCtx = null, busy = false;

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
  actBox.hidden = false; mp3Btn.disabled = wavBtn.disabled = true;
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
    mp3Btn.disabled = wavBtn.disabled = false;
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

// ---------- MP3 (lamejs) ----------
function floatTo16Bit(float32Arr) {
  const out = new Int16Array(float32Arr.length);
  for (let i = 0; i < float32Arr.length; i++) {
    const s = Math.max(-1, Math.min(1, float32Arr[i]));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out;
}

async function toMp3(buf, start, len, onProgress) {
  const Lame = window.lamejs;
  if (!Lame || !Lame.Mp3Encoder) throw new Error("Encoder MP3 non caricato");

  const ch = buf.numberOfChannels >= 2 ? 2 : 1;
  const sr = buf.sampleRate;
  const from = Math.min(buf.length, Math.floor(start * sr));
  const n = Math.max(1, Math.min(buf.length - from, Math.floor(len * sr)));

  const left16 = floatTo16Bit(buf.getChannelData(0).subarray(from, from + n));
  const right16 = ch === 2 ? floatTo16Bit(buf.getChannelData(1).subarray(from, from + n)) : null;

  const encoder = new Lame.Mp3Encoder(ch, sr, 192);
  const chunks = [];
  const blockSize = 1152;

  for (let i = 0; i < n; i += blockSize) {
    const lChunk = left16.subarray(i, i + blockSize);
    const bufOut = ch === 2
      ? encoder.encodeBuffer(lChunk, right16.subarray(i, i + blockSize))
      : encoder.encodeBuffer(lChunk);
    if (bufOut && bufOut.length > 0) chunks.push(new Int8Array(bufOut));

    if (onProgress && (i % (blockSize * 12) === 0)) {
      onProgress(Math.min(99, (i / n) * 100));
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  const endBuf = encoder.flush();
  if (endBuf && endBuf.length > 0) chunks.push(new Int8Array(endBuf));
  if (onProgress) onProgress(100);

  return new Blob(chunks, { type: "audio/mpeg" });
}

mp3Btn.addEventListener("click", async () => {
  if (!buffer || busy) return;
  const { start, len } = range();
  busy = true; mp3Btn.disabled = wavBtn.disabled = prevBtn.disabled = true;
  stopPreview(); resBox.hidden = true;
  progWrap.hidden = false; prog.style.width = "0%";
  say("converto in MP3...");
  try {
    const blob = await toMp3(buffer, start, len, (p) => { prog.style.width = p + "%"; });
    if (!blob.size) throw new Error("vuoto");
    showResult(blob, "mp3");
    say("MP3 pronto. Controlla con il player qui sotto che si senta bene.");
  } catch (e) {
    say("Conversione in MP3 non riuscita (" + ((e && e.message) || "errore") + "). Puoi scaricare il WAV.", true);
  } finally {
    busy = false; mp3Btn.disabled = wavBtn.disabled = prevBtn.disabled = false;
    setTimeout(() => { progWrap.hidden = true; }, 600);
  }
});