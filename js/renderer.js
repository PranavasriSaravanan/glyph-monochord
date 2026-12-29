// HTML5 Canvas 2D renderer for G1406: Glyph Monochord
class MonochordRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.virtualW = 960;
    this.virtualH = 600;
    this.dpr = 1;
    this.dustMotes = Array.from({ length: 34 }, (_, i) => ({
      x: (i * 197) % 960,
      y: (i * 113) % 600,
      r: 0.9 + (i % 4) * 0.65,
      speed: 8 + (i % 5) * 4,
      phase: i * 0.7,
    }));
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    this.canvas.width = Math.round(this.virtualW * dpr);
    this.canvas.height = Math.round(this.virtualH * dpr);
  }

  drawDesertAndCourt(ctx, w, h, time, ratioColor = "#62e0c0", isHarmonized = false) {
    // Warm desert sky & sun glow at top
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#2c1e16");
    sky.addColorStop(0.24, "#593b27");
    sky.addColorStop(0.55, "#7d5533");
    sky.addColorStop(1, "#3d291a");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Distant solar haze
    const sun = ctx.createRadialGradient(w * 0.5, 42, 10, w * 0.5, 70, 340);
    sun.addColorStop(0, "rgba(255, 224, 150, 0.34)");
    sun.addColorStop(0.45, "rgba(232, 166, 86, 0.14)");
    sun.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, 340);

    // Layered rolling golden sand dunes surrounding the court
    const dunes = [
      { y: 120, amp: 18, freq: 0.0055, color: "#9c6d3e", offset: 0 },
      { y: 195, amp: 24, freq: 0.0042, color: "#b58148", offset: 1.8 },
      { y: 310, amp: 20, freq: 0.0038, color: "#966639", offset: 3.1 },
      { y: 470, amp: 14, freq: 0.0045, color: "#7c522d", offset: 0.9 },
    ];
    for (const d of dunes) {
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 24) {
        const y = d.y + Math.sin(x * d.freq + d.offset) * d.amp + Math.cos(x * d.freq * 2.1) * (d.amp * 0.25);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }

    // Main carved sandstone monolith court slab
    const courtX = 68;
    const courtY = 46;
    const courtW = w - 136;
    const courtH = h - 78;

    // Court drop shadow on sand
    ctx.fillStyle = "rgba(24, 14, 8, 0.45)";
    ctx.beginPath();
    ctx.roundRect(courtX + 8, courtY + 12, courtW, courtH, 22);
    ctx.fill();

    // Base sandstone floor gradient
    const stone = ctx.createLinearGradient(courtX, courtY, courtX, courtY + courtH);
    stone.addColorStop(0, "#6f5238");
    stone.addColorStop(0.5, "#5a412c");
    stone.addColorStop(1, "#3f2d1e");
    ctx.fillStyle = stone;
    ctx.beginPath();
    ctx.roundRect(courtX, courtY, courtW, courtH, 18);
    ctx.fill();

    // Subtle weathered stone tile grid clipped to court
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(courtX, courtY, courtW, courtH, 18);
    ctx.clip();

    const tileW = 86;
    const tileH = 64;
    ctx.strokeStyle = "rgba(28, 18, 10, 0.34)";
    ctx.lineWidth = 1.5;
    for (let y = courtY; y < courtY + courtH; y += tileH) {
      const rowOffset = (Math.floor((y - courtY) / tileH) % 2) * (tileW * 0.5);
      for (let x = courtX - tileW; x < courtX + courtW + tileW; x += tileW) {
        const tx = x + rowOffset;
        ctx.strokeRect(tx, y, tileW, tileH);
        // Subtle bevel highlight
        ctx.strokeStyle = "rgba(235, 198, 134, 0.08)";
        ctx.beginPath();
        ctx.moveTo(tx + 2, y + 2);
        ctx.lineTo(tx + tileW - 2, y + 2);
        ctx.stroke();
        ctx.strokeStyle = "rgba(28, 18, 10, 0.34)";
      }
    }

    // Drifting sand edges inside court corners
    const sandGlow = ctx.createRadialGradient(courtX, courtY + courtH, 10, courtX, courtY + courtH, 220);
    sandGlow.addColorStop(0, "rgba(218, 174, 106, 0.25)");
    sandGlow.addColorStop(1, "rgba(218, 174, 106, 0)");
    ctx.fillStyle = sandGlow;
    ctx.fillRect(courtX, courtY, courtW, courtH);

    const sandGlowR = ctx.createRadialGradient(courtX + courtW, courtY + courtH, 10, courtX + courtW, courtY + courtH, 220);
    sandGlowR.addColorStop(0, "rgba(218, 174, 106, 0.22)");
    sandGlowR.addColorStop(1, "rgba(218, 174, 106, 0)");
    ctx.fillStyle = sandGlowR;
    ctx.fillRect(courtX, courtY, courtW, courtH);

    // Mystical sacred geometry & carved glyph circle in the court center
    const cx = w * 0.5;
    const cy = 248;
    const glyphPulse = 0.22 + Math.sin(time * 1.6) * 0.08;
    ctx.strokeStyle = `rgba(240, 200, 120, ${glyphPulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 152, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(110, 220, 190, ${glyphPulse * 0.7})`;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.arc(cx, cy, 126, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rotating subtle rune ticks on outer circle
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12 + time * 0.04;
      const rx1 = cx + Math.cos(a) * 134;
      const ry1 = cy + Math.sin(a) * 134;
      const rx2 = cx + Math.cos(a) * 148;
      const ry2 = cy + Math.sin(a) * 148;
      ctx.strokeStyle = `rgba(242, 206, 130, ${glyphPulse * 1.15})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rx1, ry1);
      ctx.lineTo(rx2, ry2);
      ctx.stroke();
    }

    ctx.restore();

    // Stone border walls framing the court
    ctx.strokeStyle = "#8a6845";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(courtX, courtY, courtW, courtH, 18);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 226, 168, 0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(courtX - 3, courtY - 3, courtW + 6, courtH + 6, 20);
    ctx.stroke();

    // Carved obelisks at the four outer flanks
    this.drawObelisk(ctx, 36, 250, 28, 160, time, 0, ratioColor, isHarmonized);
    this.drawObelisk(ctx, w - 36, 250, 28, 160, time, 1.4, ratioColor, isHarmonized);
    this.drawObelisk(ctx, 38, 468, 26, 128, time, 2.7, ratioColor, isHarmonized);
    this.drawObelisk(ctx, w - 38, 468, 26, 128, time, 3.8, ratioColor, isHarmonized);

    // Floating golden desert dust motes
    ctx.save();
    for (const m of this.dustMotes) {
      const dx = (m.x + time * m.speed) % w;
      const dy = m.y + Math.sin(time * 0.9 + m.phase) * 12;
      const alpha = 0.14 + Math.sin(time * 1.5 + m.phase) * 0.1;
      ctx.fillStyle = `rgba(255, 225, 155, ${alpha})`;
      ctx.beginPath();
      ctx.arc(dx, dy, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawObelisk(ctx, x, baseY, width, height, time, phase, ratioColor = "#62e0c0", isHarmonized = false) {
    const half = width * 0.5;
    const topY = baseY - height;
    const capH = 26;

    ctx.save();
    // Cast shadow onto desert sand
    ctx.fillStyle = "rgba(20, 12, 6, 0.35)";
    ctx.beginPath();
    ctx.ellipse(x + 8, baseY + 4, half + 8, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Main tapered sandstone shaft
    const bodyGrad = ctx.createLinearGradient(x - half, 0, x + half, 0);
    bodyGrad.addColorStop(0, "#b0895c");
    bodyGrad.addColorStop(0.5, "#87633f");
    bodyGrad.addColorStop(1, "#543b24");
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(x - half, baseY);
    ctx.lineTo(x + half, baseY);
    ctx.lineTo(x + half * 0.72, topY + capH);
    ctx.lineTo(x - half * 0.72, topY + capH);
    ctx.closePath();
    ctx.fill();

    // Pyramidion capstone
    ctx.fillStyle = "#d9b06b";
    ctx.beginPath();
    ctx.moveTo(x - half * 0.72, topY + capH);
    ctx.lineTo(x + half * 0.72, topY + capH);
    ctx.lineTo(x, topY);
    ctx.closePath();
    ctx.fill();

    // Carved glowing mystical glyph symbols along the obelisk
    const glow = (isHarmonized ? 0.85 : 0.45) + Math.sin(time * (isHarmonized ? 4.2 : 2.1) + phase) * 0.2;
    const runeColor = isHarmonized ? ratioColor : "#62e0c0";
    ctx.strokeStyle = runeColor;
    ctx.globalAlpha = Math.min(1, glow);
    ctx.shadowColor = runeColor;
    ctx.shadowBlur = isHarmonized ? 14 : 5;
    ctx.lineWidth = isHarmonized ? 2.4 : 1.8;
    ctx.beginPath();
    ctx.moveTo(x, topY + capH + 14);
    ctx.lineTo(x, baseY - 18);
    ctx.stroke();

    // Ancient glyph symbols inscribed down the shaft
    const symbols = ["◇", "△", "◎"];
    ctx.fillStyle = runeColor;
    ctx.font = "700 11px 'Segoe UI Symbol', 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < symbols.length; i++) {
      const gy = topY + capH + 30 + i * 28;
      if (gy < baseY - 22) {
        ctx.fillText(symbols[i], x, gy);
      }
    }
    ctx.restore();
  }

  drawDesertWind(ctx, w, h, time, strength) {
    if (!strength || strength <= 0) return;
    ctx.save();

    // Sweeping translucent wind ribbons
    ctx.strokeStyle = `rgba(244, 212, 148, ${0.22 * strength})`;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    for (let i = 0; i < 8; i++) {
      const y = 75 + i * 62 + Math.sin(time * 1.4 + i) * 14;
      const x = ((time * (210 + i * 28) + i * 180) % (w + 260)) - 180;
      const len = 90 + (i % 3) * 45;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + len * 0.5, y - 8, x + len, y + 4);
      ctx.stroke();
    }

    // Fast-moving eroding golden sand particles
    for (let i = 0; i < 42; i++) {
      const px = ((i * 97 + time * (260 + (i % 5) * 45)) % (w + 40)) - 20;
      const py = (i * 53 + Math.sin(time * 3 + i) * 16) % h;
      const size = 1.2 + (i % 3) * 0.8;
      ctx.fillStyle = `rgba(235, 190, 112, ${0.35 + (i % 4) * 0.1})`;
      ctx.beginPath();
      ctx.arc(px, py, size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawSentries(ctx, sentries, time) {
    if (!sentries) return;
    for (const s of sentries) {
      const alerted = s.alert > 0;
      const hover = Math.sin(time * (alerted ? 7 : 2.6) + s.x) * 2.5;
      const eyeColor = alerted ? "#ff6b6b" : "#f2c166";

      ctx.save();
      ctx.translate(s.x, s.y + hover);

      // Listening aura ring
      ctx.strokeStyle = alerted ? "rgba(255, 107, 107, 0.5)" : "rgba(242, 193, 102, 0.22)";
      ctx.lineWidth = alerted ? 2.2 : 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, alerted ? 26 + Math.sin(time * 9) * 3 : 20, 0, Math.PI * 2);
      ctx.stroke();

      // Cast shadow
      ctx.fillStyle = "rgba(18, 11, 6, 0.35)";
      ctx.beginPath();
      ctx.ellipse(0, 18 - hover, 13, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Floating carved stone guardian diamond body
      ctx.fillStyle = "#5c432e";
      ctx.strokeStyle = alerted ? "#ff8585" : "#d9ae62";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(13, 0);
      ctx.lineTo(0, 14);
      ctx.lineTo(-13, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Acoustic sensor eye
      ctx.fillStyle = eyeColor;
      ctx.shadowColor = eyeColor;
      ctx.shadowBlur = alerted ? 14 : 6;
      ctx.beginPath();
      ctx.arc(s.facing * 3.5, -1, alerted ? 4.2 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawPlayer(ctx, player, time) {
    if (!player) return;
    const { x, y, facing, walkCycle, isMoving } = player;
    const stride = isMoving ? Math.sin(walkCycle) : 0;
    const bob = isMoving ? Math.abs(Math.cos(walkCycle)) * 4.5 : Math.sin(time * 2.4) * 1.4;
    const scarfWave = Math.sin(time * 5.2 + walkCycle) * (isMoving ? 5 : 2.2);

    ctx.save();
    ctx.translate(x, y);

    // Soft cast shadow on sandstone floor
    ctx.fillStyle = "rgba(22, 13, 6, 0.42)";
    ctx.beginPath();
    ctx.ellipse(0, 14, 15 - bob * 0.4, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flip horizontally based on facing direction
    ctx.scale(facing, 1);

    // Flowing desert scarf / cape behind character
    ctx.fillStyle = "#48b89f";
    ctx.beginPath();
    ctx.moveTo(-4, -14 - bob);
    ctx.quadraticCurveTo(-18, -8 - bob + scarfWave * 0.5, -24, 4 - bob + scarfWave);
    ctx.lineTo(-15, 7 - bob + scarfWave * 0.6);
    ctx.quadraticCurveTo(-10, -4 - bob, -2, -8 - bob);
    ctx.closePath();
    ctx.fill();

    // Alternating feet (boots)
    ctx.fillStyle = "#3c2618";
    const leftFootX = -4 + stride * 7;
    const rightFootX = 4 - stride * 7;
    const leftFootY = 12 - Math.max(0, stride) * 3;
    const rightFootY = 12 - Math.max(0, -stride) * 3;
    ctx.beginPath();
    ctx.ellipse(leftFootX, leftFootY, 4.5, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(rightFootX, rightFootY, 4.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Traveler robe / tunic
    const robeGrad = ctx.createLinearGradient(-10, -18, 10, 10);
    robeGrad.addColorStop(0, "#f2e2be");
    robeGrad.addColorStop(1, "#c8a36c");
    ctx.fillStyle = robeGrad;
    ctx.beginPath();
    ctx.moveTo(-9, 10 - bob);
    ctx.lineTo(-6, -12 - bob);
    ctx.lineTo(6, -12 - bob);
    ctx.lineTo(10, 10 - bob);
    ctx.closePath();
    ctx.fill();

    // Gold sash belt
    ctx.fillStyle = "#d4a24c";
    ctx.fillRect(-7.5, -3 - bob, 15, 3.5);

    // Head & hooded cloak
    ctx.fillStyle = "#e6cfa3";
    ctx.beginPath();
    ctx.arc(0, -19 - bob, 7.5, 0, Math.PI * 2);
    ctx.fill();

    // Hood shadow & face mask
    ctx.fillStyle = "#2b1d14";
    ctx.beginPath();
    ctx.arc(2.2, -18.5 - bob, 4.6, 0, Math.PI * 2);
    ctx.fill();

    // Glowing eyes
    ctx.fillStyle = "#7cf0d3";
    ctx.beginPath();
    ctx.arc(3.8, -19.2 - bob, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Hood rim
    ctx.strokeStyle = "#d9ae62";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -19 - bob, 7.5, Math.PI * 0.65, Math.PI * 1.9);
    ctx.stroke();

    // Brass tuning staff held in front hand
    const staffTilt = isMoving ? stride * 0.14 : 0.05;
    ctx.save();
    ctx.translate(9, -6 - bob);
    ctx.rotate(staffTilt);
    ctx.strokeStyle = "#c89a45";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, 16);
    ctx.lineTo(0, -16);
    ctx.stroke();

    // Glowing tuning fork tip
    ctx.fillStyle = "#6ef0d0";
    ctx.shadowColor = "#6ef0d0";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, -17, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  render(state, time) {
    const ctx = this.ctx;
    const w = this.virtualW;
    const h = this.virtualH;
    const P = window.MonochordPhysics;

    // Reset transform and apply HiDPI scaling + camera shake/zoom
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const cam = state.camera || { shakeX: 0, shakeY: 0, zoom: 1 };
    ctx.translate(w * 0.5 + cam.shakeX, h * 0.5 + cam.shakeY);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-w * 0.5, -h * 0.5);

    // Determine if active string ratio matches any unactivated target glyph
    const isHarmonized = state.targets.some(
      (t) => !t.activated && t.ratioId === state.activeRatio.id
    );

    // Ancient sandstone monolith court & desert environment
    this.drawDesertAndCourt(ctx, w, h, time, state.activeRatio.color, isHarmonized);

    // Expanding resonance rings
    if (state.rings) {
      for (const ring of state.rings) {
        const alpha = Math.max(0, ring.life / ring.maxLife);
        ctx.save();
        ctx.strokeStyle = ring.color;
        ctx.globalAlpha = alpha * 0.75;
        ctx.lineWidth = 2.5 * alpha + 1;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Chamber walls (carved sandstone barriers)
    ctx.save();
    ctx.strokeStyle = "#3a2819";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    for (const wall of state.walls) {
      ctx.beginPath();
      ctx.moveTo(wall.x1 + 2, wall.y1 + 3);
      ctx.lineTo(wall.x2 + 2, wall.y2 + 3);
      ctx.stroke();
    }
    ctx.strokeStyle = "#c9a06a";
    ctx.lineWidth = 6;
    for (const wall of state.walls) {
      ctx.beginPath();
      ctx.moveTo(wall.x1, wall.y1);
      ctx.lineTo(wall.x2, wall.y2);
      ctx.stroke();
    }
    ctx.restore();

    // Sound-sensitive sentries patrolling the central walkway
    this.drawSentries(ctx, state.sentries, time);

    // Player character on the monolith court
    this.drawPlayer(ctx, state.player, time);

    // Acoustic mirrors
    for (let i = 0; i < state.mirrors.length; i++) {
      const m = state.mirrors[i];
      const half = m.length * 0.5;
      const x1 = m.x - Math.cos(m.angle) * half;
      const y1 = m.y - Math.sin(m.angle) * half;
      const x2 = m.x + Math.cos(m.angle) * half;
      const y2 = m.y + Math.sin(m.angle) * half;

      // Glow
      ctx.save();
      ctx.strokeStyle = state.draggingMirror === i ? "rgba(82, 209, 178, 0.45)" : "rgba(224, 184, 108, 0.22)";
      ctx.lineWidth = 14;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Mirror bar
      ctx.strokeStyle = state.draggingMirror === i ? "#6ef0d0" : "#e0b86c";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Center pivot knob
      ctx.fillStyle = "#171b22";
      ctx.strokeStyle = "#f2cf84";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Target glyphs
    for (const target of state.targets) {
      const ratio = P.getRatioById(target.ratioId);
      const pulse = Math.sin(time * 3.2 + target.x) * 3;
      const r = target.radius + (target.activated ? 2 : 0);

      ctx.save();
      // Outer aura
      const aura = ctx.createRadialGradient(target.x, target.y, r * 0.2, target.x, target.y, r * 2.1);
      aura.addColorStop(0, target.activated ? `${ratio.color}66` : `${ratio.color}33`);
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(target.x, target.y, r * 2.1 + pulse, 0, Math.PI * 2);
      ctx.fill();

      // Ring
      ctx.strokeStyle = target.activated ? "#ffffff" : ratio.color;
      ctx.fillStyle = target.activated ? `${ratio.color}cc` : "rgba(18, 22, 29, 0.9)";
      ctx.lineWidth = target.activated ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.arc(target.x, target.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Label inside glyph
      ctx.fillStyle = target.activated ? "#101318" : ratio.color;
      ctx.font = "700 14px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(ratio.label, target.x, target.y);

      if (!target.activated) {
        ctx.fillStyle = "rgba(243, 239, 230, 0.55)";
        ctx.font = "600 10px 'Segoe UI', system-ui, sans-serif";
        ctx.fillText(ratio.name.toUpperCase(), target.x, target.y + r + 14);
      }
      ctx.restore();
    }

    // Monochord soundboard base
    const baseLeft = P.STRING_LEFT - 32;
    const baseRight = P.STRING_RIGHT + 32;
    const baseY = P.STRING_Y;

    ctx.save();
    ctx.fillStyle = "#191d25";
    ctx.strokeStyle = "rgba(224, 184, 108, 0.3)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(baseLeft, baseY + 18, baseRight - baseLeft, 48, 12);
    ctx.fill();
    ctx.stroke();

    // Carved stone rail groove for movable bridge positions
    const railStart = P.bridgeX(window.HARMONIC_RATIOS[0].bridgeT);
    const railEnd = P.bridgeX(window.HARMONIC_RATIOS[window.HARMONIC_RATIOS.length - 1].bridgeT);
    ctx.strokeStyle = "rgba(18, 12, 7, 0.72)";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(railStart, baseY + 25);
    ctx.lineTo(railEnd, baseY + 25);
    ctx.stroke();

    // Fret ratio tick marks & socket nodes
    for (const r of window.HARMONIC_RATIOS) {
      const tx = P.bridgeX(r.bridgeT);
      const isActive = r.id === state.activeRatio.id;
      ctx.strokeStyle = isActive ? r.color : "rgba(255, 255, 255, 0.22)";
      ctx.lineWidth = isActive ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(tx, baseY + 18);
      ctx.lineTo(tx, baseY + 32);
      ctx.stroke();

      // Socket circle along the stone rail
      ctx.fillStyle = isActive ? r.color : "#3b2a1c";
      ctx.strokeStyle = isActive ? "#fff5df" : "rgba(224, 184, 108, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(tx, baseY + 25, isActive ? 4.5 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isActive ? r.color : "rgba(243, 239, 230, 0.58)";
      ctx.font = isActive ? "700 12px 'Segoe UI', sans-serif" : "600 11px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(r.label, tx, baseY + 50);
    }

    // Tensioned anchor strings connecting the ancient stone obelisks to the monochord posts
    ctx.save();
    const leftObeliskAnchor = { x: 46, y: 432 };
    const rightObeliskAnchor = { x: w - 46, y: 432 };
    const vibOffset = state.waveAmp > 0.2 ? Math.sin(state.wavePhase) * Math.min(4, state.waveAmp * 0.14) : 0;

    // Outer glow of connecting cables
    ctx.strokeStyle = `${state.activeRatio.color}44`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(leftObeliskAnchor.x, leftObeliskAnchor.y);
    ctx.quadraticCurveTo(86, baseY - 26 + vibOffset, P.STRING_LEFT, baseY);
    ctx.moveTo(rightObeliskAnchor.x, rightObeliskAnchor.y);
    ctx.quadraticCurveTo(w - 86, baseY - 26 + vibOffset, P.STRING_RIGHT, baseY);
    ctx.stroke();

    // Crisp metallic tensioned string
    ctx.strokeStyle = "#f2cf84";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(leftObeliskAnchor.x, leftObeliskAnchor.y);
    ctx.quadraticCurveTo(86, baseY - 26 + vibOffset, P.STRING_LEFT, baseY);
    ctx.moveTo(rightObeliskAnchor.x, rightObeliskAnchor.y);
    ctx.quadraticCurveTo(w - 86, baseY - 26 + vibOffset, P.STRING_RIGHT, baseY);
    ctx.stroke();

    // Glowing anchor rings on the obelisks
    for (const anchor of [leftObeliskAnchor, rightObeliskAnchor]) {
      ctx.fillStyle = "#1c150f";
      ctx.strokeStyle = state.activeRatio.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(anchor.x, anchor.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // End posts
    for (const px of [P.STRING_LEFT, P.STRING_RIGHT]) {
      ctx.fillStyle = "#c89a45";
      ctx.fillRect(px - 6, baseY - 12, 12, 34);
      ctx.beginPath();
      ctx.arc(px, baseY - 12, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Inactive damped segment (left of bridge)
    const bx = typeof state.displayBridgeX === "number" ? state.displayBridgeX : P.bridgeX(state.activeRatio.bridgeT);
    if (bx > P.STRING_LEFT) {
      ctx.strokeStyle = "rgba(224, 184, 108, 0.35)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(P.STRING_LEFT, baseY);
      ctx.lineTo(bx, baseY);
      ctx.stroke();
    }

    // Exact string division measurement readout above the string
    const totalLen = P.STRING_RIGHT - P.STRING_LEFT;
    const activeFraction = (P.STRING_RIGHT - bx) / totalLen;
    const inactiveFraction = 1 - activeFraction;
    const freqHz = Math.round(220 * state.activeRatio.mult);
    ctx.save();
    ctx.font = "600 11px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    if (bx - P.STRING_LEFT > 68) {
      ctx.fillStyle = "rgba(243, 239, 230, 0.45)";
      ctx.fillText(
        `DAMPED · ${Math.round(inactiveFraction * 100)}%`,
        (P.STRING_LEFT + bx) * 0.5,
        baseY - 18
      );
    }
    ctx.fillStyle = state.activeRatio.color;
    ctx.fillText(
      `ACTIVE ${state.activeRatio.label} · ${Math.round(activeFraction * 100)}% L · ${freqHz} Hz`,
      (bx + P.STRING_RIGHT) * 0.5,
      baseY - 18
    );
    ctx.restore();

    // Vibrating active string segment (right of bridge)
    const segs = 48;
    // Sympathetic harmonic overtone ghost line
    if (state.waveAmp > 0.6) {
      ctx.save();
      ctx.strokeStyle = `${state.activeRatio.color}66`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const sx = bx + u * (P.STRING_RIGHT - bx);
        const sy = baseY - Math.sin(u * Math.PI) * Math.cos(state.wavePhase * 1.05) * (state.waveAmp * 0.72);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.restore();
    }

    ctx.strokeStyle = state.activeRatio.color;
    ctx.lineWidth = 4;
    ctx.shadowColor = state.activeRatio.color;
    ctx.shadowBlur = state.waveAmp > 2 ? 14 : 6;
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const sx = bx + u * (P.STRING_RIGHT - bx);
      let sy = baseY;
      if (state.draggingString) {
        const pull = Math.sin(u * Math.PI) * state.pullOffset;
        sy += pull;
      } else if (state.waveAmp > 0.2) {
        const standing = Math.sin(u * Math.PI) * Math.cos(state.wavePhase) * state.waveAmp;
        const harmonic = Math.sin(u * Math.PI * 2) * Math.cos(state.wavePhase * 2) * (state.waveAmp * 0.2);
        sy += standing + harmonic;
      }
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Aim preview while pulling string
    if (state.draggingString && state.pullOffset > 10) {
      const startX = (bx + P.STRING_RIGHT) * 0.5;
      const startY = baseY + state.pullOffset * 0.5;
      const aimX = startX + state.pullAimX * 140;
      const aimY = startY - Math.min(180, state.pullOffset * 2.2);
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = `${state.activeRatio.color}aa`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(aimX, aimY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Movable carved stone bridge block
    ctx.save();
    // Cast shadow
    ctx.fillStyle = "rgba(15, 10, 5, 0.45)";
    ctx.beginPath();
    ctx.roundRect(bx - 16, baseY + 16, 36, 12, 4);
    ctx.fill();

    // Tapered sandstone keystone body
    const stoneBridge = ctx.createLinearGradient(bx - 16, baseY - 16, bx + 16, baseY + 22);
    stoneBridge.addColorStop(0, state.draggingBridge ? "#d9b47f" : "#b89262");
    stoneBridge.addColorStop(0.55, "#87633e");
    stoneBridge.addColorStop(1, "#573d25");
    ctx.fillStyle = stoneBridge;
    ctx.strokeStyle = state.draggingBridge ? "#f5dc9d" : "#e0b86c";
    ctx.lineWidth = state.draggingBridge ? 2.4 : 1.8;
    ctx.beginPath();
    ctx.moveTo(bx - 9, baseY - 16);
    ctx.lineTo(bx + 9, baseY - 16);
    ctx.lineTo(bx + 17, baseY + 20);
    ctx.lineTo(bx - 17, baseY + 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing harmonic rune notch on the stone bridge (reacts when harmonized)
    const bridgeHarmonized = state.targets.some(
      (t) => !t.activated && t.ratioId === state.activeRatio.id
    );
    ctx.fillStyle = state.activeRatio.color;
    ctx.shadowColor = state.activeRatio.color;
    ctx.shadowBlur = bridgeHarmonized ? 18 : 8;
    ctx.beginPath();
    ctx.roundRect(bx - 3, baseY - 9, 6, 18, 2.5);
    ctx.fill();

    // Carved diamond glyph emblem on the bridge face
    ctx.fillStyle = bridgeHarmonized ? "#ffffff" : "rgba(255, 245, 220, 0.7)";
    ctx.font = "700 9px 'Segoe UI Symbol', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("✦", bx, baseY);
    ctx.restore();
    ctx.restore();

    // Pulses & trails
    for (const p of state.pulses) {
      if (p.trail.length > 1) {
        ctx.save();
        for (let i = 1; i < p.trail.length; i++) {
          const a = (i / p.trail.length) * 0.55;
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = a;
          ctx.lineWidth = (i / p.trail.length) * 6;
          ctx.beginPath();
          ctx.moveTo(p.trail[i - 1].x, p.trail[i - 1].y);
          ctx.lineTo(p.trail[i].x, p.trail[i].y);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.save();
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Particles
    for (const pt of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Eroding desert wind effects (active during Level 2)
    this.drawDesertWind(ctx, w, h, time, state.windStrength);

    // Smooth level transition fade
    if (state.fadeAlpha > 0.01) {
      ctx.fillStyle = `rgba(16, 11, 7, ${Math.min(1, state.fadeAlpha)})`;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }
}

window.MonochordRenderer = MonochordRenderer;
