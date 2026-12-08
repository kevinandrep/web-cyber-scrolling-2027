// Landscape phones can exceed 800 CSS pixels. Require a short touch-first
// viewport as well as a width cap; orientation alone also matches desktops.
export const landscapePhoneQuery = "(max-width: 1100px) and (max-height: 600px) and (orientation: landscape) and (hover: none) and (pointer: coarse)";
export const mobileQuery = `(max-width: 799px), ${landscapePhoneQuery}`;
export const mobileMotionQuery = `(max-width: 799px) and (prefers-reduced-motion: no-preference), ${landscapePhoneQuery} and (prefers-reduced-motion: no-preference)`;

// Browser chrome and display scaling reduce the usable height of 768px laptops.
// Share these bounds so all nested timelines join the same desktop sequence.
export const desktopSceneQuery = "(min-width: 800px) and (min-height: 500px)";
export const desktopMotionQuery = `${desktopSceneQuery} and (prefers-reduced-motion: no-preference)`;
export const cinematicQuery = "(min-width: 1000px) and (min-height: 500px)";
