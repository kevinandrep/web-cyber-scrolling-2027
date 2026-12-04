export const spriteLayout = { width: 1536, height: 1024, columns: 4, rows: 2, cellWidth: 384, cellHeight: 512, baseline: 486 } as const;

export const robotAnimations = {
  idle: { fps: 5, loop: true },
  jetpack: { fps: 12, loop: true },
  "walk-right": { fps: 12, loop: true },
  "walk-left": { fps: 12, loop: true },
  jump: { fps: 10, loop: false },
  wave: { fps: 10, loop: false },
  point: { fps: 9, loop: false },
  sit: { fps: 9, loop: false },
} as const;

export type RobotAnimation = keyof typeof robotAnimations;

export function spriteFrame(animation: RobotAnimation, seconds: number) {
  const config = robotAnimations[animation];
  const frame = Math.floor(Math.max(0, seconds) * config.fps);
  return config.loop ? frame % 8 : Math.min(7, frame);
}

export function spriteRectangle(frame: number) {
  const index = Math.max(0, Math.min(7, Math.floor(frame)));
  return { x: index % 4 * spriteLayout.cellWidth, y: Math.floor(index / 4) * spriteLayout.cellHeight, width: spriteLayout.cellWidth, height: spriteLayout.cellHeight };
}
