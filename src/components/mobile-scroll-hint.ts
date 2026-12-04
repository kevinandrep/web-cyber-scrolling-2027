import { mobileQuery } from "../lib/responsive-policy";

export type ScrollHintState = { visible: boolean; direction: "up" | "down" | "both" };

export const scrollHintTiming = { idle: 9000, visible: 4500, cooldown: 30000 };

export function bindMobileScrollHint(
  update: (state: ScrollHintState) => void,
  page: Document = document,
  view: Window = window,
) {
  const media = view.matchMedia(mobileQuery);
  let timer: number | undefined;
  let holding = false;
  let visible = false;
  let direction: ScrollHintState["direction"] = "down";
  const hide = () => {
    if (!visible) return;
    visible = false;
    update({ visible: false, direction });
  };
  const cancel = () => { if (timer !== undefined) view.clearTimeout(timer); timer = undefined; };
  const blocked = () => page.hidden || holding || Boolean(
    page.querySelector("dialog[open], nav[data-open='true']") ||
    page.activeElement?.closest("input, textarea, select, [contenteditable='true']"),
  );
  function schedule(delay = scrollHintTiming.idle) {
    cancel();
    if (!media.matches || page.hidden) return;
    timer = view.setTimeout(() => {
      if (blocked()) { schedule(); return; }
      const remaining = Math.max(0, page.documentElement.scrollHeight - view.innerHeight - view.scrollY);
      if (page.documentElement.scrollHeight <= view.innerHeight + 24) return;
      direction = remaining <= 48 ? "up" : view.scrollY <= 48 ? "down" : "both";
      visible = true;
      update({ visible: true, direction });
      timer = view.setTimeout(() => { hide(); schedule(scrollHintTiming.cooldown); }, scrollHintTiming.visible);
    }, delay);
  }
  function activity() { hide(); schedule(); }
  function down() { holding = true; activity(); }
  function up() { holding = false; activity(); }
  function visibility() { holding = false; activity(); }
  const events: [string, EventListener][] = [
    ["scroll", activity], ["wheel", activity], ["keydown", activity],
    ["pointerdown", down], ["pointerup", up], ["pointercancel", up],
    ["blur", down], ["focus", up], ["resize", activity],
  ];
  events.forEach(([name, listener]) => view.addEventListener(name, listener, { passive: true }));
  page.addEventListener("focusin", activity);
  page.addEventListener("focusout", activity);
  page.addEventListener("visibilitychange", visibility);
  media.addEventListener("change", activity);
  schedule();
  return () => {
    cancel();
    events.forEach(([name, listener]) => view.removeEventListener(name, listener));
    page.removeEventListener("focusin", activity);
    page.removeEventListener("focusout", activity);
    page.removeEventListener("visibilitychange", visibility);
    media.removeEventListener("change", activity);
  };
}
