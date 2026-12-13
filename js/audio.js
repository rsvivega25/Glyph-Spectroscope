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
