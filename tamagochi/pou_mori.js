const STORAGE_KEY = "y2k_pou_pet_mori_v2";
const canvas = document.getElementById("pouCanvas");
const ctx = canvas.getContext("2d");

function T() {
  return window.SS_THEME || {
    primary: "#a98bec",
    secondary: "#22b3a0",
    soft: "#d9c8fb",
    ink: "#2a2147",
    border: "#3b2f63",
  };
}
function shade(hex, f) {
  try {
    const h = String(hex).replace("#", "");
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    const m = (x) => Math.max(0, Math.min(255, Math.round(x * f)));
    return "#" + [m(r), m(g), m(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  } catch { return hex; }
}

const barHunger = document.getElementById("barHunger");
const barFun = document.getElementById("barFun");
const barEnergy = document.getElementById("barEnergy");
const barClean = document.getElementById("barClean");
const pouBubble = document.getElementById("pouBubble");
const pouLevelEl = document.getElementById("pouLevel");
const pouMiniBestEl = document.getElementById("pouMiniBest");
const miniGameBar = document.getElementById("miniGameBar");
const miniScoreEl = document.getElementById("miniScore");
const stopMiniBtn = document.getElementById("stopMiniBtn");

let audioCtx = null;
function beep(freq = 520, duration = 0.08, type = "square") {
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch {}
}

function defaultState() {
  return {
    hunger: 80,
    fun: 80,
    energy: 85,
    clean: 85,
    xp: 0,
    bestMini: 0,
    sleeping: false,
    lastTick: Date.now()
  };
}

let pet = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") || defaultState();

let animTime = 0;
let moodOverride = null;
let moodTimer = 0;
let foodParticles = [];
let bubbles = [];

// Stato Minigioco
let miniActive = false;
let miniScore = 0;
let catcherX = 150;
let drops = [];

function clamp(n) {
  return Math.max(0, Math.min(100, n));
}

function getLevel() {
  return Math.floor(pet.xp / 50) + 1;
}

function savePet() {
  pet.lastTick = Date.now();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(pet));
}

function syncBars() {
  barHunger.style.width = `${pet.hunger}%`;
  barFun.style.width = `${pet.fun}%`;
  barEnergy.style.width = `${pet.energy}%`;
  barClean.style.width = `${pet.clean}%`;
  pouLevelEl.textContent = getLevel();
  pouMiniBestEl.textContent = pet.bestMini || 0;
}

function say(msg, mood = null, seconds = 2.2) {
  pouBubble.textContent = msg;
  if (mood) {
    moodOverride = mood;
    moodTimer = seconds;
  }
  savePet();
}

function applyElapsedDecay() {
  const elapsedSec = Math.max(0, (Date.now() - (pet.lastTick || Date.now())) / 1000);
  const steps = Math.min(120, Math.floor(elapsedSec / 25));
  if (steps > 0) {
    if (pet.sleeping) {
      pet.energy = clamp(pet.energy + steps * 2);
      pet.hunger = clamp(pet.hunger - steps * 0.5);
    } else {
      pet.hunger = clamp(pet.hunger - steps);
      pet.fun = clamp(pet.fun - steps);
      pet.energy = clamp(pet.energy - steps * 0.7);
      pet.clean = clamp(pet.clean - steps * 0.6);
    }
    savePet();
  }
}

applyElapsedDecay();
syncBars();

setInterval(() => {
  if (miniActive) return;
  if (pet.sleeping) {
    pet.energy = clamp(pet.energy + 2);
    pet.hunger = clamp(pet.hunger - 0.5);
    if (pet.energy >= 100) {
      pet.sleeping = false;
      say("Sveglio e carico!", "happy", 2.4);
    }
  } else {
    pet.hunger = clamp(pet.hunger - 1);
    pet.fun = clamp(pet.fun - 1);
    pet.energy = clamp(pet.energy - 0.7);
    pet.clean = clamp(pet.clean - 0.6);
  }
  syncBars();
  savePet();
}, 14000);

function startMiniGame() {
  if (pet.sleeping) return say("Zzz... prima sveglialo!", "sleep", 1.8);
  if (pet.energy < 10) return say("Troppo stanco per il minigioco!", "sad", 2.0);
  miniActive = true;
  miniScore = 0;
  catcherX = 150;
  drops = [];
  miniScoreEl.textContent = "0";
  miniGameBar.classList.remove("hidden");
  pouBubble.textContent = "Trascina o tocca sinistra/destra per prendere 🍆!";
  beep(700, 0.1, "square");
}

function stopMiniGame() {
  if (!miniActive) return;
  miniActive = false;
  miniGameBar.classList.add("hidden");
  pet.fun = clamp(pet.fun + Math.min(25, miniScore * 3 + 8));
  pet.energy = clamp(pet.energy - 10);
  pet.xp += miniScore * 4 + 10;
  if (miniScore > (pet.bestMini || 0)) {
    pet.bestMini = miniScore;
  }
  syncBars();
  say(`Finito! Presi ${miniScore} 🍆!`, "happy", 2.5);
}

stopMiniBtn.addEventListener("click", stopMiniGame);

document.getElementById("btnFeed").addEventListener("click", () => {
  if (miniActive) stopMiniGame();
  if (pet.sleeping) return say("Sta dormendo zzz...", "sleep", 1.8);
  pet.hunger = clamp(pet.hunger + 22);
  pet.clean = clamp(pet.clean - 5);
  pet.xp += 10;
  for (let i = 0; i < 6; i++) {
    foodParticles.push({
      x: 150 + (Math.random() - 0.5) * 40,
      y: 120 + (Math.random() - 0.5) * 20,
      vy: -1.5 - Math.random(),
      glyph: i % 2 === 0 ? "🍆" : "✦"
    });
  }
  beep(580, 0.1, "triangle");
  syncBars();
  say("Gnam! Buonissima!", "happy", 2.2);
});

document.getElementById("btnPlay").addEventListener("click", startMiniGame);

document.getElementById("btnSleep").addEventListener("click", () => {
  if (miniActive) stopMiniGame();
  pet.sleeping = !pet.sleeping;
  beep(pet.sleeping ? 320 : 640, 0.14, "sine");
  say(pet.sleeping ? "Buonanotte... zzz" : "Buongiorno!", pet.sleeping ? "sleep" : "happy", 2.2);
  savePet();
});

document.getElementById("btnWash").addEventListener("click", () => {
  if (miniActive) stopMiniGame();
  pet.clean = clamp(pet.clean + 28);
  pet.fun = clamp(pet.fun + 5);
  pet.xp += 10;
  for (let i = 0; i < 12; i++) {
    bubbles.push({
      x: 90 + Math.random() * 120,
      y: 70 + Math.random() * 110,
      r: 4 + Math.random() * 6,
      vy: -0.8 - Math.random() * 0.9
    });
  }
  beep(880, 0.08, "sine");
  syncBars();
  say("Tutto pulito e profumato!", "happy", 2.2);
});

function updatePointerX(clientX) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const x = (clientX - rect.left) * scaleX;
  catcherX = Math.max(36, Math.min(canvas.width - 36, x));
}

canvas.addEventListener("pointerdown", (e) => {
  if (miniActive) {
    updatePointerX(e.clientX);
    return;
  }
  if (pet.sleeping) return say("Shhh... sta dormendo", "sleep", 1.6);
  pet.fun = clamp(pet.fun + 6);
  pet.xp += 5;
  beep(660, 0.07, "triangle");
  syncBars();
  say("Solletico! hehe", "happy", 1.6);
});

canvas.addEventListener("pointermove", (e) => {
  if (miniActive && (e.buttons > 0 || e.pointerType === "touch")) {
    updatePointerX(e.clientX);
  }
});

document.getElementById("pouResetBtn").addEventListener("click", () => {
  miniActive = false;
  miniGameBar.classList.add("hidden");
  pet = defaultState();
  syncBars();
  say("Nuovo Pou nato!", "happy", 2.2);
});

function currentMood() {
  if (miniActive) return "happy";
  if (moodTimer > 0) return moodOverride;
  if (pet.sleeping) return "sleep";
  if (pet.hunger < 25 || pet.fun < 25 || pet.energy < 20) return "sad";
  return "idle";
}

function drawPouBody(cx, cy, mood, scale = 0.72) {
  const bounce = mood === "happy" ? Math.abs(Math.sin(animTime * 3.5)) * 8 : Math.sin(animTime * 1.4) * 2.5;

  ctx.save();
  ctx.translate(cx, cy - bounce);
  ctx.scale(scale * 1.04, scale * 0.96);

  ctx.fillStyle = "#b57648";
  ctx.beginPath();
  ctx.moveTo(-48, 45);
  ctx.bezierCurveTo(-62, 10, -45, -56, 0, -56);
  ctx.bezierCurveTo(45, -56, 62, 10, 48, 45);
  ctx.bezierCurveTo(32, 64, -32, 64, -48, 45);
  ctx.closePath();
  ctx.fill();

  ctx.lineWidth = 3.5;
  ctx.strokeStyle = T().ink;
  ctx.stroke();

  if (!miniActive && pet.clean < 35) {
    ctx.fillStyle = "rgba(80, 96, 42, 0.45)";
    ctx.beginPath();
    ctx.arc(-20, 12, 10, 0, Math.PI * 2);
    ctx.arc(22, 20, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  {
    const th = T();
    // blush from primary
    try {
      const h = String(th.primary).replace("#", "");
      const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
      ctx.fillStyle = `rgba(${r},${g},${b},0.45)`;
    } catch {
      ctx.fillStyle = "rgba(169,139,236, 0.45)";
    }
  }
  ctx.beginPath();
  ctx.ellipse(-30, 6, 9, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(30, 6, 9, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const blinking = Math.sin(animTime * 0.7) > 0.97 && mood !== "sleep";
  if (mood === "sleep" || blinking) {
    ctx.strokeStyle = T().ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-28, -8);
    ctx.lineTo(-10, -8);
    ctx.moveTo(10, -8);
    ctx.lineTo(28, -8);
    ctx.stroke();
  } else {
    [-19, 19].forEach((ex) => {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ex, -10, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = T().ink;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = T().ink;
      ctx.beginPath();
      ctx.arc(ex, -9, 6.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ex - 2.5, -12, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  ctx.strokeStyle = T().ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (mood === "happy") {
    ctx.arc(0, 8, 12, 0.1 * Math.PI, 0.9 * Math.PI);
  } else if (mood === "sad") {
    ctx.arc(0, 20, 10, 1.15 * Math.PI, 1.85 * Math.PI);
  } else if (mood === "sleep") {
    ctx.arc(0, 12, 5, 0, Math.PI * 2);
  } else {
    ctx.arc(0, 9, 8, 0.15 * Math.PI, 0.85 * Math.PI);
  }
  ctx.stroke();

  ctx.restore();
}

function drawLoop() {
  animTime += 0.05;
  if (moodTimer > 0) moodTimer -= 0.05;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (miniActive) {
    ctx.fillStyle = shade(T().secondary, 0.75);
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = T().secondary;
    ctx.fillRect(0, 196, canvas.width, 34);

    if (Math.random() < 0.045) {
      drops.push({
        x: 24 + Math.random() * (canvas.width - 48),
        y: -14,
        vy: 1.9 + Math.random() * 1.3
      });
    }

    ctx.font = "22px 'Space Mono', monospace";
    ctx.textAlign = "center";
    for (let idx = drops.length - 1; idx >= 0; idx--) {
      const d = drops[idx];
      d.y += d.vy;
      ctx.fillText("🍆", d.x, d.y);

      const caught = d.y >= 158 && d.y <= 198 && Math.abs(d.x - catcherX) < 34;
      if (caught) {
        miniScore += 1;
        miniScoreEl.textContent = String(miniScore);
        beep(780, 0.06, "triangle");
        drops.splice(idx, 1);
      } else if (d.y > 235) {
        drops.splice(idx, 1);
      }
    }

    drawPouBody(catcherX, 174, "happy", 0.56);
    requestAnimationFrame(drawLoop);
    return;
  }

  ctx.fillStyle = pet.sleeping ? shade(T().secondary, 0.55) : shade(T().secondary, 0.78);
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = pet.sleeping ? shade(T().secondary, 0.65) : shade(T().secondary, 1.05);
  ctx.fillRect(0, 182, canvas.width, 48);

  drawPouBody(150, 130, currentMood(), 0.96);

  ctx.font = "16px 'Space Mono', monospace";
  foodParticles.forEach((p, idx) => {
    p.y += p.vy;
    ctx.fillText(p.glyph, p.x, p.y);
    if (p.y < 20) foodParticles.splice(idx, 1);
  });

  bubbles.forEach((b, idx) => {
    b.y += b.vy;
    ctx.strokeStyle = T().soft;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
    if (b.y < 15) bubbles.splice(idx, 1);
  });

  if (pet.sleeping) {
    ctx.fillStyle = "#ffffff";
    ctx.font = "14px 'Space Mono', monospace";
    const zOff = (animTime * 12) % 24;
    ctx.fillText("z", 192, 74 - zOff);
    ctx.fillText("Z", 206, 56 - zOff);
  }

  requestAnimationFrame(drawLoop);
}

drawLoop();