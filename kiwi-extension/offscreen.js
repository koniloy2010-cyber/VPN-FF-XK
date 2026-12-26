// XKB VPN Offscreen Audio Core
let audioCtx = null;
let micStream = null;
let micSource = null;
let micGain = null;
let masterGain = null;
let grrrOsc = null;
let grrrSubOsc = null;
let grrrLfo = null;
let grrrGain = null;
let beatGain = null;
let beatTimer = null;
let isRunning = false;

function makeDistortionCurve(amount = 75) {
  const k = amount;
  const n_samples = 44100;
  const curve = new Float32Array(n_samples);
  const deg = Math.PI / 180;
  for (let i = 0; i < n_samples; ++i) {
    const x = (i * 2) / n_samples - 1;
    curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

function initAudioEngine() {
  if (audioCtx) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  audioCtx = new AudioContextClass({ latencyHint: 'interactive' });

  masterGain = audioCtx.createGain();
  masterGain.gain.setValueAtTime(1.8, audioCtx.currentTime);

  const compressor = audioCtx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-4, audioCtx.currentTime);
  compressor.ratio.setValueAtTime(16, audioCtx.currentTime);

  masterGain.connect(compressor);
  compressor.connect(audioCtx.destination);

  // Setup Continuous Grrr Engine
  grrrGain = audioCtx.createGain();
  grrrGain.gain.setValueAtTime(0.7, audioCtx.currentTime);

  grrrOsc = audioCtx.createOscillator();
  grrrOsc.type = 'sawtooth';
  grrrOsc.frequency.setValueAtTime(54, audioCtx.currentTime);

  grrrSubOsc = audioCtx.createOscillator();
  grrrSubOsc.type = 'triangle';
  grrrSubOsc.frequency.setValueAtTime(27, audioCtx.currentTime);

  grrrLfo = audioCtx.createOscillator();
  grrrLfo.type = 'sawtooth';
  grrrLfo.frequency.setValueAtTime(12, audioCtx.currentTime);

  const lfoGain = audioCtx.createGain();
  lfoGain.gain.setValueAtTime(22, audioCtx.currentTime);
  grrrLfo.connect(lfoGain);
  lfoGain.connect(grrrOsc.frequency);

  const distortion = audioCtx.createWaveShaper();
  distortion.curve = makeDistortionCurve(80);

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(450, audioCtx.currentTime);
  filter.Q.setValueAtTime(3.5, audioCtx.currentTime);

  grrrOsc.connect(distortion);
  grrrSubOsc.connect(distortion);
  distortion.connect(filter);
  filter.connect(grrrGain);
  grrrGain.connect(masterGain);

  grrrOsc.start();
  grrrSubOsc.start();
  grrrLfo.start();

  // Setup Beat Engine
  beatGain = audioCtx.createGain();
  beatGain.gain.setValueAtTime(0.8, audioCtx.currentTime);
  beatGain.connect(masterGain);

  startBeatSequencer();
}

function triggerKick() {
  if (!audioCtx || !beatGain) return;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  const now = audioCtx.currentTime;

  osc.type = 'sine';
  osc.frequency.setValueAtTime(150, now);
  osc.frequency.exponentialRampToValueAtTime(38, now + 0.12);

  g.gain.setValueAtTime(1.0, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

  osc.connect(g);
  g.connect(beatGain);
  osc.start(now);
  osc.stop(now + 0.36);
}

function startBeatSequencer() {
  if (beatTimer) clearInterval(beatTimer);
  let step = 0;
  beatTimer = setInterval(() => {
    step = (step + 1) % 8;
    if (step === 0 || step === 4) {
      triggerKick();
    }
  }, 250);
}

async function startMicCapture() {
  try {
    micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false
      }
    });
    micSource = audioCtx.createMediaStreamSource(micStream);
    micGain = audioCtx.createGain();
    micGain.gain.setValueAtTime(2.5, audioCtx.currentTime);

    micSource.connect(micGain);
    micGain.connect(masterGain);

    // Keep alive carrier for Free Fire background execution
    const carrier = document.getElementById('keepAliveCarrier');
    if (carrier) {
      carrier.play().catch(() => {});
    }
  } catch (err) {
    console.warn('Mic permission error:', err);
  }
}

chrome.runtime.onMessage.addListener(async (msg) => {
  if (msg.action === 'START_BOOSTER') {
    initAudioEngine();
    await audioCtx.resume();
    await startMicCapture();
    isRunning = true;
  } else if (msg.action === 'STOP_BOOSTER') {
    if (micStream) {
      micStream.getTracks().forEach(t => t.stop());
      micStream = null;
    }
    if (audioCtx && audioCtx.state !== 'closed') {
      audioCtx.suspend();
    }
    isRunning = false;
  } else if (msg.action === 'UPDATE_CONFIG') {
    if (msg.micBoost && micGain && audioCtx) {
      micGain.gain.setTargetAtTime(msg.micBoost / 50, audioCtx.currentTime, 0.05);
    }
    if (msg.grrrGain && grrrGain && audioCtx) {
      grrrGain.gain.setTargetAtTime(msg.grrrGain, audioCtx.currentTime, 0.05);
    }
  }
});
