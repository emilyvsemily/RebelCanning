// Phone-shake detection via the DeviceMotion API (mobile only).
// iOS Safari needs DeviceMotionEvent.requestPermission() from a tap; Android Chrome just works.
// Both need HTTPS (or localhost).

const THRESHOLD = 13; // m/s² of linear acceleration that counts as a shake
const FULL = 38; // m/s² that counts as a maximum-power shake
const COOLDOWN = 80; // ms between shake pulses while shaking continuously

export const supported = typeof window.DeviceMotionEvent !== 'undefined' && matchMedia('(pointer: coarse)').matches;
export const needsPermission = supported && typeof DeviceMotionEvent.requestPermission === 'function';

let listening = false;
let onShake = null;
let last = 0;
let gravity = null; // low-pass estimate, for devices that only report accelerationIncludingGravity

// Device axes -> screen axes (x right), accounting for rotation.
function toScreenX(ax, ay) {
  const angle = (screen.orientation?.angle ?? window.orientation ?? 0) * (Math.PI / 180);
  return ax * Math.cos(angle) + ay * Math.sin(angle);
}

function handle(e) {
  let a = e.acceleration;
  if (!a || a.x == null) {
    const g = e.accelerationIncludingGravity;
    if (!g || g.x == null) return;
    gravity = gravity ? { x: gravity.x * 0.8 + g.x * 0.2, y: gravity.y * 0.8 + g.y * 0.2, z: gravity.z * 0.8 + g.z * 0.2 } : { ...g };
    a = { x: g.x - gravity.x, y: g.y - gravity.y, z: g.z - gravity.z };
  }
  const mag = Math.hypot(a.x || 0, a.y || 0, a.z || 0);
  if (mag < THRESHOLD) return;
  const now = performance.now();
  if (now - last < COOLDOWN) return;
  last = now;
  const sx = toScreenX(a.x || 0, a.y || 0);
  const power = Math.min(1, 0.25 + (0.75 * (mag - THRESHOLD)) / (FULL - THRESHOLD));
  onShake?.({ dx: Math.max(-1, Math.min(1, sx / FULL)), power });
}

function listen() {
  if (listening) return;
  listening = true;
  window.addEventListener('devicemotion', handle);
}

// Returns 'on', 'denied', or 'unsupported'. Call from a tap on iOS.
export async function enable(cb) {
  onShake = cb;
  if (!supported) return 'unsupported';
  if (needsPermission) {
    try {
      if ((await DeviceMotionEvent.requestPermission()) !== 'granted') return 'denied';
    } catch {
      return 'denied';
    }
  }
  listen();
  return 'on';
}
