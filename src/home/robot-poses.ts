export const robotPoses = {
  saludando: { src: "/robot/robot-saludando.png", width: 1022, height: 1539 },
  senalando: { src: "/robot/robot-senalando.png", width: 1022, height: 1539 },
  sentado: { src: "/robot/robot-sentado.png", width: 1024, height: 1536 },
  presentando: { src: "/robot/robot-presentando.png", width: 1024, height: 1536 },
} as const;

export type RobotPose = keyof typeof robotPoses;
