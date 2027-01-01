// A pet is one loop of the pointer over the face. A circle keeps turning the
// same way, so its heading adds up to a full turn. Rubbing back and forth and
// the sharp reversals of a shake start the count again.
const STEP_PX = 6;
const SHARP_TURN = Math.PI * 0.7;
const WINDOW_MS = 2400;
const COOLDOWN_MS = 2000;
const LOOP = Math.PI * 2;

export function createPetDetector() {
  let last: { x: number; y: number } | undefined;
  let heading: number | undefined;
  let turns: { at: number; angle: number }[] = [];
  let readyAt = 0;

  function reset() {
    last = undefined;
    heading = undefined;
    turns = [];
  }

  function move(x: number, y: number, now: number) {
    if (now < readyAt) return false;
    if (!last) {
      last = { x, y };
      return false;
    }
    const dx = x - last.x;
    const dy = y - last.y;
    if (Math.hypot(dx, dy) < STEP_PX) return false;
    last = { x, y };

    const previous = heading;
    heading = Math.atan2(dy, dx);
    if (previous === undefined) return false;
    let angle = heading - previous;
    if (angle > Math.PI) angle -= LOOP;
    else if (angle < -Math.PI) angle += LOOP;
    if (Math.abs(angle) > SHARP_TURN) {
      turns = [];
      return false;
    }

    turns.push({ at: now, angle });
    while (now - turns[0].at > WINDOW_MS) turns.shift();
    const total = turns.reduce((sum, turn) => sum + turn.angle, 0);
    if (Math.abs(total) < LOOP) return false;
    reset();
    readyAt = now + COOLDOWN_MS;
    return true;
  }

  return { move, reset };
}
