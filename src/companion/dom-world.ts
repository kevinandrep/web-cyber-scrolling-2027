import { clamp, type Arena, type Platform } from "./physics";

export type DomPlatform = Platform & { element?: HTMLElement; label: string; kind?: "container" | "text" };
export const surfaceSelector = "section,article,figure,aside,form,div,ul,ol,li,picture,img,video,canvas,svg,h1,h2,h3,button,a[href],[data-robot-platform]";
const ids = new WeakMap<Element, string>();
let nextId = 0;

export function elementId(element: Element) {
  if (!ids.has(element)) ids.set(element, "html-" + nextId++);
  return ids.get(element)!;
}

export function visibleElement(element: HTMLElement) {
  if (element.closest("[inert], [aria-hidden='true'], [data-cyber-companion]")) return false;
  const style = getComputedStyle(element);
  if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) < 0.15) return false;
  // An ancestor can be crossfading while its children still have opacity 1.
  const scene = element.closest<HTMLElement>("section");
  if (scene && Number(getComputedStyle(scene).opacity) < 0.35) return false;
  const rect = element.getBoundingClientRect();
  if (rect.width <= 12 || rect.height <= 4 || rect.bottom <= 0 || rect.top >= innerHeight) return false;
  const painted = document.elementFromPoint(clamp(rect.left + rect.width / 2, 2, innerWidth - 2), clamp(rect.top + Math.min(12, rect.height / 2), 2, innerHeight - 2));
  return Boolean(painted && (element === painted || element.contains(painted) || painted.closest("[data-cyber-companion]")));
}

export function readWorld(actorHeight: number): { arena: Arena; platforms: DomPlatform[]; controls: { left: number; right: number; top: number; bottom: number }[] } {
  const header = document.querySelector<HTMLElement>("header");
  const ceiling = Math.max(25, Math.min(innerHeight * 0.25, header?.getBoundingClientRect().bottom ?? 80)) + 12;
  const arena = { width: innerWidth, height: innerHeight, ceiling };
  const platforms: DomPlatform[] = [{ id: "floor", left: 10, right: innerWidth - 10, y: innerHeight - 24, label: "la página" }];
  const controls = Array.from(document.querySelectorAll<HTMLElement>("a[href],button,input,select,textarea,audio")).filter(visibleElement).map((element) => {
    const rect = element.getBoundingClientRect();
    return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
  });
  const candidates = document.querySelectorAll<HTMLElement>(surfaceSelector.split(",").map((selector) => "main " + selector).join(","));
  for (const element of candidates) {
    if (!visibleElement(element)) continue;
    const rect = element.getBoundingClientRect();
    if (rect.top < ceiling + actorHeight || rect.top > innerHeight - 48 || rect.width < 35) continue;
    // Ignore split-letter wrappers and layout-only divs; media, cards and styled containers are real surfaces.
    const text = element.matches("h1,h2,h3,button,a[href]");
    if (element.matches("div") && !element.hasAttribute("data-robot-platform")) {
      const style = getComputedStyle(element);
      const styled = style.backgroundColor !== "rgba(0, 0, 0, 0)" && style.backgroundColor !== "transparent"
        || style.backgroundImage !== "none" || parseFloat(style.borderTopWidth) > 0;
      if (rect.height < 40 || (!styled && !element.matches(":has(> img, > video, > canvas, > svg)") && !["grid", "flex"].includes(style.display))) continue;
    }
    const left = clamp(rect.left + 8, 10, innerWidth - 30);
    const right = clamp(rect.right - 8, left + 10, innerWidth - 10);
    const duplicate = platforms.findIndex((platform) => Math.abs(platform.y - rect.top) < 8 && Math.abs(platform.left - left) < 10 && Math.abs(platform.right - right) < 16);
    if (duplicate >= 0 && (text || platforms[duplicate].kind === "container")) continue;
    const platform: DomPlatform = { id: elementId(element), left, right, y: rect.top, element, kind: text ? "text" : "container", label: (element.getAttribute("aria-label") || element.getAttribute("alt") || element.textContent || element.tagName).trim().slice(0, 70) };
    if (duplicate >= 0) platforms[duplicate] = platform;
    else platforms.push(platform);
  }
  return { arena, platforms, controls };
}
