// HTML5 Canvas Renderer for G0782: GLYPH SPECTROSCOPE

const Renderer = (() => {
  const BEAM_COLORS = {
    white: { core: '#ffffff', glow: 'rgba(255, 244, 214, 0.55)' },
    red:   { core: '#ff5252', glow: 'rgba(255, 82, 82, 0.55)' },
    cyan:  { core: '#00f0ff', glow: 'rgba(0, 240, 255, 0.55)' },
    amber: { core: '#ffb74d', glow: 'rgba(255, 183, 77, 0.55)' }
  };

  function getNodePos(node, rails) {
    const rail = rails.find(r => r.id === node.railId);
    if (!rail) return { x: 0, y: 0 };
    return {
      x: rail.x1 + (rail.x2 - rail.x1) * node.t,
      y: rail.y1 + (rail.y2 - rail.y1) * node.t
    };
  }

  function drawBackground(ctx, width, height, time, particles, windStrength) {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#1a120b');
    bgGrad.addColorStop(0.45, '#2b1d12');
    bgGrad.addColorStop(1, '#120c07');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle sandstone grid / carved court lines
    ctx.strokeStyle = 'rgba(200, 157, 102, 0.06)';
    ctx.lineWidth = 1;
    const step = 64;
    for (let x = 0; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Distant monolith silhouettes
    ctx.fillStyle = 'rgba(15, 10, 6, 0.55)';
    const monoPositions = [0.12, 0.34, 0.68, 0.88];
    monoPositions.forEach((px, i) => {
      const mx = px * width;
      const mw = 36 + (i % 2) * 18;
      const mh = 140 + (i % 3) * 45;
      ctx.beginPath();
      ctx.moveTo(mx - mw / 2, height);
      ctx.lineTo(mx - mw / 3, height - mh);
      ctx.lineTo(mx, height - mh - 24);
      ctx.lineTo(mx + mw / 3, height - mh);
      ctx.lineTo(mx + mw / 2, height);
      ctx.closePath();
      ctx.fill();
    });

    // Volumetric atmospheric light rays
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 3; i++) {
      const rx = width * (0.2 + i * 0.3) + Math.sin(time * 0.25 + i) * 30;
      const rayGrad = ctx.createLinearGradient(rx, 0, rx + 120, height);
      rayGrad.addColorStop(0, 'rgba(240, 184, 73, 0.05)');
      rayGrad.addColorStop(1, 'rgba(240, 184, 73, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(rx - 40, 0);
      ctx.lineTo(rx + 60, 0);
      ctx.lineTo(rx + 220, height);
      ctx.lineTo(rx + 20, height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Floating dust particles
    ctx.save();
    particles.forEach(p => {
      ctx.fillStyle = `rgba(240, 200, 140, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x * width, p.y * height, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // Wind streaks during gusts
    if (windStrength > 0.15) {
      ctx.save();
      ctx.strokeStyle = `rgba(240, 200, 140, ${windStrength * 0.22})`;
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 14; i++) {
        const wy = ((i * 73 + time * 40) % height);
        const wx = ((time * (280 + windStrength * 300) + i * 190) % (width + 200)) - 200;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + 80 + windStrength * 70, wy + 12);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawRails(ctx, rails) {
    rails.forEach(rail => {
      const { x1, y1, x2, y2 } = rail;

      // Stone channel
      ctx.strokeStyle = 'rgba(20, 14, 9, 0.85)';
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Holographic cyan rail track
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.38)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Rail endcaps
      [[x1, y1], [x2, y2]].forEach(([cx, cy]) => {
        ctx.fillStyle = '#2a1f15';
        ctx.strokeStyle = '#c89d66';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    });
  }

  function drawObstacles(ctx, obstacles) {
    if (!obstacles || obstacles.length === 0) return;
    obstacles.forEach(obs => {
      ctx.save();
      ctx.translate(obs.x, obs.y);

      // Outer stone octagon
      ctx.fillStyle = '#22170e';
      ctx.strokeStyle = '#8b6b43';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8 + Math.PI / 8;
        const px = Math.cos(a) * obs.r;
        const py = Math.sin(a) * obs.r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Carved inner glyph
      ctx.strokeStyle = 'rgba(200, 157, 102, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, obs.r * 0.55, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(244, 234, 213, 0.6)';
      ctx.font = '600 11px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(obs.label || 'OBELISK', 0, 0);

      ctx.restore();
    });
  }

  function drawSource(ctx, source, time) {
    const { x, y } = source;
    const pulse = 1 + Math.sin(time * 4) * 0.08;

    ctx.save();
    ctx.fillStyle = '#2b1e14';
    ctx.strokeStyle = '#f0b849';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const grad = ctx.createRadialGradient(x, y, 2, x, y, 24 * pulse);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.4, '#ffd984');
    grad.addColorStop(1, 'rgba(240, 184, 73, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, 24 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(244, 234, 213, 0.75)';
    ctx.font = '600 11px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SOLAR SOURCE', x, y + 46);
    ctx.restore();
  }

  function drawBeams(ctx, beams, time) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    beams.forEach(beam => {
      const style = BEAM_COLORS[beam.color] || BEAM_COLORS.white;

      ctx.strokeStyle = style.glow;
      ctx.lineWidth = 11 + Math.sin(time * 8) * 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(beam.x2, beam.y2);
      ctx.stroke();

      ctx.strokeStyle = style.core;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(beam.x2, beam.y2);
      ctx.stroke();
    });

    ctx.restore();
  }

  function drawNodes(ctx, nodes, rails, hoveredId, draggedId, selectedId, collisionIds) {
    nodes.forEach(node => {
      const { x, y } = getNodePos(node, rails);
      const isHovered = node.id === hoveredId;
      const isDragged = node.id === draggedId;
      const isSelected = node.id === selectedId;
      const isColliding = collisionIds.has(node.id);

      ctx.save();
      ctx.translate(x, y);

      if (isColliding) {
        ctx.strokeStyle = '#ff5252';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.stroke();
      } else if (isSelected || isHovered || isDragged) {
        ctx.strokeStyle = isSelected ? '#f0b849' : 'rgba(0, 240, 255, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 30, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (node.type === 'prism') {
        ctx.fillStyle = 'rgba(0, 240, 255, 0.22)';
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
          const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
          const px = Math.cos(a) * 22;
          const py = Math.sin(a) * 22;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Mirror bar aligned with node.angleDeg
        ctx.save();
        ctx.rotate((node.angleDeg * Math.PI) / 180);
        ctx.fillStyle = 'rgba(240, 184, 73, 0.28)';
        ctx.strokeStyle = '#f0b849';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-24, -6, 48, 12, 4);
        ctx.fill();
        ctx.stroke();

        // Reflective sheen line
        ctx.strokeStyle = '#fff5d6';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.lineTo(18, 0);
        ctx.stroke();
        ctx.restore();

        // Angle readout badge
        ctx.fillStyle = 'rgba(240, 184, 73, 0.85)';
        ctx.font = '600 11px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${node.angleDeg}°`, 0, 38);
      }

      ctx.restore();
    });
  }

  function drawLocks(ctx, locks, mismatchIds, time) {
    locks.forEach(lock => {
      const { x, y } = lock;
      const style = BEAM_COLORS[lock.color] || BEAM_COLORS.cyan;
      const aligned = lock.locked || lock.charge >= 1;
      const isMismatch = mismatchIds && mismatchIds.has(lock.id);

      ctx.save();
      // Pedestal
      ctx.fillStyle = aligned ? 'rgba(0, 240, 255, 0.16)' : 'rgba(24, 17, 11, 0.92)';
      ctx.strokeStyle = aligned ? style.core : (isMismatch ? '#ff5252' : 'rgba(200, 157, 102, 0.5)');
      ctx.lineWidth = aligned ? 3 : 2.5;
      ctx.beginPath();
      ctx.arc(x, y, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Charge progress arc
      if (lock.charge > 0) {
        ctx.strokeStyle = style.core;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(x, y, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, lock.charge));
        ctx.stroke();
      }

      // Resonance pulse when locked
      if (aligned) {
        const pulseR = 38 + Math.sin(time * 4) * 3;
        ctx.strokeStyle = style.glow;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, pulseR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Elemental glyph
      ctx.fillStyle = style.core;
      ctx.font = 'bold 22px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lock.glyph, x, y + 1);

      // Label
      ctx.fillStyle = aligned ? '#ffffff' : 'rgba(244, 234, 213, 0.8)';
      ctx.font = '600 11px Segoe UI, sans-serif';
      ctx.fillText(`${lock.name} (${lock.color.toUpperCase()})`, x, y + 48);

      if (isMismatch && !aligned) {
        ctx.fillStyle = '#ff8a80';
        ctx.font = '700 10px Segoe UI, sans-serif';
        ctx.fillText('WRONG COLOR', x, y - 42);
      }

      ctx.restore();
    });
  }

  return {
    getNodePos,
    drawBackground,
    drawRails,
    drawObstacles,
    drawSource,
    drawBeams,
    drawNodes,
    drawLocks
  };
})();
