// Procedural Web Audio API Synthesizer for G0782: GLYPH SPECTROSCOPE

const AudioSys = (() => {
  let ctx = null;
  let sfxEnabled = true;
  let ambientEnabled = true;
  let windGain = null;
  let windFilter = null;
  let ambientStarted = false;

  function init() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    if (!ambientStarted && ambientEnabled) {
      startAmbientWind();
    }
  }

  function startAmbientWind() {
    if (!ctx || ambientStarted) return;
    ambientStarted = true;

    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 320;
    windFilter.Q.value = 2.5;

    windGain = ctx.createGain();
    windGain.gain.value = ambientEnabled ? 0.035 : 0;

    whiteNoise.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(ctx.destination);
    whiteNoise.start();
  }

  function setWindIntensity(strength) {
    if (!ctx || !windGain || !windFilter) return;
    const targetGain = ambientEnabled ? 0.03 + strength * 0.08 : 0;
    const targetFreq = 280 + strength * 420;
    windGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.3);
    windFilter.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.3);
  }

  function playTone(freq, type = 'sine', duration = 0.15, volume = 0.12) {
    if (!sfxEnabled || !ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  function playClick() {
    init();
    playTone(680, 'triangle', 0.08, 0.08);
  }

  function playGrab() {
    init();
    playTone(440, 'sine', 0.1, 0.07);
    setTimeout(() => playTone(660, 'sine', 0.08, 0.05), 35);
  }

  function playLockAligned() {
    init();
    playTone(523.25, 'sine', 0.25, 0.1);
    setTimeout(() => playTone(783.99, 'sine', 0.3, 0.1), 80);
  }

  function playWarning() {
    init();
    playTone(180, 'sawtooth', 0.18, 0.07);
  }

  function playStageClear() {
    init();
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      setTimeout(() => playTone(n, 'triangle', 0.4, 0.11), idx * 110);
    });
  }

  function setSfxEnabled(val) {
    sfxEnabled = val;
  }

  function setAmbientEnabled(val) {
    ambientEnabled = val;
    if (windGain && ctx) {
      windGain.gain.setTargetAtTime(val ? 0.035 : 0, ctx.currentTime, 0.2);
    }
  }

  return {
    init,
    setWindIntensity,
    playClick,
    playGrab,
    playLockAligned,
    playWarning,
    playStageClear,
    setSfxEnabled,
    setAmbientEnabled
  };
})();
