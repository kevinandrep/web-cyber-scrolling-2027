import type gsap from "gsap";

export type DissolveQuality = "balanced" | "light";

function createGrid(columns: number, rows: number) {
  const width = 100 / columns;
  const height = 100 / rows;
  return Array.from({ length: rows }, (_, row) => Array.from({ length: columns }, (_, column) => {
    const index = row * columns + column;
    return {
      left: column * width, top: row * height, width, height,
      delay: (column / (columns - 1) + row / (rows - 1)) / 2 * 0.72
        + ((index * 137) % 997) / 997 * 0.08,
    };
  }));
}

// Geometry is shared; each transition retains only its most recently drawn mask.
const grids = { balanced: createGrid(24, 14), light: createGrid(16, 10) };
const coordinate = (value: number) => String(Math.round(value * 1000) / 1000);
const point = (x: number, y: number) => `${coordinate(x)}% ${coordinate(y)}%`;

// A deterministic diagonal wave keeps every particle reversible with the scroll.
export function campusDissolve(progress: number, quality: DissolveQuality = "balanced"): string {
  if (progress >= 1) return "inset(0%)";
  if (progress <= 0) return "inset(50%)";
  const points = ["0% 0%"];
  function rectangle(left: number, top: number, right: number, bottom: number) {
    // Retraced connectors have zero area, leaving independent particle islands.
    const start = point(left, top);
    points.push(start, point(right, top), point(right, bottom), point(left, bottom), start, "0% 0%");
  }
  for (const row of grids[quality]) {
    let runStart = -1;
    for (let column = 0; column <= row.length; column++) {
      const fragment = row[column];
      const amount = fragment ? Math.max(0, Math.min(1, (progress - fragment.delay) / 0.2)) : 0;
      if (amount === 1) {
        if (runStart === -1) runStart = column;
        continue;
      }
      // Merge completed particles into row strips to reduce clipping complexity.
      if (runStart !== -1) {
        const start = row[runStart];
        rectangle(start.left, start.top, column * start.width, start.top + start.height);
        runStart = -1;
      }
      if (amount === 0) continue;
      const size = amount * amount * (3 - 2 * amount);
      const left = fragment.left + (1 - size) * fragment.width / 2;
      const top = fragment.top + (1 - size) * fragment.height / 2;
      rectangle(left, top, left + size * fragment.width, top + size * fragment.height);
    }
  }
  if (points.length === 1) return "inset(50%)";
  return `polygon(nonzero, ${points.join(", ")})`;
}

export function createCampusDissolveRenderer(quality: () => DissolveQuality) {
  let selected: DissolveQuality | undefined;
  let previous = NaN;
  let mask = "";
  return (progress: number) => {
    if (progress === previous) return mask;
    previous = progress;
    // Change detail only at a fully hidden or fully revealed endpoint. A partial
    // reversal must retain the same particles, even if the frame budget changes.
    if (progress <= 0 || progress >= 1) selected = undefined;
    else selected ??= quality();
    mask = campusDissolve(progress, selected);
    return mask;
  };
}

export function addCampusDissolveTransition(
  timeline: gsap.core.Timeline,
  incoming: HTMLElement,
  previous: HTMLElement,
  at: number,
  duration: number,
  quality: () => DissolveQuality,
) {
  const progress = { value: 0 };
  const renderMask = createCampusDissolveRenderer(quality);
  let lastMask = "";
  timeline.set(incoming, { autoAlpha: 1 }, at);
  timeline.to(progress, {
    value: 1, duration, ease: "none",
    onUpdate: () => {
      const mask = renderMask(progress.value);
      if (mask !== lastMask) { incoming.style.clipPath = mask; lastMask = mask; }
    },
  }, at);
  // A covered photo is no longer needed by the shared stage's blur.
  // Timeline sets restore it before the mask retreats on reverse scroll.
  timeline.set(previous, { autoAlpha: 0 }, at + duration);
}
