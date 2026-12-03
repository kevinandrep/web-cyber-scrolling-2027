// Place each face on a regular prism, shifted back by its radius.
// The front face is always at z=0 and every other face stays behind it.
export function servicePrismPose(index: number, active: number, width: number, count: number) {
  const radius = Math.max(0, width) / (2 * Math.tan(Math.PI / count));
  const rawAngle = (index - active) * 360 / count;
  const rotationY = ((rawAngle + 180) % 360 + 360) % 360 - 180;
  const radians = rotationY * Math.PI / 180;
  return {
    x: radius * Math.sin(radians),
    z: Math.min(0, radius * (Math.cos(radians) - 1)),
    rotationY,
    scale: 1,
    opacity: Math.abs(rotationY) < 90 ? 1 : 0,
  };
}
