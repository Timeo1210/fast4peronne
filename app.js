/* -----------------------------------------
   Le Péronne — logique + animations + sons
   (light par défaut, modal fix, sons CATIN, debug lancer)
------------------------------------------*/

// Elements
const dieA = document.getElementById("dieA");
const dieB = document.getElementById("dieB");
const rollBtn = document.getElementById("rollBtn");
const resultCard = document.getElementById("resultCard");
const comboTitle = document.getElementById("comboTitle");
const comboText = document.getElementById("comboText");
const openRulesBtn = document.getElementById("openRulesBtn");
const rulesModal = document.getElementById("rulesModal");
const soundToggle = document.getElementById("toggleSound");
const vibeToggle = document.getElementById("toggleVibe");
const shareBtn = document.getElementById("shareBtn");
const themeToggle = document.getElementById("themeToggle");

// State
let soundOn = true;
let vibeOn = true;
let peronneActive = false; // logique (UI retirée)
let doubleStreak = 0;
let lastRollTime = 0;
const ROLL_COOLDOWN_MS = 1000; // calé sur anim 0.8s
const houseRules = [];

// ===== Thème (light par défaut)
(function initTheme() {
  const saved = localStorage.getItem("theme"); // 'light' | 'dark' | null
  const isDark = saved === "dark";
  document.documentElement.classList.toggle("dark", isDark);
  themeToggle.textContent = isDark ? "🌙" : "☀️";
})();
themeToggle.addEventListener("click", () => {
  const nowDark = !document.documentElement.classList.contains("dark");
  document.documentElement.classList.toggle("dark", nowDark);
  localStorage.setItem("theme", nowDark ? "dark" : "light");
  themeToggle.textContent = nowDark ? "🌙" : "☀️";
});

// ===== Utils
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function vibrate(pattern = [12, 40, 12]) {
  if (vibeOn && navigator.vibrate) navigator.vibrate(pattern);
}

// ===== Audio (WebAudio)
const Audio = (() => {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = Ctx ? new Ctx() : null;

  function tone({
    freq = 440,
    dur = 0.1,
    type = "sine",
    gain = 0.08,
    attack = 0.005,
    decay = 0.09,
  }) {
    if (!soundOn || !ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(
      0.0001,
      t0 + Math.max(attack + decay, dur)
    );
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur);
  }

  function chirp({
    from = 800,
    to = 500,
    dur = 0.14,
    type = "square",
    gain = 0.08,
  }) {
    if (!soundOn || !ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.linearRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur);
  }

  return {
    blip() {
      tone({ freq: 560, type: "triangle" });
    },
    thump() {
      tone({ freq: 160, type: "sine", gain: 0.12, attack: 0.002, decay: 0.1 });
    },
    apero() {
      tone({ freq: 740, type: "square", gain: 0.12 });
      tone({ freq: 880, type: "square", gain: 0.08, attack: 0.006 });
    },
    success() {
      tone({ freq: 620, type: "triangle" });
      tone({ freq: 820, type: "triangle", attack: 0.003 });
    },
    bad() {
      tone({ freq: 200, type: "sawtooth", gain: 0.06 });
    },

    // Réactifs
    react52() {
      tone({ freq: 1150, type: "square", gain: 0.09, dur: 0.09 });
      setTimeout(
        () => tone({ freq: 1400, type: "square", gain: 0.08, dur: 0.08 }),
        70
      );
    },
    react62() {
      chirp({ from: 900, to: 500, dur: 0.14, type: "square", gain: 0.1 });
      setTimeout(
        () => tone({ freq: 280, type: "triangle", gain: 0.08, dur: 0.07 }),
        90
      );
    },

    // CATIN (4-1) : buzzer court, distinctif
    catin() {
      chirp({ from: 600, to: 300, dur: 0.16, type: "sawtooth", gain: 0.12 });
    },
  };
})();

// ===== Dice UI
const PIP_MAP = {
  1: [5],
  2: [1, 9],
  3: [1, 5, 9],
  4: [1, 3, 7, 9],
  5: [1, 3, 5, 7, 9],
  6: [1, 3, 4, 6, 7, 9],
}; // positions 1..9

function renderDie(el, value) {
  el.innerHTML = "";
  const grid = document.createElement("div");
  grid.className = "pip-grid";
  for (let i = 1; i <= 9; i++) {
    const pip = document.createElement("div");
    pip.className = "pip" + (PIP_MAP[value].includes(i) ? " on" : "");
    grid.appendChild(pip);
  }
  el.appendChild(grid);
}

function randomFace() {
  return 1 + Math.floor(Math.random() * 6);
}

function animateRoll(el) {
  el.classList.remove("roll-anim");
  void el.offsetWidth; // reflow
  el.classList.add("roll-anim");
  gsap.fromTo(
    el,
    { rotate: gsap.utils.random(-10, 10), scale: 0.98 },
    { rotate: 0, scale: 1, duration: 0.8, ease: "power2.out" }
  );
}

// ===== Combos nommés
const combos = [
  {
    key: "2-1",
    set: new Set(["1-2", "2-1"]),
    title: "👑 2-1 → Tu es le Péronne",
    text: "Bois ton verre cul-sec. Désormais, à chaque 3 qui sort, le Péronne boit.",
  },
  {
    key: "5-2",
    set: new Set(["2-5", "5-2"]),
    title: "👍 5-2 → Pouce sur le front",
    text: "Le dernier à mettre son pouce sur le front boit.",
  },
  {
    key: "6-2",
    set: new Set(["2-6", "6-2"]),
    title: "🖐️ 6-2 → Main derrière la tête",
    text: "Le dernier à mettre sa main derrière la tête boit.",
  },
  {
    key: "4-1",
    set: new Set(["1-4", "4-1"]),
    title: "😈 4-1 → CATIN",
    text: "Celui qui a lancé boit.",
  },
  {
    key: "5-1",
    set: new Set(["1-5", "5-1"]),
    title: "🍻 5-1 → APÉRO",
    text: "Tout le monde boit !",
  },
];
function findCombo(a, b) {
  const key = `${Math.min(a, b)}-${Math.max(a, b)}`;
  return combos.find((c) => c.set.has(key));
}

// ===== UI helpers
function showResult({ title, text }) {
  comboTitle.textContent = title;
  comboText.textContent = text;
  resultCard.classList.remove("hidden");
  resultCard.classList.add("show");
  setTimeout(() => resultCard.classList.remove("show"), 260);
}

// ===== Confetti (Apéro)
function aperoConfetti() {
  if (typeof confetti !== "function") return;
  confetti({ particleCount: 60, spread: 60, origin: { y: 0.6 } });
}

// ===== Modal
function openModal() {
  rulesModal.classList.remove("hidden");
  requestAnimationFrame(() => rulesModal.classList.add("show"));
}
function closeModal() {
  rulesModal.classList.remove("show");
  setTimeout(() => rulesModal.classList.add("hidden"), 200);
}
rulesModal?.addEventListener("click", (e) => {
  if (
    e.target.dataset.close !== undefined ||
    e.target.classList.contains("modal-backdrop")
  )
    closeModal();
});

// ===== Partage
shareBtn?.addEventListener("click", async () => {
  const shareData = {
    title: "Le Péronne — Jeu de dés d’apéro",
    text: "2 dés, des combos simples, des règles fun. On lance ?",
    url: location.href,
  };
  try {
    if (navigator.share) await navigator.share(shareData);
    else {
      await navigator.clipboard.writeText(location.href);
      showResult({
        title: "Lien copié ✅",
        text: "Colle-le dans votre groupe Messenger/Discord !",
      });
      Audio.success();
    }
  } catch (_) {}
});

// ===== Toggles
soundToggle.addEventListener("change", () => {
  soundOn = soundToggle.checked;
  if (soundOn) Audio.blip();
});
vibeToggle.addEventListener("change", () => {
  vibeOn = vibeToggle.checked;
  if (vibeOn) vibrate([18]);
});

// ===== Règles
openRulesBtn.addEventListener("click", openModal);

// Initial faces
renderDie(dieA, 1);
renderDie(dieB, 1);

// ===== Lancer
async function rollDice() {
  const now = Date.now();
  if (now - lastRollTime < ROLL_COOLDOWN_MS) return;
  lastRollTime = now;

  Audio.thump();
  vibrate([10, 40, 12]);

  const jitterMS = 560;
  const jitter = setInterval(() => {
    const r1 = randomFace();
    const r2 = randomFace();
    renderDie(dieA, r1);
    renderDie(dieB, r2);
    animateRoll(dieA);
    animateRoll(dieB);
  }, 100);

  await sleep(jitterMS);
  clearInterval(jitter);

  const a = randomFace();
  const b = randomFace();
  renderDie(dieA, a);
  renderDie(dieB, b);
  animateRoll(dieA);
  animateRoll(dieB);

  handleOutcome(a, b);
}

function handleOutcome(a, b) {
  // Doubles
  if (a === b) {
    doubleStreak += 1;

    if (a === 6) {
      showResult({
        title: "👑 6-6 — Le Roi",
        text: "Distribuez 6 gorgées et rejouez. Le lanceur devient le Roi : on le vouvoie et on le respecte (pas d’insulte).",
      });
      Audio.success();
    } else {
      const gorg = a;
      showResult({
        title: `✨ Double ${a}`,
        text: `Distribuez ${gorg} gorgée${
          gorg > 1 ? "s" : ""
        }. Vous rejouez ! (Doubles d’affilée : ${doubleStreak}/3)`,
      });
      Audio.success();
    }

    if (doubleStreak >= 3) {
      Audio.apero();
      vibrate([25, 25, 25, 25, 25]);
      setTimeout(() => {
        const rule = prompt(
          "3 doubles de suite ! Invente une nouvelle règle :"
        );
        if (rule && rule.trim()) houseRules.push(rule.trim());
      }, 10);
      doubleStreak = 0;
    }
    return;
  } else {
    doubleStreak = 0;
  }

  // Combinaisons nommées
  const combo = findCombo(a, b);
  if (combo) {
    showResult({ title: combo.title, text: combo.text });

    if (combo.key === "5-1") {
      aperoConfetti();
      Audio.apero();
    } else if (combo.key === "2-1") {
      peronneActive = true;
      Audio.bad();
    } else if (combo.key === "5-2") {
      Audio.react52();
      vibrate([12, 40, 12]);
    } else if (combo.key === "6-2") {
      Audio.react62();
      vibrate([12, 40, 12]);
    } else if (combo.key === "4-1") {
      Audio.catin();
    } else {
      Audio.blip();
    }
  } else {
    // Péronne sur 3
    if (peronneActive && (a === 3 || b === 3)) {
      showResult({
        title: "🥤 Le Péronne boit (3 sorti) !",
        text: "À chaque 3 tant que le Péronne est actif, il/elle boit.",
      });
      Audio.bad();
    } else {
      showResult({
        title: `🎲 ${a} - ${b}`,
        text: "Pas de combo spéciale. Au suivant !",
      });
      Audio.blip();
    }
  }
}

// Interactions
rollBtn.addEventListener("click", rollDice);
document.getElementById("diceBoard").addEventListener("click", () => {
  if (!rulesModal.classList.contains("hidden")) return;
  rollDice();
});

// Ouverture des règles au premier passage (par session)
if (!sessionStorage.getItem("seenRules")) {
  setTimeout(openModal, 300);
  sessionStorage.setItem("seenRules", "1");
}

// Boutons de fermeture modale
document
  .querySelectorAll("#rulesModal [data-close]")
  .forEach((btn) => btn.addEventListener("click", closeModal));

/* ===== Debug console =====
   Utilisation : lancer(3,3) -> simule 3-3
*/
window.lancer = (a, b) => {
  const va = Math.max(1, Math.min(6, parseInt(a, 10) || 1));
  const vb = Math.max(1, Math.min(6, parseInt(b, 10) || 1));
  renderDie(dieA, va);
  renderDie(dieB, vb);
  animateRoll(dieA);
  animateRoll(dieB);
  handleOutcome(va, vb);
  return { a: va, b: vb };
};
