// Core Game Loop, Raycasting, Physics & UI Controller for G0782: GLYPH SPECTROSCOPE

(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // UI Elements
  const mainMenu = document.getElementById('mainMenu');
  const hud = document.getElementById('hud');
  const hudStageName = document.getElementById('hudStageName');
  const hudLocksCount = document.getElementById('hudLocksCount');
  const hudWindStatus = document.getElementById('hudWindStatus');
  const windIndicator = document.getElementById('windIndicator');
  const hudToast = document.getElementById('hudToast');

  const mirrorControls = document.getElementById('mirrorControls');
  const mirrorAngleLabel = document.getElementById('mirrorAngleLabel');
  const btnRotateLeft = document.getElementById('btnRotateLeft');
  const btnRotateRight = document.getElementById('btnRotateRight');
  const btnHint = document.getElementById('btnHint');

  const howToPlayModal = document.getElementById('howToPlayModal');
  const levelSelectModal = document.getElementById('levelSelectModal');
  const levelCardsContainer = document.getElementById('levelCards');
  const settingsModal = document.getElementById('settingsModal');
  const stageClearModal = document.getElementById('stageClearModal');
  const clearTitle = document.getElementById('clearTitle');
  const clearMessage = document.getElementById('clearMessage');
  const btnNextStage = document.getElementById('btnNextStage');

  // Game State
  let mode = 'menu'; // 'menu' | 'playing' | 'cleared'
  let currentStageIdx = 0;
  let stage = null;
  let beams = [];
  let hoveredNodeId = null;
  let draggedNodeId = null;
  let selectedNodeId = null;
  let dragStartPos = null;
  let didDragMove = false;
  let collisionIds = new Set();
  let mismatchLockIds = new Set();
  let completedStages = new Set();
  let highParticles = true;
  let particles = [];
  let toastTimeout = null;
  let lastTime = performance.now();
  let elapsed = 0;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  function getViewportTransform() {
    const scale = Math.min(canvas.width / VIRTUAL_W, canvas.height / VIRTUAL_H);
    const offsetX = (canvas.width - VIRTUAL_W * scale) / 2;
    const offsetY = (canvas.height - VIRTUAL_H * scale) / 2;
    return { scale, offsetX, offsetY };
  }

  function initParticles() {
    const count = highParticles ? 65 : 22;
    particles = [];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random(),
        y: Math.random(),
        vx: 0.005 + Math.random() * 0.012,
        vy: -0.004 + Math.random() * 0.008,
        size: 1 + Math.random() * 2.2,
        alpha: 0.15 + Math.random() * 0.45
      });
    }
  }
  initParticles();

  function showToast(msg, durationMs = 1800) {
    hudToast.textContent = msg;
    hudToast.classList.remove('hidden');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      hudToast.classList.add('hidden');
    }, durationMs);
  }

  function renderLevelCards() {
    levelCardsContainer.innerHTML = '';
    LEVELS.forEach((lvl, idx) => {
      const card = document.createElement('div');
      card.className = 'level-card';
      card.setAttribute('data-stage', String(idx));
      const clearedBadge = completedStages.has(idx) ? ' ✓ CLEARED' : '';
      card.innerHTML = `
        <div class="level-num">STAGE 0${idx + 1}${clearedBadge}</div>
        <h3>${lvl.shortTitle}</h3>
        <p>${lvl.subtitle}</p>
        <span class="level-tag">DIFFICULTY: ${lvl.difficulty}</span>
      `;
      card.addEventListener('click', () => {
        closeModal(levelSelectModal);
        loadStage(idx);
      });
      levelCardsContainer.appendChild(card);
    });
  }
  renderLevelCards();

  function updateMirrorControls() {
    if (!stage || !selectedNodeId) {
      mirrorControls.classList.add('hidden');
      return;
    }
    const node = stage.nodes.find(n => n.id === selectedNodeId);
    if (!node || node.type !== 'mirror') {
      mirrorControls.classList.add('hidden');
      return;
    }
    mirrorAngleLabel.textContent = `MIRROR: ${node.angleDeg}°`;
    mirrorControls.classList.remove('hidden');
  }

  function rotateMirror(node, deltaDeg) {
    if (!node || node.type !== 'mirror') return;
    let next = ((node.angleDeg + deltaDeg + 90) % 180 + 180) % 180 - 90;
    if (next === -90) next = 90;
    node.angleDeg = next;
    AudioSys.playClick();
    updateMirrorControls();
  }

  function loadStage(idx) {
    currentStageIdx = idx;
    stage = JSON.parse(JSON.stringify(LEVELS[idx]));
    mode = 'playing';
    draggedNodeId = null;
    hoveredNodeId = null;
    selectedNodeId = null;
    collisionIds.clear();
    mismatchLockIds.clear();

    mainMenu.classList.remove('active');
    mainMenu.classList.add('hidden');
    stageClearModal.classList.remove('active');
    stageClearModal.classList.add('hidden');
    hud.classList.remove('hidden');

    hudStageName.textContent = stage.name;
    updateHudLocks();
    updateMirrorControls();
    showToast(stage.subtitle, 3200);
  }

  function updateHudLocks() {
    if (!stage) return;
    const aligned = stage.locks.filter(l => l.locked || l.charge >= 1).length;
    hudLocksCount.textContent = `${aligned} / ${stage.locks.length}`;
  }

  // Ray-circle intersection in virtual court coordinates
  function intersectRayCircle(ox, oy, dx, dy, cx, cy, r) {
    const fx = ox - cx;
    const fy = oy - cy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - r * r;
    const disc = b * b - 4 * c;
    if (disc < 0) return null;
    const sqrtDisc = Math.sqrt(disc);
    const t1 = (-b - sqrtDisc) / 2;
    if (t1 > 8) return t1;
    const t2 = (-b + sqrtDisc) / 2;
    if (t2 > 8) return t2;
    return null;
  }

  // True optical reflection off a double-sided mirror with surface angle `surfaceDeg`
  function reflectAngle(incomingDeg, surfaceDeg) {
    const inRad = (incomingDeg * Math.PI) / 180;
    const dx = Math.cos(inRad);
    const dy = Math.sin(inRad);
    const normRad = ((surfaceDeg - 90) * Math.PI) / 180;
    const nx = Math.cos(normRad);
    const ny = Math.sin(normRad);
    const dot = dx * nx + dy * ny;
    const rx = dx - 2 * dot * nx;
    const ry = dy - 2 * dot * ny;
    return (Math.atan2(ry, rx) * 180) / Math.PI;
  }

  function castBeams(windDeflectionDeg) {
    beams = [];
    const hitLocks = new Set();
    mismatchLockIds.clear();

    const queue = [
      {
        x: stage.source.x,
        y: stage.source.y,
        angleDeg: stage.source.angleDeg + windDeflectionDeg,
        color: stage.source.color,
        depth: 0,
        ignoreNodeId: null
      }
    ];

    while (queue.length > 0) {
      const ray = queue.shift();
      if (ray.depth > 8) continue;

      const rad = (ray.angleDeg * Math.PI) / 180;
      const dx = Math.cos(rad);
      const dy = Math.sin(rad);

      let closestT = 1800;
      let hitType = null;
      let hitObj = null;

      // Check nodes
      stage.nodes.forEach(node => {
        if (node.id === ray.ignoreNodeId) return;
        const { x: nx, y: ny } = Renderer.getNodePos(node, stage.rails);
        const t = intersectRayCircle(ray.x, ray.y, dx, dy, nx, ny, 24);
        if (t !== null && t < closestT) {
          closestT = t;
          hitType = 'node';
          hitObj = { node, nx, ny };
        }
      });

      // Check stone obelisk obstacles
      if (stage.obstacles) {
        stage.obstacles.forEach(obs => {
          const t = intersectRayCircle(ray.x, ray.y, dx, dy, obs.x, obs.y, obs.r);
          if (t !== null && t < closestT) {
            closestT = t;
            hitType = 'obstacle';
            hitObj = obs;
          }
        });
      }

      // Check elemental locks
      stage.locks.forEach(lock => {
        const t = intersectRayCircle(ray.x, ray.y, dx, dy, lock.x, lock.y, 28);
        if (t !== null && t < closestT) {
          closestT = t;
          hitType = 'lock';
          hitObj = lock;
        }
      });

      const ex = ray.x + dx * closestT;
      const ey = ray.y + dy * closestT;
      beams.push({ x1: ray.x, y1: ray.y, x2: ex, y2: ey, color: ray.color });

      if (hitType === 'node') {
        const { node, nx, ny } = hitObj;
        if (node.type === 'prism') {
          if (ray.color === 'white') {
            queue.push({ x: nx, y: ny, angleDeg: ray.angleDeg - 28, color: 'red', depth: ray.depth + 1, ignoreNodeId: node.id });
            queue.push({ x: nx, y: ny, angleDeg: ray.angleDeg, color: 'cyan', depth: ray.depth + 1, ignoreNodeId: node.id });
            queue.push({ x: nx, y: ny, angleDeg: ray.angleDeg + 28, color: 'amber', depth: ray.depth + 1, ignoreNodeId: node.id });
          } else {
            // Colored beams pass through prisms undisturbed
            queue.push({ x: nx, y: ny, angleDeg: ray.angleDeg, color: ray.color, depth: ray.depth + 1, ignoreNodeId: node.id });
          }
        } else if (node.type === 'mirror') {
          const newAngle = reflectAngle(ray.angleDeg, node.angleDeg);
          queue.push({ x: nx, y: ny, angleDeg: newAngle, color: ray.color, depth: ray.depth + 1, ignoreNodeId: node.id });
        }
      } else if (hitType === 'lock') {
        if (hitObj.color === ray.color) {
          hitLocks.add(hitObj.id);
        } else {
          mismatchLockIds.add(hitObj.id);
        }
      }
    }

    return hitLocks;
  }

  function update(dt) {
    elapsed += dt;

    particles.forEach(p => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x > 1.05) p.x = -0.05;
      if (p.y < -0.05) p.y = 1.05;
      if (p.y > 1.05) p.y = -0.05;
    });

    if (mode !== 'playing' || !stage) return;

    const windWave = Math.sin((elapsed / stage.windCycleSec) * Math.PI * 2);
    const currentWind = Math.max(0, windWave) * stage.windStrength;
    AudioSys.setWindIntensity(currentWind);

    if (currentWind > 0.32) {
      hudWindStatus.textContent = `WIND: GUST (${Math.round(currentWind * 100)}%)`;
      windIndicator.classList.add('gust');
    } else {
      hudWindStatus.textContent = 'WIND: CALM';
      windIndicator.classList.remove('gust');
    }

    // Gentle atmospheric sway that never makes puzzles frustrating
    const windDeflectionDeg = Math.sin(elapsed * 1.8) * currentWind * 1.4;
    const hitLocks = castBeams(windDeflectionDeg);

    let allAligned = true;
    stage.locks.forEach(lock => {
      if (lock.locked) {
        lock.charge = 1;
        return;
      }
      if (hitLocks.has(lock.id)) {
        lock.charge = Math.min(1, lock.charge + dt * 1.15);
        if (lock.charge >= 1) {
          lock.locked = true;
          AudioSys.playLockAligned();
          showToast(`${lock.name} LOCKED IN!`, 1400);
        }
      } else {
        lock.charge = Math.max(0, lock.charge - dt * 0.25);
      }
      if (!lock.locked) allAligned = false;
    });

    updateHudLocks();

    if (allAligned) {
      mode = 'cleared';
      completedStages.add(currentStageIdx);
      renderLevelCards();
      AudioSys.setWindIntensity(0);
      AudioSys.playStageClear();

      const isLast = currentStageIdx >= LEVELS.length - 1;
      clearTitle.textContent = isLast ? 'SPECTROSCOPE MASTERED' : 'COURT ALIGNED';
      clearMessage.textContent = isLast
        ? `All ${LEVELS.length} monolith courts have achieved full spectral resonance!`
        : 'All elemental absorption locks have reached full spectral resonance.';
      btnNextStage.style.display = isLast ? 'none' : 'inline-block';
      stageClearModal.classList.remove('hidden');
      stageClearModal.classList.add('active');
    }
  }

  function render() {
    const w = canvas.width;
    const h = canvas.height;
    const windWave = stage && mode === 'playing'
      ? Math.max(0, Math.sin((elapsed / stage.windCycleSec) * Math.PI * 2)) * stage.windStrength
      : 0.15;

    Renderer.drawBackground(ctx, w, h, elapsed, particles, windWave);

    if (mode === 'playing' || mode === 'cleared') {
      const { scale, offsetX, offsetY } = getViewportTransform();
      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      Renderer.drawRails(ctx, stage.rails);
      Renderer.drawObstacles(ctx, stage.obstacles);
      Renderer.drawBeams(ctx, beams, elapsed);
      Renderer.drawSource(ctx, stage.source, elapsed);
      Renderer.drawLocks(ctx, stage.locks, mismatchLockIds, elapsed);
      Renderer.drawNodes(ctx, stage.nodes, stage.rails, hoveredNodeId, draggedNodeId, selectedNodeId, collisionIds);

      ctx.restore();
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // Pointer / Drag / Rotate Interaction
  function getPointerVirtual(e) {
    const rect = canvas.getBoundingClientRect();
    const { scale, offsetX, offsetY } = getViewportTransform();
    return {
      x: (e.clientX - rect.left - offsetX) / scale,
      y: (e.clientY - rect.top - offsetY) / scale
    };
  }

  function findNodeAt(p) {
    for (const node of stage.nodes) {
      const { x, y } = Renderer.getNodePos(node, stage.rails);
      if (Math.hypot(p.x - x, p.y - y) < 34) {
        return node;
      }
    }
    return null;
  }

  canvas.addEventListener('pointerdown', e => {
    if (mode !== 'playing' || !stage) return;
    AudioSys.init();
    const p = getPointerVirtual(e);
    const hit = findNodeAt(p);

    if (hit) {
      draggedNodeId = hit.id;
      selectedNodeId = hit.id;
      dragStartPos = p;
      didDragMove = false;
      AudioSys.playGrab();
      canvas.style.cursor = 'grabbing';
      canvas.setPointerCapture(e.pointerId);
      updateMirrorControls();
    } else {
      selectedNodeId = null;
      updateMirrorControls();
    }
  });

  canvas.addEventListener('pointermove', e => {
    if (mode !== 'playing' || !stage) return;
    const p = getPointerVirtual(e);

    if (draggedNodeId) {
      if (dragStartPos && Math.hypot(p.x - dragStartPos.x, p.y - dragStartPos.y) > 5) {
        didDragMove = true;
      }

      const node = stage.nodes.find(n => n.id === draggedNodeId);
      const rail = stage.rails.find(r => r.id === node.railId);
      const vx = rail.x2 - rail.x1;
      const vy = rail.y2 - rail.y1;
      const lenSq = vx * vx + vy * vy;
      let t = ((p.x - rail.x1) * vx + (p.y - rail.y1) * vy) / lenSq;
      t = Math.max(0.05, Math.min(0.95, t));

      const candX = rail.x1 + vx * t;
      const candY = rail.y1 + vy * t;

      let collides = false;
      collisionIds.clear();
      for (const other of stage.nodes) {
        if (other.id === node.id) continue;
        const { x: ox, y: oy } = Renderer.getNodePos(other, stage.rails);
        if (Math.hypot(candX - ox, candY - oy) < 56) {
          collides = true;
          collisionIds.add(node.id);
          collisionIds.add(other.id);
        }
      }

      if (collides) {
        AudioSys.playWarning();
        showToast('COLLISION WARNING: Nodes cannot overlap!');
      } else {
        node.t = t;
      }
    } else {
      const hit = findNodeAt(p);
      hoveredNodeId = hit ? hit.id : null;
      canvas.style.cursor = hoveredNodeId ? 'grab' : 'default';
    }
  });

  function endDrag() {
    if (draggedNodeId && !didDragMove) {
      const node = stage.nodes.find(n => n.id === draggedNodeId);
      if (node && node.type === 'mirror') {
        rotateMirror(node, 15);
      }
    }
    draggedNodeId = null;
    dragStartPos = null;
    collisionIds.clear();
    canvas.style.cursor = hoveredNodeId ? 'grab' : 'default';
  }

  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  canvas.addEventListener('wheel', e => {
    if (mode !== 'playing' || !stage) return;
    const targetId = hoveredNodeId || selectedNodeId;
    if (!targetId) return;
    const node = stage.nodes.find(n => n.id === targetId);
    if (node && node.type === 'mirror') {
      e.preventDefault();
      rotateMirror(node, e.deltaY > 0 ? 15 : -15);
    }
  }, { passive: false });

  window.addEventListener('keydown', e => {
    if (mode !== 'playing' || !stage || !selectedNodeId) return;
    const node = stage.nodes.find(n => n.id === selectedNodeId);
    if (!node || node.type !== 'mirror') return;
    if (e.key === 'q' || e.key === 'Q' || e.key === 'ArrowLeft') {
      rotateMirror(node, -15);
    } else if (e.key === 'e' || e.key === 'E' || e.key === 'ArrowRight') {
      rotateMirror(node, 15);
    }
  });

  btnRotateLeft.addEventListener('click', () => {
    if (!stage || !selectedNodeId) return;
    const node = stage.nodes.find(n => n.id === selectedNodeId);
    rotateMirror(node, -15);
  });

  btnRotateRight.addEventListener('click', () => {
    if (!stage || !selectedNodeId) return;
    const node = stage.nodes.find(n => n.id === selectedNodeId);
    rotateMirror(node, 15);
  });

  btnHint.addEventListener('click', () => {
    if (!stage) return;
    AudioSys.playClick();
    showToast(`HINT: ${stage.hint}`, 5000);
  });

  // UI Button Wiring
  function openModal(modal) {
    AudioSys.playClick();
    modal.classList.remove('hidden');
    requestAnimationFrame(() => modal.classList.add('active'));
  }

  function closeModal(modal) {
    AudioSys.playClick();
    modal.classList.remove('active');
    setTimeout(() => modal.classList.add('hidden'), 250);
  }

  function returnToMenu() {
    mode = 'menu';
    AudioSys.setWindIntensity(0);
    hud.classList.add('hidden');
    mirrorControls.classList.add('hidden');
    mainMenu.classList.remove('hidden');
    requestAnimationFrame(() => mainMenu.classList.add('active'));
  }

  document.getElementById('btnStartGame').addEventListener('click', () => {
    AudioSys.playClick();
    loadStage(0);
  });

  document.getElementById('btnHowToPlay').addEventListener('click', () => openModal(howToPlayModal));
  document.getElementById('btnLevelSelect').addEventListener('click', () => {
    renderLevelCards();
    openModal(levelSelectModal);
  });
  document.getElementById('btnSettings').addEventListener('click', () => openModal(settingsModal));

  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.getAttribute('data-close'));
      closeModal(target);
    });
  });

  document.getElementById('btnResetStage').addEventListener('click', () => {
    AudioSys.playClick();
    loadStage(currentStageIdx);
  });

  document.getElementById('btnPauseMenu').addEventListener('click', () => {
    AudioSys.playClick();
    returnToMenu();
  });

  btnNextStage.addEventListener('click', () => {
    AudioSys.playClick();
    loadStage(currentStageIdx + 1);
  });

  document.getElementById('btnClearMenu').addEventListener('click', () => {
    AudioSys.playClick();
    closeModal(stageClearModal);
    returnToMenu();
  });

  // Settings
  document.getElementById('toggleSfx').addEventListener('change', e => {
    AudioSys.setSfxEnabled(e.target.checked);
  });
  document.getElementById('toggleAmbient').addEventListener('change', e => {
    AudioSys.setAmbientEnabled(e.target.checked);
  });
  document.getElementById('toggleParticles').addEventListener('change', e => {
    highParticles = e.target.checked;
    initParticles();
  });
})();
