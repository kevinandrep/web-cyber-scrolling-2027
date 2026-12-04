import { robotMessages, speechSection, type SpeechContext } from "./messages";
import { bubblePosition, dominantSpeechContext, SpeechSchedule } from "./speech";

const contextSelector = "[data-robot-context], section[id]";
function contextAt(x: number, y: number): { context: SpeechContext; opacity: number } | null {
  for (const element of document.elementsFromPoint(x, y)) {
    if (!element.closest("main") || element.closest("[data-cyber-companion]")) continue;
    const owner = element.closest<HTMLElement>(contextSelector);
    if (!owner || owner.closest("[inert], [aria-hidden='true']")) continue;
    const name = owner.dataset.robotContext ?? owner.id;
    if (!Object.hasOwn(robotMessages, name) || name === "general" || name === "vuelo") continue;
    let opacity = 1;
    let ancestor: Element | null = owner;
    while (ancestor && ancestor.tagName !== "MAIN") {
      const style = getComputedStyle(ancestor);
      if (style.visibility === "hidden" || style.display === "none") { opacity = 0; break; }
      opacity *= Number(style.opacity);
      ancestor = ancestor.parentElement;
    }
    if (opacity >= 0.25) return { context: name as SpeechContext, opacity };
  }
  return null;
}

export function readSpeechContext(x: number, y: number, ceiling: number, current: SpeechContext | null): SpeechContext | null {
  const scores = new Map<SpeechContext, number>();
  const details = new Map<SpeechContext, number>();
  const remaining = innerHeight - ceiling;
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 6; column++) {
      const sample = contextAt((column + 0.5) / 6 * innerWidth, ceiling + (row + 0.5) / 4 * remaining);
      if (!sample) continue;
      const section = speechSection(sample.context) as SpeechContext;
      scores.set(section, (scores.get(section) ?? 0) + sample.opacity);
      details.set(sample.context, (details.get(sample.context) ?? 0) + sample.opacity);
    }
  }
  const dominant = dominantSpeechContext(scores, current ? speechSection(current) as SpeechContext : null);
  if (!dominant) return null;
  const sectionDetails = new Map([...details].filter(([context]) => speechSection(context) === dominant));
  const detail = dominantSpeechContext(sectionDetails, current);
  // During transitions the largest painted section wins; the robot can refine a general section to a nearby subsection.
  if (detail && detail !== dominant && (details.get(detail) ?? 0) >= (scores.get(dominant) ?? 0) * 0.4) return detail;
  const nearby = contextAt(Math.max(1, Math.min(innerWidth - 1, x)), Math.max(ceiling, Math.min(innerHeight - 1, y)));
  return nearby && speechSection(nearby.context) === dominant ? nearby.context : dominant;
}

export class RobotSpeech {
  private schedule: SpeechSchedule;
  private context: SpeechContext | null = null;
  private nextScan = 0;
  private text: string | null = null;
  private width = 0;
  private height = 0;
  private viewportWidth = 0;
  private bubble: HTMLDivElement;

  constructor(bubble: HTMLDivElement, random: () => number) {
    this.bubble = bubble;
    this.schedule = new SpeechSchedule(robotMessages, random);
  }
  interrupt(now: number) {
    this.schedule.interrupt(now);
    this.bubble.hidden = true;
    this.text = null;
  }
  update(now: number, x: number, top: number, actorHeight: number, ceiling: number, flying: boolean, manual: boolean) {
    if (now >= this.nextScan) {
      this.context = readSpeechContext(x, top + actorHeight / 2, ceiling, this.context);
      this.nextScan = now + 0.25;
    }
    const editing = document.activeElement?.closest("input,textarea,select,[contenteditable='true'],audio");
    const blocked = manual || document.hidden || Boolean(editing) || Boolean(document.querySelector("dialog[open], [aria-modal='true'], [data-controls-open='true']"));
    const text = this.schedule.update(now, this.context, flying, blocked);
    if (this.bubble.hidden !== !text) this.bubble.hidden = !text;
    if (!text) { this.text = null; return; }
    if (text !== this.text) {
      this.text = text;
      this.bubble.textContent = text;
      this.viewportWidth = 0;
    }
    if (this.viewportWidth !== innerWidth) {
      this.viewportWidth = innerWidth;
      this.width = this.bubble.offsetWidth;
      this.height = this.bubble.offsetHeight;
    }
    const position = bubblePosition(x, top, actorHeight, this.width, this.height, innerWidth, innerHeight, ceiling);
    this.bubble.style.transform = `translate3d(${position.left}px,${position.top}px,0)`;
    this.bubble.style.setProperty("--bubble-tail", position.tail + "px");
    this.bubble.dataset.below = String(position.below);
  }
  destroy() { this.bubble.hidden = true; }
}
