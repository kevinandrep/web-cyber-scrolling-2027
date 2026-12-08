export class ScrollFrameBudget {
  quality: "balanced" | "light" = "balanced";
  private previous = 0;
  private samples: number[] = [];

  resetClock() { this.previous = 0; this.samples = []; }

  sample(time: number) {
    const elapsed = this.previous ? time - this.previous : 0;
    this.previous = time;
    // Ignore initial samples and interruptions such as a background tab.
    if (elapsed <= 0 || elapsed > 200 || this.quality === "light") return;
    this.samples.push(elapsed);
    if (this.samples.length < 24) return;
    const average = this.samples.reduce((sum, value) => sum + value, 0) / this.samples.length;
    const slow = this.samples.filter((value) => value > 26).length;
    if (average > 26 && slow >= 8) this.quality = "light";
    this.samples = [];
  }
}

export function monitorScrollPerformance(root: HTMLElement, view: Window = window, page: Document = document) {
  const budget = new ScrollFrameBudget();
  const original = root.getAttribute("data-motion-quality");
  let frame = 0;
  let until = 0;
  root.setAttribute("data-motion-quality", budget.quality);
  function tick(now: number) {
    frame = 0;
    if (page.hidden || now > until) { budget.resetClock(); return; }
    const previous = budget.quality;
    budget.sample(now);
    if (previous !== budget.quality) root.setAttribute("data-motion-quality", budget.quality);
    if (budget.quality === "light") return;
    frame = view.requestAnimationFrame(tick);
  }
  function scroll() {
    if (page.hidden || budget.quality === "light") return;
    until = view.performance.now() + 1800;
    if (!frame) frame = view.requestAnimationFrame(tick);
  }
  function visibility() {
    view.cancelAnimationFrame(frame);
    frame = 0;
    budget.resetClock();
  }
  view.addEventListener("scroll", scroll, { passive: true });
  page.addEventListener("visibilitychange", visibility);
  return {
    quality: () => budget.quality,
    destroy() {
      visibility();
      view.removeEventListener("scroll", scroll);
      page.removeEventListener("visibilitychange", visibility);
      if (original === null) root.removeAttribute("data-motion-quality");
      else root.setAttribute("data-motion-quality", original);
    },
  };
}
