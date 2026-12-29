// HTML5 Canvas 2D renderer for G1406: Glyph Monochord
class MonochordRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
  }

  render(state, time) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const P = window.MonochordPhysics;

    // Background
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.25, 40, w * 0.5, h * 0.5, w * 0.72);
    bg.addColorStop(0, "#1c222c");
    bg.addColorStop(1, "#0e1116");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle harmonic grid lines
    ctx.strokeStyle = "rgba(224, 184, 108, 0.05)";
    ctx.lineWidth = 1;
    for (let x = 80; x < w; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 80; y < h; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Chamber walls
    ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    for (const wall of state.walls) {
      ctx.beginPath();
      ctx.moveTo(wall.x1, wall.y1);
      ctx.lineTo(wall.x2, wall.y2);
      ctx.stroke();
    }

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

    // Fret ratio tick marks
    for (const r of window.HARMONIC_RATIOS) {
      const tx = P.bridgeX(r.bridgeT);
      const isActive = r.id === state.activeRatio.id;
      ctx.strokeStyle = isActive ? r.color : "rgba(255, 255, 255, 0.2)";
      ctx.lineWidth = isActive ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(tx, baseY + 18);
      ctx.lineTo(tx, baseY + 32);
      ctx.stroke();

      ctx.fillStyle = isActive ? r.color : "rgba(243, 239, 230, 0.52)";
      ctx.font = isActive ? "700 12px 'Segoe UI', sans-serif" : "600 11px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(r.label, tx, baseY + 50);
    }

    // End posts
    for (const px of [P.STRING_LEFT, P.STRING_RIGHT]) {
      ctx.fillStyle = "#c89a45";
      ctx.fillRect(px - 6, baseY - 12, 12, 34);
      ctx.beginPath();
      ctx.arc(px, baseY - 12, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Inactive damped segment (left of bridge)
    const bx = P.bridgeX(state.activeRatio.bridgeT);
    if (bx > P.STRING_LEFT) {
      ctx.strokeStyle = "rgba(224, 184, 108, 0.3)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(P.STRING_LEFT, baseY);
      ctx.lineTo(bx, baseY);
      ctx.stroke();
    }

    // Vibrating active string segment (right of bridge)
    ctx.strokeStyle = state.activeRatio.color;
    ctx.lineWidth = 3.5;
    ctx.shadowColor = state.activeRatio.color;
    ctx.shadowBlur = state.waveAmp > 2 ? 12 : 4;
    ctx.beginPath();
    const segs = 48;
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

    // Movable brass bridge
    ctx.fillStyle = state.draggingBridge ? "#f5dc9d" : "#e0b86c";
    ctx.strokeStyle = "#12151a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx, baseY - 14);
    ctx.lineTo(bx + 12, baseY + 18);
    ctx.lineTo(bx - 12, baseY + 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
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
  }
}

window.MonochordRenderer = MonochordRenderer;
