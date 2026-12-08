import type { SpeechContext, robotMessages } from "./messages";

type Catalog = typeof robotMessages;
export class SpeechSchedule {
  private context: SpeechContext | null = null;
  private nextAt = 0;
  private lastShown = -Infinity;
  private until = 0;
  private message: string | null = null;
  private flightMessage = false;
  private previous = new Map<keyof Catalog, string>();

  constructor(privateCatalog: Catalog, random: () => number = Math.random) {
    this.catalog = privateCatalog;
    this.random = random;
    this.nextAt = this.delay(5, 10);
  }
  private catalog: Catalog;
  private random: () => number;
  private delay(min: number, max: number) {
    return min + this.random() * (max - min);
  }

  interrupt(now: number) {
    this.message = null;
    this.nextAt = now + this.delay(6, 11);
  }

  update(
    now: number,
    context: SpeechContext | null,
    flying = false,
    blocked = false,
  ) {
    if (context !== this.context) {
      const first = this.context === null;
      this.context = context;
      this.message = null;
      this.nextAt = Math.max(
        now + (first ? this.delay(5, 10) : this.delay(5, 9)),
        this.lastShown + 22,
      );
    }
    if (blocked || !context) {
      this.interrupt(now);
      return null;
    }
    if (this.message && (now >= this.until || (this.flightMessage && !flying)))
      this.message = null;
    if (!this.message && now >= this.nextAt) {
      const chance = this.random();
      const pool: keyof Catalog =
        flying && chance < 0.3 ? "vuelo" : chance > 0.9 ? "general" : context;
      const options = this.catalog[pool].filter(
        (message) => message !== this.previous.get(pool),
      );
      this.message =
        options[
          Math.min(
            options.length - 1,
            Math.floor(this.random() * options.length),
          )
        ];
      this.previous.set(pool, this.message);
      this.flightMessage = pool === "vuelo";
      this.lastShown = now;
      this.until = now + 7;
      this.nextAt = now + this.delay(28, 48);
    }
    return this.message;
  }
}

export function dominantSpeechContext(
  scores: Map<SpeechContext, number>,
  current: SpeechContext | null,
) {
  const ranked = [...scores].sort((a, b) => b[1] - a[1]);
  if (!ranked.length || ranked[0][1] <= 0) return null;
  const [next, score] = ranked[0];
  // Keep a small overlap from flickering between two messages during a scrubbed transition.
  if (current && (scores.get(current) ?? 0) * 1.08 >= score) return current;
  return next;
}

export function bubblePosition(
  x: number,
  top: number,
  actorHeight: number,
  width: number,
  height: number,
  viewportWidth: number,
  viewportHeight: number,
  ceiling: number,
) {
  const left = Math.max(
    12,
    Math.min(viewportWidth - width - 12, x - width / 2),
  );
  const below = top - height - 14 < ceiling;
  const y = below ? top + actorHeight + 10 : top - height - 14;
  return {
    left,
    top: Math.max(ceiling, Math.min(viewportHeight - height - 12, y)),
    tail: Math.max(20, Math.min(width - 20, x - left)),
    below,
  };
}
