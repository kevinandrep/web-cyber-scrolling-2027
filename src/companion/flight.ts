import type { Platform } from "./physics";

export function idleDuration(random = Math.random) {
  return 10 + random() * 10;
}

export function randomDestination<T extends Platform & { kind?: "container" | "text" }>(platforms: T[], current: string | null, random = Math.random) {
  const others = platforms.filter(({ id }) => id !== current && id !== "floor");
  const pool = others.length ? others : platforms;
  const weighted = pool.flatMap((platform) => Array.from({ length: platform.kind === "container" ? 3 : 1 }, () => platform));
  return weighted[Math.min(weighted.length - 1, Math.floor(random() * weighted.length))];
}

export function flightPosition(start: { x: number; y: number }, target: { x: number; y: number }, progress: number, minimumFeet: number) {
  const t = Math.max(0, Math.min(1, progress));
  const ease = t * t * t * (t * (t * 6 - 15) + 10);
  const lift = Math.min(110, Math.hypot(target.x - start.x, target.y - start.y) * 0.22 + 35);
  return {
    x: start.x + (target.x - start.x) * ease,
    y: Math.max(minimumFeet, start.y + (target.y - start.y) * ease - Math.sin(Math.PI * ease) * lift),
  };
}
