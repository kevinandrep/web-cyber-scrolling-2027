function n(value: number) { return Number(value.toFixed(6)); }

/** A continuous Bézier fold: one live page, one curved edge, no tiled HTML snapshots. */
export function pageCurlFrame(progress: number) {
  const p = Math.max(0, Math.min(1, progress));
  const travel = p * p * (3 - 2 * p);
  const wave = Math.sin(Math.PI * travel);
  const center = 1.14 - travel * 1.28;
  const top = n(center - wave * 0.13);
  const bottom = n(center + wave * 0.13);
  const controlTop = n(top - wave * 0.1);
  const controlBottom = n(bottom - wave * 0.1);
  const foldWidth = n(wave * 0.125);
  const shadeWidth = n(wave * 0.04);
  const edge = ["M", top, 0, "C", controlTop, 0.28, controlBottom, 0.72, bottom, 1].join(" ");
  function band(width: number, offset = 0) {
    return ["M", n(top + offset), 0, "C", n(controlTop + offset), 0.28, n(controlBottom + offset), 0.72, n(bottom + offset), 1,
      "L", n(bottom + offset + width), 1, "C", n(controlBottom + offset + width), 0.72, n(controlTop + offset + width), 0.28, n(top + offset + width), 0, "Z"].join(" ");
  }
  return {
    clip: ["M 0 0 L", top, 0, "C", controlTop, 0.28, controlBottom, 0.72, bottom, "1 L 0 1 Z"].join(" "),
    edge,
    back: band(foldWidth),
    frontShade: band(-shadeWidth),
    shadow: band(foldWidth + shadeWidth * 1.6),
    opacity: Math.max(0, wave),
    edgeTop: top,
    edgeBottom: bottom,
    center,
  };
}
