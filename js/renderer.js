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
