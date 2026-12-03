export function complexTravelDirection(previous: number, current: number) {
  if (Math.abs(current - previous) < 0.0000001) return null;
  return current > previous ? "pool" : "courts";
}

// Fixed positions keep the effect continuous and repeatable when reversing scroll.
export const complexParticles = Array.from({ length: 42 }, (_, index) => ({
  left: 5 + (index * 37 % 90),
  top: 14 + (index * 23 % 72),
  size: 14 + (index * 11 % 28),
  delay: (index * 17 % 37) / 100,
  sway: (index * 31 % 120) - 60,
}));
