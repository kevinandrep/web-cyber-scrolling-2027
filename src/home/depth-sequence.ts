export const depthTransitionDuration = 1.5;

export function planDepthSequence(durations: number[]) {
  let cursor = 0;
  return durations.map((duration, index) => {
    const start = cursor;
    const transition = start + duration + 0.35;
    cursor = transition + 0.9;
    return {
      start,
      transition,
      visibleStart: index === 0 ? 0 : start - 0.15,
      visibleEnd: index === durations.length - 1 ? transition + 0.5 : transition + 0.75,
    };
  });
}

export function activeDepthScene(time: number, plan: ReturnType<typeof planDepthSequence>) {
  return Math.max(0, plan.findLastIndex(({ visibleStart }) => time >= visibleStart));
}
