// Landscape phones can exceed 800 CSS pixels. Require a short touch-first
// viewport as well as a width cap; orientation alone also matches desktops.
export const landscapePhoneQuery = "(max-width: 1100px) and (max-height: 600px) and (orientation: landscape) and (hover: none) and (pointer: coarse)";
export const mobileQuery = `(max-width: 799px), ${landscapePhoneQuery}`;
export const mobileMotionQuery = `(max-width: 799px) and (prefers-reduced-motion: no-preference), ${landscapePhoneQuery} and (prefers-reduced-motion: no-preference)`;
