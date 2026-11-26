// Juice: confetti, flying coins, count-up numbers, toasts and tiny synth sounds.

const SOUND_KEY = 'attbets.sound';
const CONFETTI_COLORS = ['#009FDB', '#4FD1FF', '#FFC93C', '#2EE59D', '#FF4D7E', '#ffffff'];
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let soundOn = (() => {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off';
  } catch {
    return true;
  }
})();

export const isSoundOn = () => soundOn;
export function toggleSound() {
  soundOn = !soundOn;
  try {
    localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off');
  } catch {
    // ignore blocked storage
  }
  return soundOn;
}

let audioCtx;
function tone(freq, start, duration, type = 'square', gain = 0.05) {
  audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
  const osc = audioCtx.createOscillator();
  const vol = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  vol.gain.setValueAtTime(gain, audioCtx.currentTime + start);
  vol.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + start + duration);
  osc.connect(vol).connect(audioCtx.destination);
  osc.start(audioCtx.currentTime + start);
  osc.stop(audioCtx.currentTime + start + duration);
}

const SOUNDS = {
  coin: () => { tone(988, 0, 0.08); tone(1319, 0.08, 0.25); },
  tap: () => tone(660, 0, 0.05, 'triangle', 0.04),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.22, 'square', 0.05)),
  error: () => { tone(220, 0, 0.12, 'sawtooth', 0.04); tone(180, 0.12, 0.2, 'sawtooth', 0.04); },
};

export function play(name) {
  if (!soundOn) return;
  try {
    SOUNDS[name]?.();
  } catch {
    // Audio unsupported — silent is fine.
  }
}

export const buzz = (pattern = 15) => navigator.vibrate?.(pattern);

// ---------- confetti ----------
export function confetti(count = 140) {
  if (reducedMotion()) return;
  const canvas = document.getElementById('confetti');
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  ctx.scale(dpr, dpr);
  const parts = Array.from({ length: count }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 120,
    y: innerHeight * 0.35,
    vx: (Math.random() - 0.5) * 14,
    vy: -Math.random() * 14 - 4,
    size: 6 + Math.random() * 8,
    rot: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
    coin: Math.random() < 0.18,
  }));
  const start = performance.now();
  const frame = (now) => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts.forEach((p) => {
      p.vy += 0.35;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.coin ? '#FFC93C' : p.color;
      if (p.coin) {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.7, p.size * 0.7 * Math.abs(Math.cos(p.rot)), 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      }
      ctx.restore();
    });
    if (now - start < 3200) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
  };
  requestAnimationFrame(frame);
}

// ---------- flying coins (from a button to the wallet) ----------
export function flyCoins(fromEl, toEl, n = 6) {
  if (!fromEl || !toEl || reducedMotion()) return;
  const a = fromEl.getBoundingClientRect();
  const b = toEl.getBoundingClientRect();
  for (let i = 0; i < n; i += 1) {
    const coin = document.createElement('div');
    coin.className = 'fly-coin';
    coin.innerHTML = '<svg><use href="#coin"/></svg>';
    coin.style.left = `${a.left + a.width / 2 - 14}px`;
    coin.style.top = `${a.top + a.height / 2 - 14}px`;
    document.body.appendChild(coin);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    coin.animate([
      { transform: 'translate(0,0) scale(.6)', opacity: 0 },
      { transform: `translate(${dx * 0.3 + (Math.random() - 0.5) * 80}px, ${dy * 0.3 - 60}px) scale(1.1)`, opacity: 1, offset: 0.35 },
      { transform: `translate(${dx}px, ${dy}px) scale(.5)`, opacity: 0.9 },
    ], { duration: 750 + i * 70, easing: 'cubic-bezier(.5,0,.75,1)', delay: i * 40 })
      .finished.then(() => coin.remove(), () => coin.remove());
  }
}

// ---------- count-up number ----------
export function countTo(el, to) {
  const from = Number(el.dataset.value ?? to);
  el.dataset.value = String(to);
  if (from === to || reducedMotion()) {
    el.textContent = String(to);
    return;
  }
  const start = performance.now();
  const dur = 650;
  const step = (now) => {
    const k = Math.min(1, (now - start) / dur);
    const eased = 1 - (1 - k) ** 3;
    el.textContent = String(Math.round(from + (to - from) * eased));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  el.closest('.wallet')?.animate(
    [{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }],
    { duration: 420, easing: 'ease-out' },
  );
}

// ---------- toast ----------
export function toast(message, kind = 'ok') {
  const host = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = `toast toast-${kind}`;
  el.textContent = message;
  host.appendChild(el);
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 300);
  }, 2600);
}
