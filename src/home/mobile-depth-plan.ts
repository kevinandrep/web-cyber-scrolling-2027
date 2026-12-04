export const mobileDepthTransition = 1.25;

export function planMobileDepth(heights: number[], viewport: number) {
  const available = Math.max(1, viewport);
  let cursor = 0;
  return heights.map((height, index) => {
    const overflow = Math.max(0, height - available);
    const start = cursor;
    const reading = 1.2 + overflow / available * 2.4;
    const readAt = start + (index === 0 ? 0 : mobileDepthTransition);
    const exitAt = readAt + reading;
    cursor = exitAt;
    return { start, readAt, reading, exitAt, overflow };
  });
}
