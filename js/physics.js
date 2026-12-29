// Physics & wave helpers for G1406: Glyph Monochord
window.MonochordPhysics = {
  STRING_LEFT: 130,
  STRING_RIGHT: 830,
  STRING_Y: 475,
  GRAVITY: 42, // Subtle acoustic drift upward is handled by initial velocity; light downward pull

  getRatioById(id) {
    return window.HARMONIC_RATIOS.find((r) => r.id === id) || window.HARMONIC_RATIOS[0];
  },

  snapBridge(t) {
    let best = window.HARMONIC_RATIOS[0];
    let bestDist = Infinity;
    for (const r of window.HARMONIC_RATIOS) {
      const d = Math.abs(t - r.bridgeT);
      if (d < bestDist) {
        bestDist = d;
        best = r;
      }
    }
    if (bestDist < 0.06) {
      return best;
    }
    return best;
  },

  bridgeX(bridgeT) {
    return this.STRING_LEFT + bridgeT * (this.STRING_RIGHT - this.STRING_LEFT);
  },

  // Mathematical ratio detection: verifies exact string division proportions
  detectRatio(bridgeX, tolerance = 0.025) {
    const totalLen = this.STRING_RIGHT - this.STRING_LEFT;
    const actualFraction = Math.max(0, Math.min(1, (this.STRING_RIGHT - bridgeX) / totalLen));
    let best = window.HARMONIC_RATIOS[0];
    let bestError = Infinity;

    for (const r of window.HARMONIC_RATIOS) {
      const expectedFraction = 1 - r.bridgeT;
      const err = Math.abs(actualFraction - expectedFraction);
      if (err < bestError) {
        bestError = err;
        best = r;
      }
    }

    return {
      matched: bestError <= tolerance,
      ratio: best,
      errorPct: Number((bestError * 100).toFixed(2)),
      actualFraction,
    };
  },

  isExactProportion(activeRatioId, targetRatioId) {
    return activeRatioId === targetRatioId;
  },

  // Basic vibrating string physics: frequency scales with (1/L) * sqrt(tension)
  computeStringPhysics(activeRatio, tension = 1.0) {
    const lengthFraction = Math.max(0.25, 1 - activeRatio.bridgeT);
    const freqMult = (1 / lengthFraction) * Math.sqrt(Math.max(0.4, tension));
    const angularSpeed = 26 * freqMult;
    const damping = 0.24 - Math.min(0.1, lengthFraction * 0.06);
    return { lengthFraction, freqMult, angularSpeed, damping };
  },

  createPulse(x, y, vx, vy, ratio) {
    return {
      x,
      y,
      vx,
      vy,
      radius: 10,
      ratioId: ratio.id,
      color: ratio.color,
      mult: ratio.mult,
      life: 6.0,
      maxLife: 6.0,
      bounces: 0,
      trail: [],
    };
  },

  reflectPointOffSegment(pulse, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return false;

    let t = ((pulse.x - x1) * dx + (pulse.y - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const cx = x1 + t * dx;
    const cy = y1 + t * dy;

    const distX = pulse.x - cx;
    const distY = pulse.y - cy;
    const dist = Math.hypot(distX, distY);

    const hitDist = pulse.radius + 5;
    if (dist < hitDist && dist > 0.0001) {
      const nx = distX / dist;
      const ny = distY / dist;
      const dot = pulse.vx * nx + pulse.vy * ny;
      if (dot < 0) {
        pulse.vx -= 2 * dot * nx;
        pulse.vy -= 2 * dot * ny;
        // Slight push out to avoid sticking
        pulse.x = cx + nx * (hitDist + 1);
        pulse.y = cy + ny * (hitDist + 1);
        pulse.bounces += 1;
        return true;
      }
    }
    return false;
  },

  // Smooth circle vs line-segment collision (for walls & mirrors)
  resolveCircleVsSegment(entity, x1, y1, x2, y2, pad = 6) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return false;
    let t = ((entity.x - x1) * dx + (entity.y - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const cx = x1 + t * dx;
    const cy = y1 + t * dy;
    const distX = entity.x - cx;
    const distY = entity.y - cy;
    const dist = Math.hypot(distX, distY);
    const minDist = (entity.radius || 14) + pad;
    if (dist < minDist) {
      let nx, ny;
      if (dist > 0.0001) {
        nx = distX / dist;
        ny = distY / dist;
      } else {
        const segLen = Math.hypot(dx, dy) || 1;
        nx = -dy / segLen;
        ny = dx / segLen;
      }
      const push = minDist - dist;
      entity.x += nx * push;
      entity.y += ny * push;
      return true;
    }
    return false;
  },

  // Smooth circle vs axis-aligned rectangle collision (for stone bridge & platforms)
  resolveCircleVsRect(entity, rx, ry, rw, rh) {
    const closestX = Math.max(rx, Math.min(entity.x, rx + rw));
    const closestY = Math.max(ry, Math.min(entity.y, ry + rh));
    const dx = entity.x - closestX;
    const dy = entity.y - closestY;
    const dist = Math.hypot(dx, dy);
    const r = entity.radius || 14;
    if (dist < r) {
      if (dist > 0.0001) {
        const push = r - dist;
        entity.x += (dx / dist) * push;
        entity.y += (dy / dist) * push;
      } else {
        // Player center is inside the rect; push out via nearest edge
        const toLeft = entity.x - rx;
        const toRight = rx + rw - entity.x;
        const toTop = entity.y - ry;
        const toBottom = ry + rh - entity.y;
        const minEdge = Math.min(toLeft, toRight, toTop, toBottom);
        if (minEdge === toLeft) entity.x = rx - r;
        else if (minEdge === toRight) entity.x = rx + rw + r;
        else if (minEdge === toTop) entity.y = ry - r;
        else entity.y = ry + rh + r;
      }
      return true;
    }
    return false;
  },

  spawnParticles(list, x, y, color, count = 16, speed = 130) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.45 + Math.random() * 0.75);
      list.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0.5 + Math.random() * 0.35,
        maxLife: 0.85,
        size: 2 + Math.random() * 3,
        color,
      });
    }
  },
};
