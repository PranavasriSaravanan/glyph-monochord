// Main game controller for G1406: Glyph Monochord
(function () {
  const canvas = document.getElementById("game-canvas");
  const hudLevel = document.getElementById("hud-level");
  const hudRatio = document.getElementById("hud-ratio");
  const hudTargets = document.getElementById("hud-targets");
  const hintText = document.getElementById("hint-text");

  const btnPluck = document.getElementById("btn-pluck");
  const btnReset = document.getElementById("btn-reset");
  const btnMute = document.getElementById("btn-mute");
  const btnNext = document.getElementById("btn-next");
  const btnReplay = document.getElementById("btn-replay");

  const levelBanner = document.getElementById("level-banner");
  const bannerTitle = document.getElementById("banner-title");
  const bannerDesc = document.getElementById("banner-desc");
  const victoryBanner = document.getElementById("victory-banner");

  const audio = new window.MonochordAudio();
  const renderer = new window.MonochordRenderer(canvas);
  const P = window.MonochordPhysics;

  const state = {
    levelIndex: 0,
    activeRatio: window.HARMONIC_RATIOS[0],
    targets: [],
    mirrors: [],
    walls: [],
    pulses: [],
    particles: [],
    waveAmp: 0,
    wavePhase: 0,
    draggingBridge: false,
    draggingString: false,
    draggingMirror: -1,
    pullOffset: 0,
    pullAimX: 0,
    levelCompleted: false,
  };

  function loadLevel(index) {
    state.levelIndex = index;
    const def = window.LEVELS[index];
    state.activeRatio = P.snapBridge(def.initialBridge || 0);
    state.targets = def.targets.map((t) => ({ ...t, activated: false }));
    state.mirrors = def.mirrors.map((m) => ({ ...m }));
    state.walls = def.walls.map((w) => ({ ...w }));
    state.pulses = [];
    state.particles = [];
    state.waveAmp = 0;
    state.draggingBridge = false;
    state.draggingString = false;
    state.draggingMirror = -1;
    state.pullOffset = 0;
    state.pullAimX = 0;
    state.levelCompleted = false;

    levelBanner.classList.add("hidden");
    victoryBanner.classList.add("hidden");
    hintText.textContent = def.hint;
    updateHud();
  }

  function updateHud() {
    const done = state.targets.filter((t) => t.activated).length;
    hudLevel.textContent = `${state.levelIndex + 1} / ${window.LEVELS.length}`;
    hudRatio.textContent = `${state.activeRatio.label}`;
    hudRatio.style.color = state.activeRatio.color;
    hudTargets.textContent = `${done} / ${state.targets.length}`;
  }

  function pluck(strength = 0.8, aimX = 0) {
    if (state.levelCompleted) return;
    const bx = P.bridgeX(state.activeRatio.bridgeT);
    const launchX = (bx + P.STRING_RIGHT) * 0.5;
    const launchY = P.STRING_Y - 10;

    const speed = 320 + strength * 190;
    const angle = -Math.PI * 0.5 + aimX * 0.55;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;

    state.waveAmp = 18 + strength * 22;
    state.pulses.push(P.createPulse(launchX, launchY, vx, vy, state.activeRatio));
    audio.playPluck(state.activeRatio.mult, strength);
    P.spawnParticles(state.particles, launchX, P.STRING_Y, state.activeRatio.color, 10, 95);
  }

  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (state.levelCompleted) return;
    const pt = getCanvasCoords(e);
    canvas.setPointerCapture(e.pointerId);

    // 1. Check brass bridge
    const bx = P.bridgeX(state.activeRatio.bridgeT);
    if (Math.abs(pt.x - bx) < 24 && Math.abs(pt.y - P.STRING_Y) < 30) {
      state.draggingBridge = true;
      return;
    }

    // 2. Check mirrors
    for (let i = 0; i < state.mirrors.length; i++) {
      const m = state.mirrors[i];
      if (Math.hypot(pt.x - m.x, pt.y - m.y) < m.length * 0.55) {
        state.draggingMirror = i;
        return;
      }
    }

    // 3. Check active string for pluck
    if (pt.x >= bx && pt.x <= P.STRING_RIGHT && Math.abs(pt.y - P.STRING_Y) < 42) {
      state.draggingString = true;
      state.pullOffset = Math.max(0, Math.min(75, pt.y - P.STRING_Y));
      state.pullAimX = 0;
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    const pt = getCanvasCoords(e);

    if (state.draggingBridge) {
      const rawT = (pt.x - P.STRING_LEFT) / (P.STRING_RIGHT - P.STRING_LEFT);
      const next = P.snapBridge(Math.max(0, Math.min(0.6, rawT)));
      if (next.id !== state.activeRatio.id) {
        state.activeRatio = next;
        updateHud();
        audio.playBounce();
      }
      return;
    }

    if (state.draggingMirror >= 0) {
      const m = state.mirrors[state.draggingMirror];
      m.angle = Math.atan2(pt.y - m.y, pt.x - m.x);
      return;
    }

    if (state.draggingString) {
      const bx = P.bridgeX(state.activeRatio.bridgeT);
      const midX = (bx + P.STRING_RIGHT) * 0.5;
      state.pullOffset = Math.max(12, Math.min(82, pt.y - P.STRING_Y));
      state.pullAimX = Math.max(-1, Math.min(1, (midX - pt.x) / 140));
    }
  });

  function endPointer() {
    if (state.draggingString) {
      const strength = Math.max(0.35, Math.min(1, state.pullOffset / 75));
      pluck(strength, state.pullAimX);
    }
    state.draggingBridge = false;
    state.draggingString = false;
    state.draggingMirror = -1;
    state.pullOffset = 0;
    state.pullAimX = 0;
  }

  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);

  btnPluck.addEventListener("click", () => pluck(0.85, 0));
  btnReset.addEventListener("click", () => loadLevel(state.levelIndex));
  btnMute.addEventListener("click", () => {
    const muted = audio.toggleMute();
    btnMute.textContent = muted ? "🔇" : "🔊";
  });
  btnNext.addEventListener("click", () => {
    if (state.levelIndex + 1 < window.LEVELS.length) {
      loadLevel(state.levelIndex + 1);
    }
  });
  btnReplay.addEventListener("click", () => loadLevel(0));

  window.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
      e.preventDefault();
      pluck(0.85, 0);
    } else if (e.key === "r" || e.key === "R") {
      loadLevel(state.levelIndex);
    } else if (e.key === "m" || e.key === "M") {
      const muted = audio.toggleMute();
      btnMute.textContent = muted ? "🔇" : "🔊";
    }
  });

  function update(dt) {
    // Standing wave decay
    if (state.waveAmp > 0.1) {
      state.wavePhase += dt * (28 * state.activeRatio.mult);
      state.waveAmp *= Math.pow(0.22, dt);
    } else {
      state.waveAmp = 0;
    }

    // Pulses
    for (let i = state.pulses.length - 1; i >= 0; i--) {
      const p = state.pulses[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.pulses.splice(i, 1);
        continue;
      }

      p.vy += P.GRAVITY * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Canvas boundary bounce
      if (p.x < p.radius || p.x > canvas.width - p.radius) {
        p.vx *= -1;
        p.x = Math.max(p.radius, Math.min(canvas.width - p.radius, p.x));
        audio.playBounce();
      }
      if (p.y < p.radius) {
        p.vy *= -1;
        p.y = p.radius;
        audio.playBounce();
      }
      if (p.y > canvas.height + 20) {
        state.pulses.splice(i, 1);
        continue;
      }

      // Mirror reflections
      for (const m of state.mirrors) {
        const half = m.length * 0.5;
        const x1 = m.x - Math.cos(m.angle) * half;
        const y1 = m.y - Math.sin(m.angle) * half;
        const x2 = m.x + Math.cos(m.angle) * half;
        const y2 = m.y + Math.sin(m.angle) * half;
        if (P.reflectPointOffSegment(p, x1, y1, x2, y2)) {
          audio.playBounce();
          P.spawnParticles(state.particles, p.x, p.y, p.color, 6, 70);
        }
      }

      // Wall reflections
      for (const w of state.walls) {
        if (P.reflectPointOffSegment(p, w.x1, w.y1, w.x2, w.y2)) {
          audio.playBounce();
        }
      }

      // Target glyph hits
      for (const target of state.targets) {
        if (target.activated) continue;
        const dist = Math.hypot(p.x - target.x, p.y - target.y);
        if (dist < target.radius + p.radius) {
          if (target.ratioId === p.ratioId) {
            target.activated = true;
            audio.playGlyphActivate(p.mult);
            P.spawnParticles(state.particles, target.x, target.y, p.color, 22, 160);
            state.pulses.splice(i, 1);
            updateHud();
            checkLevelComplete();
            break;
          } else {
            // Wrong pitch gently deflects
            const nx = (p.x - target.x) / (dist || 1);
            const ny = (p.y - target.y) / (dist || 1);
            p.vx = nx * Math.hypot(p.vx, p.vy) * 0.85;
            p.vy = ny * Math.hypot(p.vx, p.vy) * 0.85;
            audio.playBounce();
          }
        }
      }

      if (p) {
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 16) p.trail.shift();
      }
    }

    // Particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
    }
  }

  function checkLevelComplete() {
    if (state.targets.every((t) => t.activated)) {
      state.levelCompleted = true;
      audio.playLevelComplete();
      if (state.levelIndex + 1 >= window.LEVELS.length) {
        victoryBanner.classList.remove("hidden");
      } else {
        const def = window.LEVELS[state.levelIndex];
        bannerTitle.textContent = `${def.name} Complete`;
        bannerDesc.textContent = `Chamber ${state.levelIndex + 1} resonates in harmony.`;
        levelBanner.classList.remove("hidden");
      }
    }
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    renderer.render(state, now / 1000);
    requestAnimationFrame(loop);
  }

  loadLevel(0);
  requestAnimationFrame(loop);
})();
