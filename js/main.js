// Main game controller for G1406: Glyph Monochord
(function () {
  const canvas = document.getElementById("game-canvas");
  const hudLevel = document.getElementById("hud-level");
  const hudScore = document.getElementById("hud-score");
  const hudTargetRatio = document.getElementById("hud-target-ratio");
  const hudRatio = document.getElementById("hud-ratio");
  const hudTargets = document.getElementById("hud-targets");
  const hintText = document.getElementById("hint-text");

  const btnPluck = document.getElementById("btn-pluck");
  const btnPause = document.getElementById("btn-pause");
  const btnReset = document.getElementById("btn-reset");
  const btnMute = document.getElementById("btn-mute");
  const btnNext = document.getElementById("btn-next");
  const btnReplay = document.getElementById("btn-replay");

  const mainMenu = document.getElementById("main-menu");
  const levelSelect = document.getElementById("level-select");
  const levelGrid = document.getElementById("level-grid");
  const pauseMenu = document.getElementById("pause-menu");
  const levelBanner = document.getElementById("level-banner");
  const bannerTitle = document.getElementById("banner-title");
  const bannerDesc = document.getElementById("banner-desc");
  const victoryBanner = document.getElementById("victory-banner");
  const victoryScore = document.getElementById("victory-score");

  const btnPlay = document.getElementById("btn-play");
  const btnOpenLevels = document.getElementById("btn-open-levels");
  const btnLevelsBack = document.getElementById("btn-levels-back");
  const btnResume = document.getElementById("btn-resume");
  const btnPauseRestart = document.getElementById("btn-pause-restart");
  const btnPauseMenu = document.getElementById("btn-pause-menu");
  const btnBannerMenu = document.getElementById("btn-banner-menu");
  const btnVictoryLevels = document.getElementById("btn-victory-levels");

  const audio = new window.MonochordAudio();
  const renderer = new window.MonochordRenderer(canvas);
  const P = window.MonochordPhysics;

  const GAME_STATES = {
    MENU: "menu",
    LEVEL_SELECT: "level_select",
    PAUSED: "paused",
    PLAYING: "playing",
    LEVEL_COMPLETE: "level_complete",
    VICTORY: "victory",
  };

  const state = {
    phase: GAME_STATES.PLAYING,
    levelIndex: 0,
    score: 0,
    activeRatio: window.HARMONIC_RATIOS[0],
    targets: [],
    mirrors: [],
    walls: [],
    pulses: [],
    particles: [],
    rings: [],
    sentries: [],
    windStrength: 0,
    waveAmp: 0,
    wavePhase: 0,
    draggingBridge: false,
    draggingString: false,
    draggingMirror: -1,
    pullOffset: 0,
    pullAimX: 0,
    displayBridgeX: P.STRING_LEFT,
    levelCompleted: false,
    fadeAlpha: 1,
    keys: {},
    player: {
      x: 480,
      y: 350,
      vx: 0,
      vy: 0,
      speed: 205,
      facing: 1,
      walkCycle: 0,
      isMoving: false,
    },
    camera: {
      shake: 0,
      shakeX: 0,
      shakeY: 0,
      zoom: 1,
      targetZoom: 1,
    },
  };

  function addShake(amount) {
    state.camera.shake = Math.min(12, state.camera.shake + amount);
  }

  function spawnRing(x, y, color, maxRadius = 64) {
    state.rings.push({
      x,
      y,
      color,
      radius: 10,
      maxRadius,
      life: 0.55,
      maxLife: 0.55,
    });
  }

  function setGameState(nextPhase) {
    state.phase = nextPhase;
    state.levelCompleted = nextPhase !== GAME_STATES.PLAYING;
    if (mainMenu) mainMenu.classList.toggle("hidden", nextPhase !== GAME_STATES.MENU);
    if (levelSelect) levelSelect.classList.toggle("hidden", nextPhase !== GAME_STATES.LEVEL_SELECT);
    if (pauseMenu) pauseMenu.classList.toggle("hidden", nextPhase !== GAME_STATES.PAUSED);
    levelBanner.classList.toggle("hidden", nextPhase !== GAME_STATES.LEVEL_COMPLETE);
    victoryBanner.classList.toggle("hidden", nextPhase !== GAME_STATES.VICTORY);

    if (nextPhase === GAME_STATES.PLAYING) {
      state.camera.targetZoom = 1.0;
    } else if (nextPhase === GAME_STATES.LEVEL_COMPLETE) {
      state.camera.targetZoom = 1.025;
    } else if (nextPhase === GAME_STATES.VICTORY) {
      state.camera.targetZoom = 1.03;
      if (victoryScore) {
        victoryScore.textContent = `All harmonic chambers awakened · Final Score: ${state.score}`;
      }
    }
  }

  function loadLevel(index) {
    state.levelIndex = index;
    const def = window.LEVELS[index];
    state.activeRatio = P.snapBridge(def.initialBridge || 0);
    state.targets = def.targets.map((t) => ({ ...t, activated: false }));
    state.mirrors = def.mirrors.map((m) => ({ ...m }));
    state.walls = def.walls.map((w) => ({ ...w }));
    state.pulses = [];
    state.particles = [];
    state.rings = [];
    state.sentries = [
      { x: 300, y: 292, minX: 210, maxX: 430, vx: 58, alert: 0, facing: 1 },
      { x: 660, y: 292, minX: 530, maxX: 750, vx: -58, alert: 0, facing: -1 },
    ];
    // Eroding desert wind is active during Level 2 (index 1)
    state.windStrength = index === 1 ? 1.0 : 0.0;
    state.waveAmp = 0;
    state.draggingBridge = false;
    state.draggingString = false;
    state.draggingMirror = -1;
    state.pullOffset = 0;
    state.pullAimX = 0;
    state.displayBridgeX = P.bridgeX(state.activeRatio.bridgeT);
    state.player.x = 480;
    state.player.y = 350;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.walkCycle = 0;
    state.player.isMoving = false;
    state.fadeAlpha = 0.85;
    setGameState(GAME_STATES.PLAYING);
    hintText.textContent = def.hint;
    updateHud();
  }

  function updateHud() {
    const done = state.targets.filter((t) => t.activated).length;
    const nextTarget = state.targets.find((t) => !t.activated);
    const inTune = nextTarget && nextTarget.ratioId === state.activeRatio.id;

    hudLevel.textContent = `${state.levelIndex + 1} / ${window.LEVELS.length}`;
    if (hudScore) hudScore.textContent = `${state.score}`;
    if (hudTargetRatio) {
      hudTargetRatio.textContent = nextTarget ? nextTarget.ratioId : "✓";
      hudTargetRatio.style.color = nextTarget
        ? P.getRatioById(nextTarget.ratioId).color
        : "#52d1b2";
    }
    hudRatio.textContent = inTune ? `${state.activeRatio.label} ✓` : `${state.activeRatio.label}`;
    hudRatio.style.color = inTune ? "#52d1b2" : state.activeRatio.color;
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
    addShake(2.2 + strength * 2.5);
    spawnRing(launchX, P.STRING_Y, state.activeRatio.color, 58);
    P.spawnParticles(state.particles, launchX, P.STRING_Y, state.activeRatio.color, 10, 95);

    // Alert sound-sensitive sentries if the pluck is loud
    if (strength >= 0.72) {
      for (const s of state.sentries) {
        s.alert = Math.min(2.4, s.alert + 1.6);
        s.facing = launchX >= s.x ? 1 : -1;
        spawnRing(s.x, s.y, "#e06c75", 46);
      }
    }
  }

  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = renderer.virtualW / rect.width;
    const scaleY = renderer.virtualH / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  window.addEventListener("resize", () => renderer.resize());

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
        // Sympathetic string vibration when the stone bridge slides to a new position
        state.waveAmp = Math.max(state.waveAmp, 8.5);
        updateHud();
        audio.playBridgeSlide();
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
  if (btnPause) {
    btnPause.addEventListener("click", () => {
      if (state.phase === GAME_STATES.PLAYING) setGameState(GAME_STATES.PAUSED);
      else if (state.phase === GAME_STATES.PAUSED) setGameState(GAME_STATES.PLAYING);
    });
  }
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
  btnReplay.addEventListener("click", () => {
    state.score = 0;
    loadLevel(0);
  });

  if (btnPlay) btnPlay.addEventListener("click", () => loadLevel(state.levelIndex));
  if (btnOpenLevels) btnOpenLevels.addEventListener("click", () => setGameState(GAME_STATES.LEVEL_SELECT));
  if (btnLevelsBack) btnLevelsBack.addEventListener("click", () => setGameState(GAME_STATES.MENU));
  if (btnResume) btnResume.addEventListener("click", () => setGameState(GAME_STATES.PLAYING));
  if (btnPauseRestart) btnPauseRestart.addEventListener("click", () => loadLevel(state.levelIndex));
  if (btnPauseMenu) btnPauseMenu.addEventListener("click", () => setGameState(GAME_STATES.MENU));
  if (btnBannerMenu) btnBannerMenu.addEventListener("click", () => setGameState(GAME_STATES.MENU));
  if (btnVictoryLevels) btnVictoryLevels.addEventListener("click", () => setGameState(GAME_STATES.LEVEL_SELECT));

  // Populate level selection buttons
  if (levelGrid) {
    levelGrid.innerHTML = "";
    window.LEVELS.forEach((lvl, idx) => {
      const b = document.createElement("button");
      b.className = "btn";
      b.textContent = `${idx + 1}. ${lvl.name}`;
      b.addEventListener("click", () => loadLevel(idx));
      levelGrid.appendChild(b);
    });
  }

  window.addEventListener("keydown", (e) => {
    state.keys[e.code] = true;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
      e.preventDefault();
    }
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

  window.addEventListener("keyup", (e) => {
    state.keys[e.code] = false;
  });

  // Prevent stuck keys if the window loses focus
  window.addEventListener("blur", () => {
    state.keys = {};
  });

  function update(dt) {
    // Camera shake & smooth zoom interpolation
    if (state.camera.shake > 0.05) {
      state.camera.shakeX = (Math.random() - 0.5) * 2 * state.camera.shake;
      state.camera.shakeY = (Math.random() - 0.5) * 2 * state.camera.shake;
      state.camera.shake *= Math.pow(0.04, dt);
    } else {
      state.camera.shake = 0;
      state.camera.shakeX = 0;
      state.camera.shakeY = 0;
    }
    state.camera.zoom += (state.camera.targetZoom - state.camera.zoom) * Math.min(1, dt * 4.5);

    // Smooth fade-in
    if (state.fadeAlpha > 0) {
      state.fadeAlpha = Math.max(0, state.fadeAlpha - dt * 2.2);
    }

    // Player movement inside sandstone monolith court
    const pl = state.player;
    let mx = 0;
    let my = 0;
    if (!state.levelCompleted) {
      if (state.keys.KeyA || state.keys.ArrowLeft) mx -= 1;
      if (state.keys.KeyD || state.keys.ArrowRight) mx += 1;
      if (state.keys.KeyW || state.keys.ArrowUp) my -= 1;
      if (state.keys.KeyS || state.keys.ArrowDown) my += 1;
    }
    if (mx !== 0 && my !== 0) {
      const inv = 1 / Math.SQRT2;
      mx *= inv;
      my *= inv;
    }
    const targetVx = mx * pl.speed;
    const targetVy = my * pl.speed;
    const accelRate = mx !== 0 || my !== 0 ? 18 : 14;
    pl.vx += (targetVx - pl.vx) * Math.min(1, dt * accelRate);
    pl.vy += (targetVy - pl.vy) * Math.min(1, dt * accelRate);
    if (Math.abs(pl.vx) < 0.5) pl.vx = 0;
    if (Math.abs(pl.vy) < 0.5) pl.vy = 0;

    pl.x = Math.max(106, Math.min(854, pl.x + pl.vx * dt));
    pl.y = Math.max(92, Math.min(432, pl.y + pl.vy * dt));
    pl.radius = 14;

    // Collisions: player vs sandstone walls
    for (const w of state.walls) {
      P.resolveCircleVsSegment(pl, w.x1, w.y1, w.x2, w.y2, 6);
    }

    // Collisions: player vs acoustic mirrors
    for (const m of state.mirrors) {
      const half = m.length * 0.5;
      const x1 = m.x - Math.cos(m.angle) * half;
      const y1 = m.y - Math.sin(m.angle) * half;
      const x2 = m.x + Math.cos(m.angle) * half;
      const y2 = m.y + Math.sin(m.angle) * half;
      P.resolveCircleVsSegment(pl, x1, y1, x2, y2, 6);
    }

    // Collisions: player vs movable carved stone bridge
    const bridgeLeft = state.displayBridgeX - 18;
    P.resolveCircleVsRect(pl, bridgeLeft, P.STRING_Y - 18, 36, 40);

    // Collisions: soft separation vs patrolling sentries
    for (const s of state.sentries) {
      const dx = pl.x - s.x;
      const dy = pl.y - s.y;
      const dist = Math.hypot(dx, dy);
      const minDist = pl.radius + 14;
      if (dist < minDist && dist > 0.0001) {
        const push = (minDist - dist) * 0.6;
        pl.x += (dx / dist) * push;
        pl.y += (dy / dist) * push;
      }
    }

    const speedMag = Math.hypot(pl.vx, pl.vy);
    pl.isMoving = speedMag > 12;
    if (mx !== 0) pl.facing = mx > 0 ? 1 : -1;
    if (pl.isMoving) {
      pl.walkCycle += dt * (8 + speedMag * 0.025);
    } else {
      pl.walkCycle *= 0.85;
    }

    // Expanding resonance rings
    for (let i = state.rings.length - 1; i >= 0; i--) {
      const ring = state.rings[i];
      ring.life -= dt;
      if (ring.life <= 0) {
        state.rings.splice(i, 1);
        continue;
      }
      const t = 1 - ring.life / ring.maxLife;
      ring.radius = 10 + (ring.maxRadius - 10) * t;
    }

    // Patrolling sound-sensitive sentries along the central walkway
    for (const s of state.sentries) {
      if (s.alert > 0) {
        s.alert = Math.max(0, s.alert - dt);
      } else {
        s.x += s.vx * dt;
        if (s.x <= s.minX) {
          s.x = s.minX;
          s.vx = Math.abs(s.vx);
          s.facing = 1;
        } else if (s.x >= s.maxX) {
          s.x = s.maxX;
          s.vx = -Math.abs(s.vx);
          s.facing = -1;
        }
      }
    }

    // Smooth stone bridge glide interpolation
    const targetBridgeX = P.bridgeX(state.activeRatio.bridgeT);
    state.displayBridgeX += (targetBridgeX - state.displayBridgeX) * Math.min(1, dt * 16);

    // Standing wave physics (length, tension & damping)
    const strPhys = P.computeStringPhysics(state.activeRatio, 1.0);
    if (state.waveAmp > 0.1) {
      state.wavePhase += dt * strPhys.angularSpeed;
      state.waveAmp *= Math.pow(strPhys.damping, dt);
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
      if (state.windStrength > 0) {
        p.vx += state.windStrength * 28 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Canvas boundary bounce (using virtual coordinates for HiDPI safety)
      if (p.x < p.radius || p.x > renderer.virtualW - p.radius) {
        p.vx *= -1;
        p.x = Math.max(p.radius, Math.min(renderer.virtualW - p.radius, p.x));
        audio.playBounce();
      }
      if (p.y < p.radius) {
        p.vy *= -1;
        p.y = p.radius;
        audio.playBounce();
      }
      if (p.y > renderer.virtualH + 20) {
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
            state.score += 100;
            audio.playGlyphActivate(p.mult);
            addShake(4.2);
            spawnRing(target.x, target.y, p.color, target.radius * 3.1);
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
      state.score += 250;
      updateHud();
      audio.playLevelComplete();
      if (state.levelIndex + 1 >= window.LEVELS.length) {
        setGameState(GAME_STATES.VICTORY);
      } else {
        const def = window.LEVELS[state.levelIndex];
        bannerTitle.textContent = `${def.name} Complete`;
        bannerDesc.textContent = `Chamber ${state.levelIndex + 1} resonates in harmony.`;
        setGameState(GAME_STATES.LEVEL_COMPLETE);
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
  setGameState(GAME_STATES.MENU);
  requestAnimationFrame(loop);
})();
