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
      const clearedBadge = completedStages.has(idx) ? ' âœ“ CLEARED' : '';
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
    mirrorAngleLabel.textContent = `MIRROR: ${node.angleDeg}Â°`;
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
