export type Platform = { id: string; left: number; right: number; y: number };
export type RobotBody = { x: number; y: number; vx: number; vy: number; width: number; height: number; grounded: string | null };
export type Arena = { width: number; height: number; ceiling: number };
export const gravity = 1500;

export function clamp(value: number, minimum: number, maximum: number) {
  return Math.max(minimum, Math.min(maximum, value));
}

export function stepBody(body: RobotBody, platforms: Platform[], elapsed: number, arena: Arena): RobotBody {
  const dt = clamp(elapsed, 0, 1 / 30);
  const next = { ...body };
  const support = platforms.find(({ id }) => id === body.grounded);
  if (support && body.x >= support.left && body.x <= support.right) {
    next.y = support.y;
    next.vy = 0;
  } else next.grounded = null;
  const previousY = next.y;
  next.x = clamp(next.x + next.vx * dt, body.width / 2 + 6, arena.width - body.width / 2 - 6);
  if (next.x === body.width / 2 + 6 || next.x === arena.width - body.width / 2 - 6) next.vx = 0;
  if (support && next.grounded && (next.x < support.left || next.x > support.right)) next.grounded = null;
  if (!next.grounded) {
    next.y += next.vy * dt + gravity * dt * dt / 2;
    next.vy += gravity * dt;
    const minimumFeet = arena.ceiling + body.height * 0.9;
    if (next.y < minimumFeet) { next.y = minimumFeet; next.vy = Math.max(0, next.vy); }
    if (next.vy >= 0) {
      const landing = platforms.filter((platform) => previousY <= platform.y + 2 && next.y >= platform.y && next.x >= platform.left && next.x <= platform.right)
        .sort((a, b) => a.y - b.y)[0];
      if (landing) { next.y = landing.y; next.vy = 0; next.grounded = landing.id; }
    }
  }
  return next;
}

export function jumpTo(body: RobotBody, target: { x: number; y: number }) {
  const dx = target.x - body.x;
  const dy = target.y - body.y;
  const duration = Math.max(0.65, Math.abs(dx) / 340, Math.sqrt(2 * Math.abs(dy) / gravity) + 0.25);
  return { vx: dx / duration, vy: (dy - gravity * duration * duration / 2) / duration, duration };
}
