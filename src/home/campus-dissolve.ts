// A deterministic diagonal wave keeps every particle reversible with the scroll.
const columns = 40;
const rows = 24;
const fragments = Array.from({ length: columns * rows }, (_, index) => {
  const x = index % columns;
  const y = Math.floor(index / columns);
  return {
    x,
    y,
    delay: (x / (columns - 1) + y / (rows - 1)) / 2 * 0.72
      + ((index * 137) % 997) / 997 * 0.08,
  };
});

export function campusDissolve(progress: number): string {
  if (progress >= 1) return "inset(0%)";
  if (progress <= 0) return "inset(50%)";
  const points = ["0% 0%"];
  const point = (x: number, y: number) => `${x.toFixed(5)}% ${y.toFixed(5)}%`;
  function rectangle(left: number, top: number, right: number, bottom: number) {
    // Retraced connectors have zero area, leaving independent particle islands.
    points.push(point(left, top), point(right, top), point(right, bottom),
      point(left, bottom), point(left, top), "0% 0%");
  }
  for (let row = 0; row < rows; row++) {
    let runStart = -1;
    for (let column = 0; column <= columns; column++) {
      const fragment = fragments[row * columns + column];
      const amount = column === columns ? 0
        : Math.max(0, Math.min(1, (progress - fragment.delay) / 0.2));
      if (amount === 1) {
        if (runStart === -1) runStart = column;
        continue;
      }
      // Merge completed particles into row strips to reduce clipping complexity.
      if (runStart !== -1) {
        rectangle(runStart / columns * 100, row / rows * 100,
          column / columns * 100, (row + 1) / rows * 100);
        runStart = -1;
      }
      if (amount === 0) continue;
      const size = amount * amount * (3 - 2 * amount);
      const left = (column + (1 - size) / 2) / columns * 100;
      const top = (row + (1 - size) / 2) / rows * 100;
      rectangle(left, top, left + size / columns * 100, top + size / rows * 100);
    }
  }
  if (points.length === 1) return "inset(50%)";
  return `polygon(nonzero, ${points.join(", ")})`;
}
