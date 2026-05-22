let audioCtx = null;
let masterGain = null;

function ensureContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.3;
    masterGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function playTone(freq, duration, type = 'square', volume = 0.3) {
  const ctx = ensureContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.value = volume;
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

function playNoise(duration, volume = 0.2) {
  const ctx = ensureContext();
  const bufferSize = Math.floor(ctx.sampleRate * duration);
  if (bufferSize <= 0) return;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  source.connect(gain);
  gain.connect(masterGain);
  source.start();
}

export function playFireSound(weaponId) {
  switch (weaponId) {
    case 'pistol': playTone(800, 0.06, 'square', 0.15); break;
    case 'shotgun': playNoise(0.12, 0.3); playTone(200, 0.1, 'sawtooth', 0.2); break;
    case 'smg': playTone(900, 0.03, 'square', 0.1); break;
    case 'rifle': playTone(600, 0.08, 'sawtooth', 0.2); playNoise(0.05, 0.15); break;
    case 'rocket': playNoise(0.2, 0.4); playTone(150, 0.3, 'sawtooth', 0.3); break;
    default: playTone(800, 0.06, 'square', 0.15);
  }
}

export function playHitSound() {
  playNoise(0.05, 0.1);
}

export function playExplosionSound() {
  playNoise(0.4, 0.5);
  playTone(80, 0.5, 'sawtooth', 0.3);
}

export function playLevelUpSound() {
  playTone(440, 0.1, 'sine', 0.2);
  setTimeout(() => playTone(660, 0.1, 'sine', 0.2), 100);
  setTimeout(() => playTone(880, 0.15, 'sine', 0.3), 200);
}

export function playZombieGroan() {
  playTone(80 + Math.random() * 40, 0.3, 'sawtooth', 0.05);
}

export function playPickupSound() {
  playTone(1200, 0.05, 'sine', 0.15);
  setTimeout(() => playTone(1600, 0.05, 'sine', 0.1), 50);
}

export function playMenuClickSound() {
  playTone(500, 0.08, 'sine', 0.1);
}
