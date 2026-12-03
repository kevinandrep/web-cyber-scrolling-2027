export function workshopDistance(index: number, offset: number, count: number) {
  return ((index - offset + count / 2) % count + count) % count - count / 2;
}
export function workshopIndex(offset: number, count: number) {
  return ((Math.round(offset) % count) + count) % count;
}
