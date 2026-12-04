import type { CompanionCommand } from "./engine";

type KeyboardControls = {
  key: (key: string, down: boolean) => void;
  command: (command: CompanionCommand) => void;
  clearKeys: () => void;
};

const editableSelector = "input,textarea,select,[contenteditable]:not([contenteditable='false']),[role='textbox'],[role='slider'],[role='combobox'],[role='menu'],[role='listbox']";
const actions: Record<string, CompanionCommand> = { " ": "jump", g: "wave", b: "sit", p: "point" };
const movementKeys = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "w", "a", "s", "d"]);
const movementKey = (key: string) => key.length === 1 ? key.toLowerCase() : key;
const physicalKeys: Record<string, string> = { KeyW: "w", KeyA: "a", KeyS: "s", KeyD: "d", ArrowUp: "ArrowUp", ArrowDown: "ArrowDown", ArrowLeft: "ArrowLeft", ArrowRight: "ArrowRight", Space: " " };
const inputKey = (event: KeyboardEvent) => physicalKeys[event.code] ?? movementKey(event.key);

export function bindRobotKeyboard(controls: KeyboardControls, page: Document = document, browser: Window = window) {
  const targetElement = (event: Event) => (event.composedPath?.()[0] ?? event.target) as HTMLElement | null;
  const keydown = (event: KeyboardEvent) => {
    if (page.querySelector?.("dialog[open], [aria-modal='true']")) { controls.clearKeys(); return; }
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = targetElement(event);
    if (target?.closest?.(editableSelector)) { controls.clearKeys(); return; }
    // Space must still activate native page controls when they have keyboard focus.
    const key = inputKey(event);
    if (key === " " && target?.closest?.("button,a[href],[role='button']") && !target.closest("[data-robot-character]")) return;
    const movement = movementKeys.has(key);
    const action = actions[key.toLowerCase()];
    if (!movement && !action) return;
    event.preventDefault();
    if (movement) controls.key(key, true);
    else if (!event.repeat) controls.command(action);
  };
  const keyup = (event: KeyboardEvent) => {
    const key = inputKey(event);
    if (movementKeys.has(key)) controls.key(key, false);
  };
  const clear = () => controls.clearKeys();
  const focus = (event: FocusEvent) => { if (targetElement(event)?.closest?.(editableSelector)) clear(); };
  const visibility = () => { if (page.hidden) clear(); };
  page.addEventListener("keydown", keydown);
  page.addEventListener("keyup", keyup);
  page.addEventListener("focusin", focus);
  page.addEventListener("visibilitychange", visibility);
  browser.addEventListener("blur", clear);
  return () => {
    page.removeEventListener("keydown", keydown);
    page.removeEventListener("keyup", keyup);
    page.removeEventListener("focusin", focus);
    page.removeEventListener("visibilitychange", visibility);
    browser.removeEventListener("blur", clear);
    clear();
  };
}
