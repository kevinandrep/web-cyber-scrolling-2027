export const firstVisitKey = "cyber:first-load:v1";
export const legacyFirstVisitKey = "cyber:first-mobile-load:v1";
export const scenesReadyEvent = "cyber:scenes-ready";
export const assetsReadyEvent = "cyber:assets-ready";
export const bootTimeoutEvent = "cyber:boot-timeout";

// Runs in <head>, before the browser can paint the unenhanced scenes.
// The independent timeout also reveals the site if hydration fails entirely.
export const firstVisitBootstrap = `(()=>{
  try{
    if(localStorage.getItem('${firstVisitKey}')==='ready')return;
    if(localStorage.getItem('${legacyFirstVisitKey}')==='ready'){localStorage.setItem('${firstVisitKey}','ready');return}
  }catch{}
  document.documentElement.dataset.cyberBoot='loading';
  setTimeout(()=>{if(document.documentElement.dataset.cyberBoot==='loading'){delete document.documentElement.dataset.cyberBoot;window.dispatchEvent(new Event('${bootTimeoutEvent}'))}},15000);
})()`;

export function bindFirstVisitLoading(page: Document = document, view: Window = window) {
  const html = page.documentElement;
  if (html.dataset.cyberBoot !== "loading") return () => {};
  const content = page.querySelector<HTMLElement>("[data-site-content]");
  const originalInert = content?.inert ?? false;
  if (content) content.inert = true;
  let stopped = false;
  let finishing = false;
  let assetsReady = false;
  let scenesReady = html.dataset.cyberScenes === "ready";
  let frame = 0;
  let fade = 0;
  const deadline = view.setTimeout(() => reveal(false), 12000);

  function reveal(remember: boolean) {
    if (stopped || finishing) return;
    finishing = true;
    view.clearTimeout(deadline);
    if (content) content.inert = originalInert;
    // A timeout is a recovery path, not a successful first load to cache.
    if (remember && html.dataset.cyberBoot === "loading") {
      try { view.localStorage.setItem(firstVisitKey, "ready"); } catch { /* Storage is optional. */ }
    }
    if (html.dataset.cyberBoot !== "loading") return;
    html.dataset.cyberBoot = "leaving";
    const duration = view.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 450;
    fade = view.setTimeout(() => { delete html.dataset.cyberBoot; }, duration);
  }
  function check() {
    if (stopped || finishing || !scenesReady || !assetsReady || frame) return;
    view.dispatchEvent(new Event(assetsReadyEvent));
    // Let the refreshed ScrollTrigger positions and hero image paint first.
    frame = view.requestAnimationFrame(() => {
      frame = view.requestAnimationFrame(() => { frame = 0; reveal(true); });
    });
  }
  function ready() { scenesReady = true; check(); }
  function recover() { reveal(false); }
  view.addEventListener(scenesReadyEvent, ready);
  view.addEventListener(bootTimeoutEvent, recover);
  const images = [page.querySelector<HTMLImageElement>("[data-hero] img"), page.querySelector<HTMLImageElement>("[data-boot-logo]")];
  const imagesReady = images.map((image) => image?.decode ? image.decode() : Promise.resolve());
  void Promise.allSettled([page.fonts?.ready ?? Promise.resolve(), ...imagesReady]).then(() => {
    assetsReady = true;
    check();
  });
  check();
  return () => {
    stopped = true;
    view.clearTimeout(deadline);
    view.clearTimeout(fade);
    view.cancelAnimationFrame(frame);
    view.removeEventListener(scenesReadyEvent, ready);
    view.removeEventListener(bootTimeoutEvent, recover);
    if (content) content.inert = originalInert;
    // React Strict Mode can remount the effect while preparation is pending.
    if (html.dataset.cyberBoot === "leaving") delete html.dataset.cyberBoot;
  };
}
