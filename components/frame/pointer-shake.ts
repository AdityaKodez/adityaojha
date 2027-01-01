// Track the turning points, not individual events. Slow sweeps and small
// corrections should never count as a shake, regardless of the mouse's rate.
const STROKE_PX = 40;
const WINDOW_MS = 600;
const COOLDOWN_MS = 1800;

function trackAxis() {
  let extreme: number | undefined;
  let direction = 0;
  const strokes: number[] = [];

  return (position: number, now: number) => {
    if (extreme === undefined) extreme = position;
    const delta = position - extreme;
    if (delta * direction > 0) {
      extreme = position;
    } else if (Math.abs(delta) >= STROKE_PX) {
      direction = Math.sign(delta);
      extreme = position;
      strokes.push(now);
      if (strokes.length === 4) {
        return now - strokes.shift()! <= WINDOW_MS;
      }
    }
    return false;
  };
}

export function createShakeDetector() {
  const horizontal = trackAxis();
  const vertical = trackAxis();
  let readyAt = 0;

  return (x: number, y: number, now: number) => {
    if (now < readyAt) return false;
    if (!horizontal(x, now) && !vertical(y, now)) return false;
    readyAt = now + COOLDOWN_MS;
    return true;
  };
}
