/* =========================================================
   Taman Hitung Interaktif — Core App & 4 Mini-Games
   SD Negeri 172/III Pesisir Bukit | Create by : Yoyi febra
   ========================================================= */

(() => {
  "use strict";

  // ---------- GLOBAL STATE ----------
  const state = {
    currentScreen: "home", // home | chain | maze | balance | balloon | duel
    level: "easy",         // easy | medium | hard
    activeCleanup: null,
    teamRedName: "TIM MERAH",
    teamBlueName: "TIM BIRU",
  };

  const LEVEL_LABELS = {
    easy: "Mudah (Kls 1–2)",
    medium: "Sedang (Kls 3–4)",
    hard: "Sulit (Kls 5–6)",
  };

  const GAME_TITLES = {
    home: "Taman Hitung Interaktif",
    chain: "Rantai Hitung",
    maze: "Labirin Hitung",
    balance: "Timbangan Ajaib",
    balloon: "Letuskan Balon",
    duel: "Duel 2 Tim",
  };

  // ---------- DOM REFS ----------
  const $ = (id) => document.getElementById(id);
  const topbarTitle = $("topbar-title");
  const btnHome = $("btn-home");
  const gameHud = $("game-hud");
  const ingameLevelSwitcher = $("ingame-level-switcher");
  const btnSound = $("btn-sound");
  const iconSoundOn = $("icon-sound-on");
  const iconSoundOff = $("icon-sound-off");
  const btnFullscreen = $("btn-fullscreen");
  const iconFsEnter = $("icon-fs-enter");
  const iconFsExit = $("icon-fs-exit");
  const resultModal = $("result-modal");
  const modalStars = $("modal-stars");
  const modalTitle = $("modal-title");
  const modalMessage = $("modal-message");
  const modalScoreBox = $("modal-score-box");
  const btnModalReplay = $("btn-modal-replay");
  const btnModalHome = $("btn-modal-home");
  const toastEl = $("toast");

  // ---------- UTILITIES ----------
  const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  function pickNextIndex(lastIdx, count) {
    if (count <= 1) return 0;
    if (lastIdx < 0) return randInt(0, count - 1);
    const pool = [];
    for (let i = 0; i < count; i++) {
      if (i !== lastIdx) pool.push(i);
    }
    return pick(pool);
  }
  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  let toastTimer = null;
  function showToast(msg, duration = 2200) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), duration);
  }

  function setHud(pills) {
    gameHud.innerHTML = "";
    pills.forEach((p) => {
      const el = document.createElement("div");
      el.className = "hud-pill";
      el.textContent = p;
      gameHud.appendChild(el);
    });
  }

  function generateDistractors(answer, count, minVal = 0) {
    const set = new Set([answer]);
    const offsets = [-10, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 8, 10];
    let guard = 0;
    while (set.size < count + 1 && guard < 120) {
      guard++;
      const candidate = answer + pick(offsets);
      if (candidate >= minVal && candidate !== answer) {
        set.add(candidate);
      }
    }
    while (set.size < count + 1) {
      const candidate = randInt(minVal, Math.max(answer + 15, minVal + 20));
      if (candidate !== answer) set.add(candidate);
    }
    set.delete(answer);
    return Array.from(set).slice(0, count);
  }

  function generateEquation(level) {
    if (level === "easy") {
      if (Math.random() < 0.55) {
        const a = randInt(2, 15);
        const b = randInt(1, 12);
        return { text: `${a} + ${b} = ?`, answer: a + b };
      }
      const a = randInt(6, 24);
      const b = randInt(1, a - 1);
      return { text: `${a} − ${b} = ?`, answer: a - b };
    }
    if (level === "medium") {
      const mode = randInt(1, 3);
      if (mode === 1) {
        const a = randInt(12, 42);
        const b = randInt(7, 29);
        return { text: `${a} + ${b} = ?`, answer: a + b };
      }
      if (mode === 2) {
        const a = randInt(22, 65);
        const b = randInt(8, a - 5);
        return { text: `${a} − ${b} = ?`, answer: a - b };
      }
      const a = randInt(2, 9);
      const b = randInt(2, 9);
      return { text: `${a} × ${b} = ?`, answer: a * b };
    }
    // hard
    const mode = randInt(1, 4);
    if (mode === 1) {
      const a = randInt(28, 75);
      const b = randInt(15, 48);
      return { text: `${a} + ${b} = ?`, answer: a + b };
    }
    if (mode === 2) {
      const a = randInt(45, 98);
      const b = randInt(16, a - 12);
      return { text: `${a} − ${b} = ?`, answer: a - b };
    }
    if (mode === 3) {
      const a = randInt(4, 12);
      const b = randInt(3, 12);
      return { text: `${a} × ${b} = ?`, answer: a * b };
    }
    const divisor = randInt(2, 9);
    const quotient = randInt(3, 12);
    const dividend = divisor * quotient;
    return { text: `${dividend} ÷ ${divisor} = ?`, answer: quotient };
  }

  // ---------- CONFETTI ----------
  const confettiCanvas = $("confetti-canvas");
  const confettiCtx = confettiCanvas.getContext("2d");
  let confettiParticles = [];
  let confettiRaf = null;

  function launchConfetti() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
    const colors = ["#0EA5E9", "#22C55E", "#F59E0B", "#EC4899", "#8B5CF6", "#F43F5E"];
    confettiParticles = Array.from({ length: 110 }, () => ({
      x: Math.random() * confettiCanvas.width,
      y: -20 - Math.random() * 180,
      w: randInt(8, 15),
      h: randInt(6, 12),
      vx: (Math.random() - 0.5) * 5,
      vy: 3 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.25,
      color: pick(colors),
    }));
    if (confettiRaf) cancelAnimationFrame(confettiRaf);
    const step = () => {
      confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
      let alive = false;
      for (const p of confettiParticles) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.y < confettiCanvas.height + 30) alive = true;
        confettiCtx.save();
        confettiCtx.translate(p.x, p.y);
        confettiCtx.rotate(p.rot);
        confettiCtx.fillStyle = p.color;
        confettiCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        confettiCtx.restore();
      }
      if (alive) {
        confettiRaf = requestAnimationFrame(step);
      } else {
        confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
      }
    };
    confettiRaf = requestAnimationFrame(step);
  }

  // ---------- VICTORY MODAL ----------
  function showResultModal({ stars = 3, title = "Hebat Sekali!", message = "", scoreText = "" }) {
    modalStars.textContent = "⭐".repeat(stars) + "☆".repeat(Math.max(0, 3 - stars));
    modalTitle.textContent = title;
    modalMessage.textContent = message;
    modalScoreBox.textContent = scoreText;
    resultModal.classList.remove("hidden");
    if (stars >= 2) {
      SoundFX.win();
      launchConfetti();
    } else {
      SoundFX.step();
    }
  }

  function hideResultModal() {
    resultModal.classList.add("hidden");
  }

  // ---------- NAVIGATION & LEVEL SYNC ----------
  function syncLevelUI() {
    document.querySelectorAll("#home-level-switcher .diff-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.level === state.level);
    });
    document.querySelectorAll("#ingame-level-switcher .lvl-chip").forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.level === state.level);
    });
  }

  function navigateTo(screenName) {
    hideResultModal();
    if (state.activeCleanup) {
      state.activeCleanup();
      state.activeCleanup = null;
    }
    state.currentScreen = screenName;
    document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
    $(`screen-${screenName}`).classList.add("active");

    const isHome = screenName === "home";
    btnHome.classList.toggle("hidden", isHome);
    ingameLevelSwitcher.classList.toggle("hidden", isHome);
    topbarTitle.textContent = GAME_TITLES[screenName] || "Taman Hitung Interaktif";
    if (isHome) {
      gameHud.innerHTML = "";
    } else {
      startActiveGame();
    }
  }

  function startActiveGame() {
    hideResultModal();
    if (state.activeCleanup) {
      state.activeCleanup();
      state.activeCleanup = null;
    }
    if (state.currentScreen === "chain") ChainGame.start(state.level);
    else if (state.currentScreen === "maze") MazeGame.start(state.level);
    else if (state.currentScreen === "balance") BalanceGame.start(state.level);
    else if (state.currentScreen === "balloon") BalloonGame.start(state.level);
    else if (state.currentScreen === "duel") DuelGame.start(state.level);
  }

  // =========================================================
  // GAME 1: RANTAI HITUNG (MATH CHAIN)
  // =========================================================
  const ChainGame = (() => {
    const svgWrap = $("chain-svg-wrap");
    const eqEl = $("chain-equation");
    const displayEl = $("chain-input-display");
    const promptEl = $("chain-prompt");

    let nodes = []; // [{value, opText, x, y, color}]
    let activeIndex = 1; // index 1 .. nodes.length - 2 (0 is Start, last is Finish)
    let inputStr = "";
    let mistakes = 0;
    let lastThemeIdx = -1;
    let currentTheme = null;

    const CHAIN_THEMES = [
      {
        id: "snake",
        name: "🐍 Ular Kosmik",
        prompt: "Bantu Ular Kosmik melata dari Kepala hingga Ekor dengan menghitung panah!",
        bodyColor: "#15803D",
        bodyGlow: "#4ADE80",
        accent: "#FACC15",
        startLabel: "🐍 START",
        finishLabel: "✨ EKOR",
      },
      {
        id: "train",
        name: "🚂 Kereta Roket",
        prompt: "Nyalakan setiap gerbong Kereta Roket dari Lokomotif hingga Stasiun Planet!",
        bodyColor: "#1D4ED8",
        bodyGlow: "#38BDF8",
        accent: "#FACC15",
        startLabel: "🚀 LOKO",
        finishLabel: "🪐 STASIUN",
      },
      {
        id: "orbit",
        name: "🌌 Orbit Galaksi",
        prompt: "Ikuti lintasan Orbit Galaksi melingkar sampai mendarat di Planet Tujuan!",
        bodyColor: "#6D28D9",
        bodyGlow: "#C084FC",
        accent: "#FDE047",
        startLabel: "🛸 START",
        finishLabel: "🌟 INTI",
      },
      {
        id: "meteor",
        name: "☄️ Jembatan Meteor",
        prompt: "Lompati batu meteor bergelombang satu per satu hingga Planet Cincin!",
        bodyColor: "#C2410C",
        bodyGlow: "#FB923C",
        accent: "#FACC15",
        startLabel: "👨‍🚀 MULAI",
        finishLabel: "🪐 FINISH",
      },
    ];

    const RING_COLORS = [
      "#2DD4BF", "#FACC15", "#C084FC", "#4ADE80", "#38BDF8",
      "#FB7185", "#F59E0B", "#A78BFA", "#34D399", "#60A5FA",
      "#F472B6", "#FBBF24", "#22D3EE", "#86EFAC"
    ];

    function layoutNodes(list, themeId, level) {
      const n = list.length;
      if (themeId === "orbit") {
        // Elliptical inward spiral inside 900x520
        const cx = 450;
        const cy = 265;
        list.forEach((item, idx) => {
          const t = idx / (n - 1);
          const angle = Math.PI * 1.05 + t * Math.PI * 2.55;
          const rx = 355 - t * 235;
          const ry = 195 - t * 130;
          item.x = Math.round(cx + Math.cos(angle) * rx);
          item.y = Math.round(cy + Math.sin(angle) * ry);
        });
        return;
      }

      if (themeId === "meteor") {
        // Flowing 2-row wave bridge (top wave left->right, bottom wave right->left)
        const half = Math.ceil(n / 2);
        const padX = 96;
        const usableW = 900 - padX * 2;
        list.forEach((item, idx) => {
          const isTop = idx < half;
          const rowCount = isTop ? half : n - half;
          const posInRow = isTop ? idx : idx - half;
          const frac = rowCount > 1 ? posInRow / (rowCount - 1) : 0.5;
          const xFrac = isTop ? frac : 1 - frac;
          const wave = Math.sin(frac * Math.PI * 2) * 34;
          item.x = Math.round(padX + xFrac * usableW);
          item.y = Math.round((isTop ? 135 : 375) + (isTop ? wave : -wave));
        });
        return;
      }

      // Snake & Train use serpentine S-curve rows (with organic wave for Snake)
      const cols = level === "easy" ? 3 : 4;
      const rows = Math.ceil(n / cols);
      const padX = 110;
      const padY = 92;
      const usableW = 900 - padX * 2;
      const usableH = 520 - padY * 2;
      const stepX = cols > 1 ? usableW / (cols - 1) : 0;
      const stepY = rows > 1 ? usableH / (rows - 1) : 0;

      list.forEach((item, idx) => {
        const row = Math.floor(idx / cols);
        const colInRow = idx % cols;
        const col = row % 2 === 0 ? colInRow : cols - 1 - colInRow;
        const waveOffset = themeId === "snake" ? Math.sin(idx * 1.4) * 18 : 0;
        item.x = Math.round(padX + col * stepX);
        item.y = Math.round(padY + row * stepY + waveOffset);
      });
    }

    function generateChain(level) {
      const totalSteps = level === "easy" ? 8 : level === "medium" ? 10 : 12;
      const startVal = level === "easy" ? randInt(2, 9) : level === "medium" ? randInt(4, 15) : randInt(6, 20);
      const maxVal = level === "easy" ? 30 : level === "medium" ? 75 : 120;

      const list = [{ value: startVal, opText: null }];
      let curr = startVal;

      for (let i = 0; i < totalSteps; i++) {
        let nextVal = curr;
        let opText = "+1";
        let tries = 0;

        while (tries < 40) {
          tries++;
          let op = "+";
          if (level === "easy") {
            op = Math.random() < 0.55 ? "+" : "-";
          } else if (level === "medium") {
            const r = Math.random();
            op = r < 0.42 ? "+" : r < 0.78 ? "-" : "×";
          } else {
            const r = Math.random();
            op = r < 0.34 ? "+" : r < 0.66 ? "-" : r < 0.84 ? "×" : "÷";
          }

          if (op === "+") {
            const n = level === "easy" ? randInt(2, 9) : randInt(3, 15);
            if (curr + n <= maxVal) {
              nextVal = curr + n;
              opText = `+${n}`;
              break;
            }
          } else if (op === "-") {
            const n = level === "easy" ? randInt(1, 8) : randInt(3, 14);
            if (curr - n >= 1) {
              nextVal = curr - n;
              opText = `−${n}`;
              break;
            }
          } else if (op === "×") {
            const n = randInt(2, 4);
            if (curr >= 2 && curr * n <= maxVal) {
              nextVal = curr * n;
              opText = `×${n}`;
              break;
            }
          } else if (op === "÷") {
            const divisors = [2, 3, 4, 5].filter((d) => curr > d && curr % d === 0);
            if (divisors.length > 0) {
              const d = pick(divisors);
              nextVal = curr / d;
              opText = `÷${d}`;
              break;
            }
          }
        }

        if (nextVal === curr) {
          if (curr + 4 <= maxVal) {
            nextVal = curr + 4;
            opText = "+4";
          } else {
            nextVal = Math.max(1, curr - 4);
            opText = `−${curr - nextVal}`;
          }
        }

        list.push({ value: nextVal, opText });
        curr = nextVal;
      }

      layoutNodes(list, currentTheme.id, level);
      list.forEach((item, idx) => {
        item.color = RING_COLORS[idx % RING_COLORS.length];
        item.filled = idx === 0 || idx === list.length - 1;
      });

      return list;
    }

    function buildSmoothPathD(pts) {
      if (pts.length < 2) return "";
      let d = `M ${pts[0].x} ${pts[0].y}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const mx = (p0.x + p1.x) / 2;
        const my = (p0.y + p1.y) / 2;
        d += ` Q ${p0.x} ${p0.y}, ${mx} ${my}`;
      }
      const last = pts[pts.length - 1];
      d += ` T ${last.x} ${last.y}`;
      return d;
    }

    function renderThemeBackdrop(theme, r) {
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const smoothD = buildSmoothPathD(nodes);

      if (theme.id === "snake") {
        // Thick glowing cosmic snake body + cute snake head & rattle tail
        return `
          <g class="theme-deco">
            <path d="${smoothD}" fill="none" stroke="rgba(34, 197, 94, 0.25)" stroke-width="${r * 1.9}" stroke-linecap="round" stroke-linejoin="round" />
            <path d="${smoothD}" fill="none" stroke="#15803D" stroke-width="${r * 1.38}" stroke-linecap="round" stroke-linejoin="round" />
            <path d="${smoothD}" fill="none" stroke="#4ADE80" stroke-width="${r * 0.55}" stroke-dasharray="14 16" stroke-linecap="round" opacity="0.55" />
            <!-- Cute snake tongue & eyes on Start -->
            <path d="M ${first.x - r - 4} ${first.y} L ${first.x - r - 24} ${first.y - 7} M ${first.x - r - 14} ${first.y - 3} L ${first.x - r - 24} ${first.y + 8}"
              stroke="#FB7185" stroke-width="4" stroke-linecap="round" />
            <circle cx="${first.x - 16}" cy="${first.y - r + 4}" r="9" fill="#FFFFFF" stroke="#0F172A" stroke-width="2" />
            <circle cx="${first.x - 18}" cy="${first.y - r + 4}" r="4.5" fill="#0F172A" />
            <circle cx="${first.x + 14}" cy="${first.y - r + 4}" r="9" fill="#FFFFFF" stroke="#0F172A" stroke-width="2" />
            <circle cx="${first.x + 12}" cy="${first.y - r + 4}" r="4.5" fill="#0F172A" />
            <!-- Glowing tail tip -->
            <path d="M ${last.x + r - 4} ${last.y} Q ${last.x + r + 26} ${last.y - 16} ${last.x + r + 34} ${last.y + 6}"
              fill="none" stroke="#FACC15" stroke-width="10" stroke-linecap="round" />
          </g>
        `;
      }

      if (theme.id === "train") {
        // Glowing star railway track + rocket thrusters at Start
        return `
          <g class="theme-deco">
            <path d="${smoothD}" fill="none" stroke="rgba(56, 189, 248, 0.25)" stroke-width="34" stroke-linecap="round" />
            <path d="${smoothD}" fill="none" stroke="#38BDF8" stroke-width="10" stroke-dasharray="10 12" stroke-linecap="round" opacity="0.7" />
            <!-- Rocket flame behind Start -->
            <polygon points="${first.x - r - 2},${first.y - 14} ${first.x - r - 36},${first.y} ${first.x - r - 2},${first.y + 14}"
              fill="#F97316" opacity="0.9" />
            <polygon points="${first.x - r - 2},${first.y - 7} ${first.x - r - 22},${first.y} ${first.x - r - 2},${first.y + 7}"
              fill="#FDE047" />
          </g>
        `;
      }

      if (theme.id === "orbit") {
        // Concentric glowing galaxy orbit rings
        return `
          <g class="theme-deco" opacity="0.45">
            <ellipse cx="450" cy="265" rx="360" ry="198" fill="none" stroke="#C084FC" stroke-width="2.5" stroke-dasharray="10 10" />
            <ellipse cx="450" cy="265" rx="250" ry="138" fill="none" stroke="#FACC15" stroke-width="2" stroke-dasharray="8 10" />
            <ellipse cx="450" cy="265" rx="140" ry="78" fill="none" stroke="#38BDF8" stroke-width="2" stroke-dasharray="6 8" />
            <text x="64" y="72" font-size="34">🪐</text>
            <text x="804" y="472" font-size="34">👨‍🚀</text>
          </g>
        `;
      }

      // meteor bridge
      return `
        <g class="theme-deco">
          <path d="${smoothD}" fill="none" stroke="rgba(251, 146, 60, 0.28)" stroke-width="22" stroke-linecap="round" />
          <text x="52" y="476" font-size="36" opacity="0.65">☄️</text>
          <text x="808" y="82" font-size="38" opacity="0.65">🪐</text>
          <text x="432" y="268" font-size="32" opacity="0.5">👨‍🚀</text>
        </g>
      `;
    }

    function renderSVG() {
      const lastIdx = nodes.length - 1;
      const r = nodes.length <= 9 ? 40 : 35;

      let arrowsHtml = "";
      for (let i = 0; i < lastIdx; i++) {
        const a = nodes[i];
        const b = nodes[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 1;
        const ux = dx / dist;
        const uy = dy / dist;
        const x1 = a.x + ux * (r + 4);
        const y1 = a.y + uy * (r + 4);
        const x2 = b.x - ux * (r + 11);
        const y2 = b.y - uy * (r + 11);

        const midX = (x1 + x2) / 2;
        const midY = (y1 + y2) / 2;
        const isCurrentEdge = i + 1 === activeIndex;
        const strokeColor = i + 1 < activeIndex ? "#4ADE80" : isCurrentEdge ? "#FACC15" : "#E2E8F0";

        const isHorizontal = Math.abs(dx) > Math.abs(dy);
        const lblX = isHorizontal ? midX : midX + (a.x > 450 ? -40 : 40);
        const lblY = isHorizontal ? midY - 22 : midY + 5;

        arrowsHtml += `
          <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
            stroke="${strokeColor}" stroke-width="${isCurrentEdge ? 6 : 4}"
            stroke-linecap="round" marker-end="url(#${isCurrentEdge ? "arrow-active" : i + 1 < activeIndex ? "arrow-done" : "arrow-idle"})" />
          <g transform="translate(${lblX}, ${lblY})">
            <rect x="-31" y="-16" width="62" height="30" rx="11"
              fill="${isCurrentEdge ? "#FACC15" : i + 1 < activeIndex ? "#14532D" : "#0F172A"}"
              stroke="${strokeColor}" stroke-width="2.5" />
            <text x="0" y="6" text-anchor="middle" font-size="19" font-weight="900"
              fill="${isCurrentEdge ? "#0F172A" : strokeColor}">${b.opText}</text>
          </g>
        `;
      }

      let nodesHtml = "";
      nodes.forEach((n, idx) => {
        const isStart = idx === 0;
        const isFinish = idx === lastIdx;
        const isActive = idx === activeIndex;
        const isDone = !isStart && !isFinish && n.filled;
        const isTrainCar = currentTheme.id === "train";

        if (isStart) {
          nodesHtml += `
            <g class="chain-node">
              <text x="${n.x}" y="${n.y - r - 14}" text-anchor="middle" font-size="16" font-weight="900" fill="#FDE047">${currentTheme.startLabel}</text>
              <rect x="${n.x - r}" y="${n.y - r}" width="${r * 2}" height="${r * 2}" rx="${currentTheme.id === "snake" ? r : 16}"
                fill="#FACC15" stroke="#FEF08A" stroke-width="4" />
              <text x="${n.x}" y="${n.y + 11}" text-anchor="middle" font-size="29" font-weight="900" fill="#0F172A">${n.value}</text>
            </g>
          `;
        } else if (isFinish) {
          const allReady = activeIndex === lastIdx;
          nodesHtml += `
            <g class="chain-node">
              <text x="${n.x}" y="${n.y + r + 24}" text-anchor="middle" font-size="16" font-weight="900" fill="#4ADE80">${currentTheme.finishLabel}</text>
              <circle cx="${n.x}" cy="${n.y}" r="${r + 3}"
                fill="${allReady ? "#22C55E" : "#14532D"}" stroke="#4ADE80" stroke-width="5" />
              <text x="${n.x}" y="${n.y + 11}" text-anchor="middle" font-size="29" font-weight="900"
                fill="#FFFFFF">${n.value}</text>
            </g>
          `;
        } else {
          const fill = isDone ? "#14532D" : isActive ? "#292211" : "#0F172A";
          const stroke = isDone ? "#4ADE80" : isActive ? "#FACC15" : n.color;
          const textVal = isDone ? n.value : isActive && inputStr ? inputStr : "?";
          const textColor = isDone ? "#86EFAC" : isActive ? "#FDE047" : "#94A3B8";
          const shapeMarkup = isTrainCar
            ? `<rect x="${n.x - r}" y="${n.y - r + 4}" width="${r * 2}" height="${r * 2 - 8}" rx="14" fill="${fill}" stroke="${stroke}" stroke-width="${isActive ? 6 : 4.5}" />
               <circle cx="${n.x - 16}" cy="${n.y + r - 2}" r="6" fill="#FACC15" />
               <circle cx="${n.x + 16}" cy="${n.y + r - 2}" r="6" fill="#FACC15" />`
            : `<circle cx="${n.x}" cy="${n.y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${isActive ? 6 : 4.5}" />`;

          nodesHtml += `
            <g class="chain-node ${isActive ? "chain-node-active" : ""}" data-idx="${idx}">
              ${shapeMarkup}
              <text x="${n.x}" y="${n.y + 10}" text-anchor="middle" font-size="27" font-weight="900" fill="${textColor}">${textVal}</text>
            </g>
          `;
        }
      });

      svgWrap.innerHTML = `
        <svg class="chain-svg" viewBox="0 0 900 520" preserveAspectRatio="xMidYMid meet">
          <defs>
            <marker id="arrow-idle" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#E2E8F0" />
            </marker>
            <marker id="arrow-active" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#FACC15" />
            </marker>
            <marker id="arrow-done" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#4ADE80" />
            </marker>
          </defs>
          ${renderThemeBackdrop(currentTheme, r)}
          ${arrowsHtml}
          ${nodesHtml}
        </svg>
      `;
    }

    function updateActivePanel() {
      const lastIdx = nodes.length - 1;
      const totalToFill = lastIdx - 1;
      setHud([
        `${currentTheme.name}`,
        `📊 ${Math.min(activeIndex, totalToFill)} / ${totalToFill}`,
        `🎯 Finish: ${nodes[lastIdx].value}`,
      ]);

      if (activeIndex < lastIdx) {
        const prev = nodes[activeIndex - 1];
        const curr = nodes[activeIndex];
        eqEl.textContent = `${prev.value} ${curr.opText.replace("+", "+ ").replace("−", "− ").replace("×", "× ").replace("÷", "÷ ")} = ?`;
        displayEl.textContent = inputStr || "?";
      } else {
        eqEl.textContent = "Selesai! 🎉";
        displayEl.textContent = nodes[lastIdx].value;
      }
    }

    function checkAnswer() {
      if (!inputStr) {
        SoundFX.tap();
        showToast("Masukkan angka dulu ya!");
        return;
      }
      const typed = parseInt(inputStr, 10);
      const target = nodes[activeIndex].value;
      const lastIdx = nodes.length - 1;

      if (typed === target) {
        SoundFX.correct();
        nodes[activeIndex].filled = true;
        inputStr = "";
        activeIndex++;

        // Check if we reached the Finish node!
        if (activeIndex === lastIdx) {
          const prev = nodes[lastIdx - 1];
          const fin = nodes[lastIdx];
          promptEl.textContent = `Cocok! ${prev.value} ${fin.opText} = ${fin.value} (Finish)! 🎉`;
          renderSVG();
          updateActivePanel();
          const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
          setTimeout(() => {
            showResultModal({
              stars,
              title: "Rantai Hitung Tuntas!",
              message: `Hebat! Semua hitungan tepat sampai angka Finish (${fin.value})!`,
              scoreText: `Level ${LEVEL_LABELS[state.level]} • Kesalahan: ${mistakes}`,
            });
          }, 550);
          return;
        }

        renderSVG();
        updateActivePanel();
      } else {
        mistakes++;
        SoundFX.wrong();
        displayEl.classList.remove("shake");
        void displayEl.offsetWidth;
        displayEl.classList.add("shake");
        showToast("Belum tepat, yuk hitung pelan-pelan lagi!");
        inputStr = "";
        setTimeout(() => {
          displayEl.textContent = "?";
          renderSVG();
        }, 380);
      }
    }

    function handleKey(key) {
      if (state.currentScreen !== "chain") return;
      if (activeIndex >= nodes.length - 1) return;

      if (key === "backspace") {
        SoundFX.tap();
        inputStr = inputStr.slice(0, -1);
      } else if (key === "enter") {
        checkAnswer();
        return;
      } else if (/^\d$/.test(key)) {
        if (inputStr.length < 3) {
          SoundFX.tap();
          inputStr += key;
        }
      }
      updateActivePanel();
      renderSVG();
    }

    function giveHint() {
      if (activeIndex >= nodes.length - 1) return;
      SoundFX.step();
      const prev = nodes[activeIndex - 1];
      const curr = nodes[activeIndex];
      showToast(`💡 Petunjuk: Hitung ${prev.value} ${curr.opText}, lalu tekan ✓ Cek!`, 3000);
    }

    function start(level) {
      lastThemeIdx = pickNextIndex(lastThemeIdx, CHAIN_THEMES.length);
      currentTheme = CHAIN_THEMES[lastThemeIdx];
      nodes = generateChain(level);
      activeIndex = 1;
      inputStr = "";
      mistakes = 0;
      promptEl.textContent = currentTheme.prompt;
      renderSVG();
      updateActivePanel();

      const onKeyDown = (e) => {
        if (e.key >= "0" && e.key <= "9") handleKey(e.key);
        else if (e.key === "Backspace") handleKey("backspace");
        else if (e.key === "Enter") handleKey("enter");
      };
      window.addEventListener("keydown", onKeyDown);
      state.activeCleanup = () => window.removeEventListener("keydown", onKeyDown);
    }

    // Bind keypad & buttons once
    $("chain-numpad").addEventListener("click", (e) => {
      const btn = e.target.closest(".num-key");
      if (!btn) return;
      handleKey(btn.dataset.key);
    });
    $("btn-chain-hint").addEventListener("click", giveHint);
    $("btn-chain-new").addEventListener("click", () => {
      SoundFX.tap();
      start(state.level);
    });

    return { start };
  })();

  // =========================================================
  // GAME 2: LABIRIN HITUNG (MATH MAZE)
  // =========================================================
  const MazeGame = (() => {
    const gridEl = $("maze-grid");
    const boardWrap = gridEl.parentElement;
    const qEl = $("maze-question");

    const MAZE_THEMES = [
      { id: "moon", name: "🌙 Bulan Emas", cls: "", hero: "👨‍🚀", heroLbl: "ASTRONOT", trail: "✨", goal: "🌙", goalLbl: "BULAN" },
      { id: "mars", name: "🪐 Ekspedisi Mars", cls: "maze-theme-mars", hero: "🚀", heroLbl: "ROKET", trail: "🔥", goal: "🪐", goalLbl: "MARS" },
      { id: "nebula", name: "🛸 UFO Nebula", cls: "maze-theme-nebula", hero: "🛸", heroLbl: "UFO", trail: "💫", goal: "🌟", goalLbl: "BINTANG" },
      { id: "ice", name: "🛰️ Bintang Es", cls: "maze-theme-ice", hero: "🛰️", heroLbl: "SATELIT", trail: "❄️", goal: "💎", goalLbl: "KRISTAL" },
    ];

    let rows = 4;
    let cols = 4;
    let path = []; // [{r, c}]
    let stepIndex = 0;
    let currentEq = null;
    let cellNumbers = [];
    let mistakes = 0;
    let lastThemeIdx = -1;
    let currentTheme = MAZE_THEMES[0];

    function buildPath(rCount, cCount) {
      // Generate a monotonic-ish random path from (0,0) to (rCount-1, cCount-1)
      const p = [{ r: 0, c: 0 }];
      const visited = new Set(["0,0"]);
      let r = 0;
      let c = 0;
      let guard = 0;

      while ((r !== rCount - 1 || c !== cCount - 1) && guard < 200) {
        guard++;
        const moves = [];
        if (c + 1 < cCount && !visited.has(`${r},${c + 1}`)) moves.push({ r, c: c + 1, w: 3 });
        if (r + 1 < rCount && !visited.has(`${r + 1},${c}`)) moves.push({ r: r + 1, c, w: 3 });
        if (r - 1 >= 0 && !visited.has(`${r - 1},${c}`) && c < cCount - 1) moves.push({ r: r - 1, c, w: 1 });

        if (moves.length === 0) break;
        const chosen = pick(moves);
        r = chosen.r;
        c = chosen.c;
        visited.add(`${r},${c}`);
        p.push({ r, c });
      }
      return p;
    }

    function prepareStep() {
      currentEq = generateEquation(state.level);
      qEl.textContent = currentEq.text;

      const cur = path[stepIndex];
      const next = path[stepIndex + 1];

      // Initialize random filler numbers for all cells
      cellNumbers = Array.from({ length: rows }, () =>
        Array.from({ length: cols }, () => randInt(2, state.level === "easy" ? 28 : 85))
      );

      // Assign exact answer to next cell and unique distractors to other unvisited neighbors
      cellNumbers[next.r][next.c] = currentEq.answer;

      const dirs = [
        { dr: -1, dc: 0 },
        { dr: 1, dc: 0 },
        { dr: 0, dc: -1 },
        { dr: 0, dc: 1 },
      ];
      const visitedSet = new Set(path.slice(0, stepIndex + 1).map((p) => `${p.r},${p.c}`));
      const otherNeighbors = dirs
        .map((d) => ({ r: cur.r + d.dr, c: cur.c + d.dc }))
        .filter(
          (pos) =>
            pos.r >= 0 &&
            pos.r < rows &&
            pos.c >= 0 &&
            pos.c < cols &&
            !visitedSet.has(`${pos.r},${pos.c}`) &&
            !(pos.r === next.r && pos.c === next.c)
        );

      const distractors = generateDistractors(currentEq.answer, otherNeighbors.length, 1);
      otherNeighbors.forEach((pos, i) => {
        cellNumbers[pos.r][pos.c] = distractors[i];
      });

      renderGrid();
    }

    function renderGrid() {
      const cur = path[stepIndex];
      const goal = path[path.length - 1];
      const visitedSet = new Set(path.slice(0, stepIndex + 1).map((p) => `${p.r},${p.c}`));

      setHud([
        currentTheme.name,
        `${currentTheme.hero} Langkah ${stepIndex} / ${path.length - 1}`,
      ]);

      gridEl.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
      gridEl.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
      gridEl.innerHTML = "";

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cell = document.createElement("button");
          cell.type = "button";
          cell.className = "maze-cell";

          const isCurrent = r === cur.r && c === cur.c;
          const isGoal = r === goal.r && c === goal.c;
          const isVisited = visitedSet.has(`${r},${c}`);
          const isNeighbor = Math.abs(r - cur.r) + Math.abs(c - cur.c) === 1 && !isVisited;

          if (isCurrent) {
            cell.classList.add("current");
            cell.innerHTML = `<span class="cell-badge">${currentTheme.heroLbl}</span><span class="cell-emoji">${currentTheme.hero}</span>`;
            cell.disabled = true;
          } else if (isVisited) {
            cell.classList.add("visited");
            cell.innerHTML = `<span class="cell-emoji">${currentTheme.trail}</span>`;
            cell.disabled = true;
          } else if (isNeighbor) {
            cell.classList.add("candidate");
            if (isGoal) cell.classList.add("goal");
            cell.innerHTML = `${isGoal ? `<span class="cell-badge">${currentTheme.goal} ${currentTheme.goalLbl}</span>` : ""}<span>${cellNumbers[r][c]}</span>`;
            cell.addEventListener("click", () => handleCellTap(r, c, cell));
          } else if (isGoal) {
            cell.classList.add("goal");
            cell.innerHTML = `<span class="cell-badge">${currentTheme.goalLbl}</span><span class="cell-emoji">${currentTheme.goal}</span>`;
            cell.disabled = true;
          } else {
            cell.innerHTML = `<span style="opacity:0.35">${cellNumbers[r][c]}</span>`;
            cell.disabled = true;
          }

          gridEl.appendChild(cell);
        }
      }
    }

    function handleCellTap(r, c, cellEl) {
      const next = path[stepIndex + 1];
      if (r === next.r && c === next.c) {
        SoundFX.correct();
        stepIndex++;
        if (stepIndex === path.length - 1) {
          renderGrid();
          const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
          setTimeout(() => {
            showResultModal({
              stars,
              title: "Astronot Tiba di Planet!",
              message: "Keren sekali! Kamu berhasil memandu astronot melewati labirin galaksi!",
              scoreText: `Total Langkah: ${path.length - 1} • Kesalahan: ${mistakes}`,
            });
          }, 420);
        } else {
          prepareStep();
        }
      } else {
        mistakes++;
        SoundFX.wrong();
        cellEl.classList.remove("wrong");
        void cellEl.offsetWidth;
        cellEl.classList.add("wrong");
        showToast("Ups, bukan jalur yang itu! Coba hitung lagi ya.");
      }
    }

    function start(level) {
      lastThemeIdx = pickNextIndex(lastThemeIdx, MAZE_THEMES.length);
      currentTheme = MAZE_THEMES[lastThemeIdx];
      boardWrap.classList.remove("maze-theme-mars", "maze-theme-nebula", "maze-theme-ice");
      if (currentTheme.cls) boardWrap.classList.add(currentTheme.cls);

      rows = level === "easy" ? 4 : level === "medium" ? 4 : 5;
      cols = level === "easy" ? 4 : 5;
      path = buildPath(rows, cols);
      stepIndex = 0;
      mistakes = 0;
      prepareStep();
    }

    $("btn-maze-new").addEventListener("click", () => {
      SoundFX.tap();
      start(state.level);
    });

    return { start };
  })();

  // =========================================================
  // GAME 3: TIMBANGAN AJAIB (BALANCE SCALE)
  // =========================================================
  const BalanceGame = (() => {
    const beamGroup = $("balance-beam-group");
    const leftPan = $("balance-left-pan");
    const rightPan = $("balance-right-pan");
    const leftText = $("balance-left-text");
    const rightText = $("balance-right-text");
    const choicesEl = $("balance-choices");
    const statusEl = $("balance-status");

    const TOTAL_ROUNDS = 5;
    let round = 1;
    let mistakes = 0;
    let puzzle = null;
    let locked = false;
    let lastThemeIdx = -1;
    let currentTheme = null;

    const BALANCE_THEMES = [
      {
        name: "👨‍🚀 Neraca Emas Astronot",
        stageBg: "radial-gradient(circle at center, #1E273D 0%, #0F1524 100%)",
        beamGrad: ["#FACC15", "#A16207"],
        leftBorder: "#FACC15",
        leftText: "#FDE047",
        rightBorder: "#38BDF8",
        rightText: "#7DD3FC",
        mascot: "👨‍🚀",
      },
      {
        name: "🛸 Timbangan UFO Plasma",
        stageBg: "radial-gradient(circle at center, #1D1236 0%, #0C071A 100%)",
        beamGrad: ["#C084FC", "#6D28D9"],
        leftBorder: "#E879F9",
        leftText: "#F5D0FE",
        rightBorder: "#34D399",
        rightText: "#6EE7B7",
        mascot: "🛸",
      },
      {
        name: "🚀 Neraca Kawah Mars",
        stageBg: "radial-gradient(circle at center, #331814 0%, #160A08 100%)",
        beamGrad: ["#FB923C", "#C2410C"],
        leftBorder: "#FDBA74",
        leftText: "#FED7AA",
        rightBorder: "#FACC15",
        rightText: "#FEF08A",
        mascot: "🚀",
      },
      {
        name: "🤖 Timbangan Robot Galaksi",
        stageBg: "radial-gradient(circle at center, #0D2926 0%, #071414 100%)",
        beamGrad: ["#34D399", "#047857"],
        leftBorder: "#4ADE80",
        leftText: "#BBF7D0",
        rightBorder: "#FACC15",
        rightText: "#FDE047",
        mascot: "🤖",
      },
    ];

    function applyBalanceTheme(theme) {
      const stage = $("balance-svg").parentElement;
      if (stage) stage.style.background = theme.stageBg;
      const stops = document.querySelectorAll("#woodGrad stop");
      if (stops.length >= 2) {
        stops[0].setAttribute("stop-color", theme.beamGrad[0]);
        stops[1].setAttribute("stop-color", theme.beamGrad[1]);
      }
      const leftRect = leftPan.querySelector("rect");
      const rightRect = rightPan.querySelector("rect");
      if (leftRect) leftRect.setAttribute("stroke", theme.leftBorder);
      if (rightRect) rightRect.setAttribute("stroke", theme.rightBorder);
      leftText.setAttribute("fill", theme.leftText);
      rightText.setAttribute("fill", theme.rightText);
      const mascotText = $("balance-svg").querySelector("text[font-size='26']");
      if (mascotText) mascotText.textContent = theme.mascot;
    }

    function createPuzzle(level) {
      if (level === "easy") {
        const missing = randInt(2, 12);
        const known = randInt(2, 12);
        const total = missing + known;
        const missingOnLeft = Math.random() < 0.65;
        return {
          missing,
          missingOnLeft,
          evalLeft: (x) => (missingOnLeft ? known + x : total),
          evalRight: (x) => (missingOnLeft ? total : known + x),
          formatLeft: (x) => (missingOnLeft ? `${known} + ${x}` : `${total}`),
          formatRight: (x) => (missingOnLeft ? `${total}` : `${known} + ${x}`),
          choiceCount: 4,
        };
      }
      if (level === "medium") {
        if (Math.random() < 0.5) {
          // a + ? = c + d
          const a = randInt(4, 15);
          const missing = randInt(3, 18);
          const total = a + missing;
          const c = randInt(3, total - 3);
          const d = total - c;
          return {
            missing,
            missingOnLeft: true,
            evalLeft: (x) => a + x,
            evalRight: () => total,
            formatLeft: (x) => `${a} + ${x}`,
            formatRight: () => `${c} + ${d}`,
            choiceCount: 5,
          };
        }
        // a × ? = total
        const a = randInt(2, 8);
        const missing = randInt(2, 9);
        const total = a * missing;
        return {
          missing,
          missingOnLeft: true,
          evalLeft: (x) => a * x,
          evalRight: () => total,
          formatLeft: (x) => `${a} × ${x}`,
          formatRight: () => `${total}`,
          choiceCount: 5,
        };
      }
      // hard: a × ? + b = total OR ? + c = d × e
      if (Math.random() < 0.5) {
        const d = randInt(3, 9);
        const e = randInt(4, 9);
        const total = d * e;
        const c = randInt(5, Math.min(20, total - 4));
        const missing = total - c;
        return {
          missing,
          missingOnLeft: true,
          evalLeft: (x) => x + c,
          evalRight: () => total,
          formatLeft: (x) => `${x} + ${c}`,
          formatRight: () => `${d} × ${e}`,
          choiceCount: 6,
        };
      }
      const a = randInt(3, 9);
      const missing = randInt(3, 11);
      const total = a * missing;
      return {
        missing,
        missingOnLeft: false,
        evalLeft: () => total,
        evalRight: (x) => a * x,
        formatLeft: () => `${total}`,
        formatRight: (x) => `${a} × ${x}`,
        choiceCount: 6,
      };
    }

    function setTilt(leftVal, rightVal) {
      const diff = rightVal - leftVal;
      const angle = Math.max(-16, Math.min(16, diff * 1.4));
      beamGroup.style.transform = `rotate(${angle}deg)`;
      leftPan.style.transform = `rotate(${-angle}deg)`;
      rightPan.style.transform = `rotate(${-angle}deg)`;
    }

    function renderRound() {
      locked = false;
      puzzle = createPuzzle(state.level);
      setHud([currentTheme.name, `⚖️ Ronde ${round} / ${TOTAL_ROUNDS}`]);
      statusEl.textContent = "Pilih batu meteor angka yang tepat supaya timbangan angkasa seimbang!";

      leftText.textContent = puzzle.formatLeft("?");
      rightText.textContent = puzzle.formatRight("?");
      // Initial tilt with ? = 0
      setTilt(puzzle.evalLeft(0), puzzle.evalRight(0));

      const distractors = generateDistractors(puzzle.missing, puzzle.choiceCount - 1, 1);
      const options = shuffle([puzzle.missing, ...distractors]);

      choicesEl.innerHTML = "";
      options.forEach((val) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "weight-btn";
        btn.textContent = val;
        btn.addEventListener("click", () => handlePick(val, btn));
        choicesEl.appendChild(btn);
      });
    }

    function handlePick(val, btn) {
      if (locked) return;
      const lv = puzzle.evalLeft(val);
      const rv = puzzle.evalRight(val);
      leftText.textContent = puzzle.formatLeft(val);
      rightText.textContent = puzzle.formatRight(val);
      setTilt(lv, rv);

      if (lv === rv) {
        locked = true;
        SoundFX.correct();
        btn.classList.add("correct");
        statusEl.textContent = `SEIMBANG! ${lv} sama berat dengan ${rv}! 🎉`;
        setTimeout(() => {
          if (round >= TOTAL_ROUNDS) {
            const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
            showResultModal({
              stars,
              title: "Ahli Timbangan Ajaib!",
              message: "Keren! Semua timbangan berhasil kamu seimbangkan dengan tepat!",
              scoreText: `Ronde Selesai: ${TOTAL_ROUNDS}/${TOTAL_ROUNDS} • Kesalahan: ${mistakes}`,
            });
          } else {
            round++;
            renderRound();
          }
        }, 1050);
      } else {
        mistakes++;
        SoundFX.wrong();
        btn.classList.add("wrong");
        const sideMsg = lv > rv ? "Sisi kiri masih lebih berat!" : "Sisi kanan masih lebih berat!";
        statusEl.textContent = `Belum seimbang — ${sideMsg} Coba angka lain ya.`;
        setTimeout(() => btn.classList.remove("wrong"), 450);
      }
    }

    function start() {
      lastThemeIdx = pickNextIndex(lastThemeIdx, BALANCE_THEMES.length);
      currentTheme = BALANCE_THEMES[lastThemeIdx];
      applyBalanceTheme(currentTheme);
      round = 1;
      mistakes = 0;
      renderRound();
    }

    $("btn-balance-new").addEventListener("click", () => {
      SoundFX.tap();
      start();
    });

    return { start };
  })();

  // =========================================================
  // GAME 4: LETUSKAN BALON (SPEED POP)
  // =========================================================
  const BalloonGame = (() => {
    const qEl = $("balloon-question");
    const heartsEl = $("balloon-hearts");
    const progressEl = $("balloon-progress");
    const timerEl = $("balloon-timer");
    const skyEl = $("balloon-sky");
    const layerEl = $("balloon-layer");

    const TARGET_SOLVED = 10;
    const BALLOON_THEMES = [
      {
        name: "🪐 Balon Planet",
        skyCls: "",
        shapeCls: "",
        props: ["🪐", "🌙", "👨‍🚀"],
        colors: [
          "linear-gradient(145deg, #FB7185, #E11D48)",
          "linear-gradient(145deg, #38BDF8, #0284C7)",
          "linear-gradient(145deg, #34D399, #059669)",
          "linear-gradient(145deg, #FBBF24, #D97706)",
          "linear-gradient(145deg, #A78BFA, #7C3AED)",
        ],
      },
      {
        name: "☄️ Hujan Meteor",
        skyCls: "sky-theme-meteor",
        shapeCls: "shape-meteor",
        props: ["🚀", "☄️", "⭐"],
        colors: [
          "linear-gradient(145deg, #FB923C, #C2410C)",
          "linear-gradient(145deg, #FACC15, #B45309)",
          "linear-gradient(145deg, #F43F5E, #9F1239)",
          "linear-gradient(145deg, #F59E0B, #92400E)",
          "linear-gradient(145deg, #E879F9, #86198F)",
        ],
      },
      {
        name: "🛸 Armada UFO Mini",
        skyCls: "sky-theme-ufo",
        shapeCls: "shape-ufo",
        props: ["🛸", "🌌", "🛰️"],
        colors: [
          "linear-gradient(145deg, #2DD4BF, #0F766E)",
          "linear-gradient(145deg, #38BDF8, #0369A1)",
          "linear-gradient(145deg, #4ADE80, #15803D)",
          "linear-gradient(145deg, #C084FC, #6D28D9)",
          "linear-gradient(145deg, #FACC15, #A16207)",
        ],
      },
      {
        name: "🫧 Kristal Bintang",
        skyCls: "sky-theme-crystal",
        shapeCls: "shape-crystal",
        props: ["🌟", "💎", "👩‍🚀"],
        colors: [
          "radial-gradient(circle at 30% 30%, rgba(255,255,255,0.85), rgba(56,189,248,0.75) 55%, rgba(29,78,216,0.9))",
          "radial-gradient(circle at 30% 30%, rgba(255,255,255,0.85), rgba(192,132,252,0.75) 55%, rgba(109,40,217,0.9))",
          "radial-gradient(circle at 30% 30%, rgba(255,255,255,0.85), rgba(250,204,21,0.78) 55%, rgba(180,83,9,0.9))",
          "radial-gradient(circle at 30% 30%, rgba(255,255,255,0.85), rgba(251,113,133,0.78) 55%, rgba(190,18,60,0.9))",
          "radial-gradient(circle at 30% 30%, rgba(255,255,255,0.85), rgba(52,211,153,0.78) 55%, rgba(4,120,87,0.9))",
        ],
      },
    ];

    let solved = 0;
    let hearts = 3;
    let timeLeft = 90;
    let score = 0;
    let currentEq = null;
    let balloons = [];
    let rafId = null;
    let timerId = null;
    let lastTime = 0;
    let running = false;
    let lastThemeIdx = -1;
    let currentTheme = BALLOON_THEMES[0];

    function updateStatsUI() {
      heartsEl.textContent = "❤️".repeat(hearts) + "🤍".repeat(Math.max(0, 3 - hearts));
      progressEl.textContent = `Soal ${Math.min(solved + 1, TARGET_SOLVED)} / ${TARGET_SOLVED}`;
      timerEl.textContent = `⏱ ${timeLeft}s`;
      setHud([currentTheme.name, `🎈 Skor: ${score}`]);
    }

    function clearBalloons() {
      layerEl.innerHTML = "";
      balloons = [];
    }

    function spawnWave() {
      clearBalloons();
      currentEq = generateEquation(state.level);
      qEl.textContent = currentEq.text;

      const count = 5;
      const distractors = generateDistractors(currentEq.answer, count - 1, 1);
      const values = shuffle([currentEq.answer, ...distractors]);

      const skyW = skyEl.clientWidth || 1000;
      const skyH = skyEl.clientHeight || 480;
      const laneW = skyW / count;
      const baseSpeed = state.level === "easy" ? 42 : state.level === "medium" ? 56 : 70;

      values.forEach((val, idx) => {
        const el = document.createElement("button");
        el.type = "button";
        el.className = `balloon-item ${currentTheme.shapeCls}`.trim();
        el.style.background = currentTheme.colors[idx % currentTheme.colors.length];
        el.textContent = val;

        const x = Math.max(18, Math.min(skyW - 130, idx * laneW + (laneW - 112) / 2 + randInt(-18, 18)));
        const y = skyH + randInt(10, 140) + idx * 24;

        const item = {
          el,
          val,
          isCorrect: val === currentEq.answer,
          x,
          y,
          vy: baseSpeed + randInt(-6, 14),
          phase: Math.random() * Math.PI * 2,
          alive: true,
        };

        el.style.transform = `translate(${x}px, ${y}px)`;
        el.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          handleTap(item);
        });

        layerEl.appendChild(el);
        balloons.push(item);
      });
    }

    function handleTap(item) {
      if (!running || !item.alive) return;

      if (item.isCorrect) {
        item.alive = false;
        SoundFX.pop();
        item.el.classList.add("popping");

        const floatText = document.createElement("div");
        floatText.className = "pop-float-text";
        floatText.textContent = "+10! 🎉";
        floatText.style.left = `${item.x + 14}px`;
        floatText.style.top = `${item.y}px`;
        layerEl.appendChild(floatText);

        solved++;
        score += 10;
        updateStatsUI();

        if (solved >= TARGET_SOLVED) {
          finish(true);
        } else {
          setTimeout(() => {
            if (running) spawnWave();
          }, 320);
        }
      } else {
        SoundFX.wrong();
        item.el.classList.remove("wrong-pop");
        void item.el.offsetWidth;
        item.el.classList.add("wrong-pop");
        hearts--;
        updateStatsUI();
        if (hearts <= 0) {
          finish(false, "Nyawa habis! Yuk coba lagi, kamu pasti bisa!");
        }
      }
    }

    function loop(ts) {
      if (!running) return;
      const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0.016);
      lastTime = ts;
      const skyH = skyEl.clientHeight || 480;

      for (const b of balloons) {
        if (!b.alive) continue;
        b.y -= b.vy * dt;
        b.phase += dt * 2.2;
        const swayX = b.x + Math.sin(b.phase) * 14;
        if (b.y < -150) {
          // Wrap smoothly to bottom so answer is never lost
          b.y = skyH + randInt(20, 80);
        }
        b.el.style.transform = `translate(${swayX}px, ${b.y}px)`;
      }
      rafId = requestAnimationFrame(loop);
    }

    function stop() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      if (timerId) clearInterval(timerId);
      rafId = null;
      timerId = null;
    }

    function finish(won, customMsg) {
      stop();
      const stars = won ? (hearts === 3 ? 3 : hearts === 2 ? 2 : 1) : 1;
      showResultModal({
        stars,
        title: won ? "Jagoan Letuskan Balon!" : "Waktu / Kesempatan Habis!",
        message: customMsg || "Mantap! Semua 10 soal berhasil kamu letuskan dengan tepat!",
        scoreText: `Skor: ${score} • Soal Benar: ${solved}/${TARGET_SOLVED} • Sisa Waktu: ${timeLeft}s`,
      });
    }

    function start() {
      stop();
      lastThemeIdx = pickNextIndex(lastThemeIdx, BALLOON_THEMES.length);
      currentTheme = BALLOON_THEMES[lastThemeIdx];
      skyEl.classList.remove("sky-theme-meteor", "sky-theme-ufo", "sky-theme-crystal");
      if (currentTheme.skyCls) skyEl.classList.add(currentTheme.skyCls);
      const propEls = skyEl.querySelectorAll(".space-planet");
      propEls.forEach((el, i) => {
        if (currentTheme.props[i]) el.textContent = currentTheme.props[i];
      });

      solved = 0;
      hearts = 3;
      timeLeft = 90;
      score = 0;
      running = true;
      updateStatsUI();
      spawnWave();

      lastTime = performance.now();
      rafId = requestAnimationFrame(loop);
      timerId = setInterval(() => {
        if (!running) return;
        timeLeft--;
        updateStatsUI();
        if (timeLeft <= 0) {
          finish(false, "Waktu habis! Hebat sudah berusaha, ayo main lagi!");
        }
      }, 1000);

      state.activeCleanup = stop;
    }

    $("btn-balloon-restart").addEventListener("click", () => {
      SoundFX.tap();
      start();
    });

    return { start };
  })();

  // =========================================================
  // GAME 5: DUEL 2 TIM (SPLIT-SCREEN MULTI-TOUCH PID)
  // =========================================================
  const DuelGame = (() => {
    const TARGET_SCORE = 10;
    const DUEL_THEMES = [
      { name: "🌙 Balap Roket ke Bulan", redIcon: "🚀", blueIcon: "🛸", goal: "🌙" },
      { name: "🌟 Lomba Astronot Bintang", redIcon: "👨‍🚀", blueIcon: "👩‍🚀", goal: "🌟" },
      { name: "🪐 Kejar Meteor Emas", redIcon: "🔥", blueIcon: "⚡", goal: "🪐" },
      { name: "💎 Duel Robot Galaksi", redIcon: "🤖", blueIcon: "👾", goal: "💎" },
    ];

    let scores = { red: 0, blue: 0 };
    let eqs = { red: null, blue: null };
    let locked = { red: false, blue: false };
    let finished = false;
    let lastThemeIdx = -1;
    let currentTheme = DUEL_THEMES[0];

    function updateTrack(team) {
      const pct = Math.min(100, (scores[team] / TARGET_SCORE) * 100);
      $(`duel-progress-${team}`).style.width = `${pct}%`;
      $(`duel-racer-${team}`).style.left = `calc(${pct}% - ${pct > 85 ? 32 : 8}px)`;
      $(`duel-score-${team}`).textContent = `${scores[team]} / ${TARGET_SCORE}`;
    }

    function nextQuestion(team) {
      if (finished) return;
      const eq = generateEquation(state.level);
      eqs[team] = eq;
      $(`duel-q-${team}`).textContent = eq.text;

      const distractors = generateDistractors(eq.answer, 3, 1);
      const opts = shuffle([eq.answer, ...distractors]);
      const container = $(`duel-choices-${team}`);
      container.innerHTML = "";

      opts.forEach((val) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "duel-choice-btn";
        btn.textContent = val;
        btn.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          handlePick(team, val, btn);
        });
        container.appendChild(btn);
      });
    }

    function handlePick(team, val, btn) {
      if (finished || locked[team]) return;
      const sideEl = $(`duel-side-${team}`);
      const fbEl = $(`duel-fb-${team}`);

      if (val === eqs[team].answer) {
        SoundFX.correct();
        btn.classList.add("correct");
        scores[team]++;
        updateTrack(team);
        fbEl.textContent = "Benar! Maju terus! ⚡";

        if (scores[team] >= TARGET_SCORE) {
          finished = true;
          const winnerLabel = team === "red" ? state.teamRedName : state.teamBlueName;
          const winnerName = team === "red" ? `${currentTheme.redIcon} ${winnerLabel} JUARA!` : `${currentTheme.blueIcon} ${winnerLabel} JUARA!`;
          setTimeout(() => {
            showResultModal({
              stars: 3,
              title: winnerName,
              message: `Pertandingan seru! ${winnerLabel} duluan mencapai ${TARGET_SCORE} poin!`,
              scoreText: `Skor Akhir — ${state.teamRedName}: ${scores.red} • ${state.teamBlueName}: ${scores.blue}`,
            });
          }, 380);
          return;
        }

        locked[team] = true;
        setTimeout(() => {
          locked[team] = false;
          nextQuestion(team);
        }, 260);
      } else {
        SoundFX.wrong();
        btn.classList.add("wrong");
        fbEl.textContent = "Kurang tepat, tunggu sebentar...";
        locked[team] = true;
        sideEl.classList.add("locked");
        setTimeout(() => {
          locked[team] = false;
          sideEl.classList.remove("locked");
          btn.classList.remove("wrong");
          fbEl.textContent = "Ayo coba lagi!";
        }, 600);
      }
    }

    function start() {
      lastThemeIdx = pickNextIndex(lastThemeIdx, DUEL_THEMES.length);
      currentTheme = DUEL_THEMES[lastThemeIdx];

      scores = { red: 0, blue: 0 };
      locked = { red: false, blue: false };
      finished = false;

      $("duel-racer-red").textContent = currentTheme.redIcon;
      $("duel-racer-blue").textContent = currentTheme.blueIcon;
      $("duel-goal-red").textContent = currentTheme.goal;
      $("duel-goal-blue").textContent = currentTheme.goal;
      syncDuelTeamLabels();
      $("duel-fb-red").textContent = "Siap bertanding!";
      $("duel-fb-blue").textContent = "Siap bertanding!";
      $("duel-side-red").classList.remove("locked");
      $("duel-side-blue").classList.remove("locked");

      setHud([currentTheme.name]);
      updateTrack("red");
      updateTrack("blue");
      nextQuestion("red");
      nextQuestion("blue");
    }

    function syncDuelTeamLabels() {
      const rIcon = currentTheme ? currentTheme.redIcon : "🚀";
      const bIcon = currentTheme ? currentTheme.blueIcon : "🛸";
      const lblRed = $("duel-lane-label-red");
      const lblBlue = $("duel-lane-label-blue");
      const badgeRed = $("duel-badge-red");
      const badgeBlue = $("duel-badge-blue");
      if (lblRed) lblRed.textContent = state.teamRedName;
      if (lblBlue) lblBlue.textContent = state.teamBlueName;
      if (badgeRed) badgeRed.textContent = `${rIcon} ${state.teamRedName}`;
      if (badgeBlue) badgeBlue.textContent = `${bIcon} ${state.teamBlueName}`;
    }

    $("btn-duel-new").addEventListener("click", () => {
      SoundFX.tap();
      start();
    });

    return { start, syncDuelTeamLabels };
  })();

  // ---------- EVENT WIRING ----------
  document.querySelectorAll(".game-card").forEach((card) => {
    card.addEventListener("click", () => {
      SoundFX.tap();
      navigateTo(card.dataset.game);
    });
  });

  document.querySelectorAll("#home-level-switcher .diff-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      SoundFX.tap();
      state.level = btn.dataset.level;
      syncLevelUI();
    });
  });

  document.querySelectorAll("#ingame-level-switcher .lvl-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      if (state.level === chip.dataset.level) return;
      SoundFX.tap();
      state.level = chip.dataset.level;
      syncLevelUI();
      startActiveGame();
      showToast(`Tingkat kesulitan diubah ke ${LEVEL_LABELS[state.level]}`);
    });
  });

  btnHome.addEventListener("click", () => {
    SoundFX.tap();
    navigateTo("home");
  });

  btnModalReplay.addEventListener("click", () => {
    SoundFX.tap();
    startActiveGame();
  });

  btnModalHome.addEventListener("click", () => {
    SoundFX.tap();
    navigateTo("home");
  });

  btnSound.addEventListener("click", () => {
    const on = SoundFX.toggle();
    iconSoundOn.classList.toggle("hidden", !on);
    iconSoundOff.classList.toggle("hidden", on);
    btnSound.title = on ? "Suara Aktif" : "Suara Mati";
  });

  function syncFullscreenIcon() {
    const isFs = Boolean(document.fullscreenElement);
    iconFsEnter.classList.toggle("hidden", isFs);
    iconFsExit.classList.toggle("hidden", !isFs);
  }

  btnFullscreen.addEventListener("click", () => {
    SoundFX.tap();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {
        showToast("Tekan F11 untuk mode layar penuh.");
      });
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });
  document.addEventListener("fullscreenchange", syncFullscreenIcon);

  // ---------- PWA: SERVICE WORKER & INSTALL PROMPT ----------
  const btnInstall = $("btn-install");
  let deferredInstallPrompt = null;

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (btnInstall) btnInstall.classList.remove("hidden");
  });

  if (btnInstall) {
    btnInstall.addEventListener("click", async () => {
      SoundFX.tap();
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice.outcome === "accepted") {
        showToast("Aplikasi sedang dipasang ke layar utama! 🎉");
      }
      deferredInstallPrompt = null;
      btnInstall.classList.add("hidden");
    });
  }

  window.addEventListener("appinstalled", () => {
    if (btnInstall) btnInstall.classList.add("hidden");
    showToast("Taman Hitung Interaktif berhasil dipasang! 🏫");
  });

  // ---------- SETTINGS (CUSTOM SCHOOL NAME & TEAM NAMES) ----------
  const DEFAULT_SCHOOL = "SD Negeri 172/III Pesisir Bukit";
  const DEFAULT_TEAM_RED = "TIM MERAH";
  const DEFAULT_TEAM_BLUE = "TIM BIRU";
  const STORAGE_KEY_SCHOOL = "taman_hitung_school_name";
  const STORAGE_KEY_TEAM_RED = "taman_hitung_team_red";
  const STORAGE_KEY_TEAM_BLUE = "taman_hitung_team_blue";

  const topbarSchool = $("topbar-school");
  const homeSchoolPill = $("home-school-pill");
  const settingsModal = $("settings-modal");
  const btnSettings = $("btn-settings");
  const btnDuelTeams = $("btn-duel-teams");
  const btnSettingsClose = $("btn-settings-close");
  const btnSettingsSave = $("btn-settings-save");
  const btnSettingsReset = $("btn-settings-reset");
  const inputSchoolName = $("input-school-name");
  const inputTeamRed = $("input-team-red");
  const inputTeamBlue = $("input-team-blue");

  function loadSchoolSettings() {
    let school = DEFAULT_SCHOOL;
    let red = DEFAULT_TEAM_RED;
    let blue = DEFAULT_TEAM_BLUE;
    try {
      school = localStorage.getItem(STORAGE_KEY_SCHOOL) || DEFAULT_SCHOOL;
      red = localStorage.getItem(STORAGE_KEY_TEAM_RED) || DEFAULT_TEAM_RED;
      blue = localStorage.getItem(STORAGE_KEY_TEAM_BLUE) || DEFAULT_TEAM_BLUE;
    } catch (_) {}
    applySchoolSettings(school, red, blue);
  }

  function applySchoolSettings(school, red, blue) {
    const cleanSchool = (school || "").trim() || DEFAULT_SCHOOL;
    state.teamRedName = (red || "").trim() || DEFAULT_TEAM_RED;
    state.teamBlueName = (blue || "").trim() || DEFAULT_TEAM_BLUE;
    if (topbarSchool) topbarSchool.textContent = cleanSchool;
    if (homeSchoolPill) homeSchoolPill.textContent = `🏫 ${cleanSchool}`;
    document.title = `Taman Hitung Interaktif — ${cleanSchool}`;
    DuelGame.syncDuelTeamLabels();
  }

  function openSettings(focusTeam = false) {
    SoundFX.tap();
    inputSchoolName.value = (topbarSchool && topbarSchool.textContent) || DEFAULT_SCHOOL;
    if (inputTeamRed) inputTeamRed.value = state.teamRedName;
    if (inputTeamBlue) inputTeamBlue.value = state.teamBlueName;
    settingsModal.classList.remove("hidden");
    setTimeout(() => {
      if (focusTeam && inputTeamRed) inputTeamRed.focus();
      else inputSchoolName.focus();
    }, 60);
  }

  function closeSettings() {
    settingsModal.classList.add("hidden");
  }

  if (btnSettings) btnSettings.addEventListener("click", () => openSettings(false));
  if (btnDuelTeams) btnDuelTeams.addEventListener("click", () => openSettings(true));
  if (btnSettingsClose) btnSettingsClose.addEventListener("click", () => { SoundFX.tap(); closeSettings(); });
  if (settingsModal) {
    settingsModal.addEventListener("click", (e) => {
      if (e.target === settingsModal) closeSettings();
    });
  }
  if (btnSettingsSave) {
    btnSettingsSave.addEventListener("click", () => {
      SoundFX.correct();
      const school = inputSchoolName.value.trim() || DEFAULT_SCHOOL;
      const red = (inputTeamRed && inputTeamRed.value.trim()) || DEFAULT_TEAM_RED;
      const blue = (inputTeamBlue && inputTeamBlue.value.trim()) || DEFAULT_TEAM_BLUE;
      try {
        localStorage.setItem(STORAGE_KEY_SCHOOL, school);
        localStorage.setItem(STORAGE_KEY_TEAM_RED, red);
        localStorage.setItem(STORAGE_KEY_TEAM_BLUE, blue);
      } catch (_) {}
      applySchoolSettings(school, red, blue);
      closeSettings();
      showToast("Pengaturan sekolah & nama tim berhasil disimpan! ✅");
    });
  }
  if (btnSettingsReset) {
    btnSettingsReset.addEventListener("click", () => {
      SoundFX.tap();
      inputSchoolName.value = DEFAULT_SCHOOL;
      if (inputTeamRed) inputTeamRed.value = DEFAULT_TEAM_RED;
      if (inputTeamBlue) inputTeamBlue.value = DEFAULT_TEAM_BLUE;
      try {
        localStorage.removeItem(STORAGE_KEY_SCHOOL);
        localStorage.removeItem(STORAGE_KEY_TEAM_RED);
        localStorage.removeItem(STORAGE_KEY_TEAM_BLUE);
      } catch (_) {}
      applySchoolSettings(DEFAULT_SCHOOL, DEFAULT_TEAM_RED, DEFAULT_TEAM_BLUE);
      showToast("Dikembalikan ke pengaturan awal.");
    });
  }

  // ---------- 3D INTERACTIVE CARD TILT ----------
  document.querySelectorAll(".game-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rx = (0.5 - py) * 11;
      const ry = (px - 0.5) * 12;
      card.style.setProperty("--gx", `${Math.round(px * 100)}%`);
      card.style.setProperty("--gy", `${Math.round(py * 100)}%`);
      card.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-5px)`;
    });
    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
  });

  // ---------- LIVE 3D DEPTH COSMIC STARFIELD BACKGROUND ----------
  (() => {
    const canvas = $("space-bg-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let w = 0;
    let h = 0;
    let cx = 0;
    let cy = 0;
    let stars = [];
    let shooter = null;

    function makeStar(randomZ = true) {
      return {
        x: (Math.random() - 0.5) * w * 1.6,
        y: (Math.random() - 0.5) * h * 1.6,
        z: randomZ ? Math.random() * 900 + 80 : 980,
        gold: Math.random() < 0.45,
      };
    }

    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      cx = w / 2;
      cy = h / 2;
      const count = Math.min(115, Math.max(60, Math.floor((w * h) / 13500)));
      stars = Array.from({ length: count }, () => makeStar(true));
    }

    function spawnShooter() {
      shooter = {
        x: Math.random() * w * 0.75 + w * 0.1,
        y: Math.random() * h * 0.35,
        vx: 7 + Math.random() * 4,
        vy: 3.5 + Math.random() * 2.5,
        life: 1,
      };
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      const focal = 420;
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.z -= 1.45;
        if (s.z <= 20) {
          stars[i] = makeStar(false);
          continue;
        }
        const sx = cx + (s.x / s.z) * focal;
        const sy = cy + (s.y / s.z) * focal;
        if (sx < -20 || sx > w + 20 || sy < -20 || sy > h + 20) {
          stars[i] = makeStar(false);
          continue;
        }
        const depth = 1 - s.z / 980;
        const r = Math.max(0.6, depth * 2.8);
        const alpha = Math.min(0.95, 0.2 + depth * 0.8);
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fillStyle = s.gold ? `rgba(253, 224, 71, ${alpha})` : `rgba(248, 250, 252, ${alpha * 0.85})`;
        ctx.fill();
      }
      if (!shooter && Math.random() < 0.005) spawnShooter();
      if (shooter) {
        ctx.save();
        const grad = ctx.createLinearGradient(shooter.x, shooter.y, shooter.x - shooter.vx * 12, shooter.y - shooter.vy * 12);
        grad.addColorStop(0, `rgba(254, 240, 138, ${shooter.life})`);
        grad.addColorStop(1, "rgba(250, 204, 21, 0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(shooter.x, shooter.y);
        ctx.lineTo(shooter.x - shooter.vx * 12, shooter.y - shooter.vy * 12);
        ctx.stroke();
        ctx.restore();

        shooter.x += shooter.vx;
        shooter.y += shooter.vy;
        shooter.life -= 0.022;
        if (shooter.life <= 0 || shooter.x > w + 100 || shooter.y > h + 100) shooter = null;
      }
      requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener("resize", resize);
    requestAnimationFrame(draw);
  })();

  // Initial sync
  loadSchoolSettings();
  syncLevelUI();
})();
