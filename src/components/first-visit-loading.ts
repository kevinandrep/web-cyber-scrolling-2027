export const firstVisitKey = "cyber:first-load:v1";
export const legacyFirstVisitKey = "cyber:first-mobile-load:v1";
export const scenesReadyEvent = "cyber:scenes-ready";
export const assetsReadyEvent = "cyber:assets-ready";
export const bootTimeoutEvent = "cyber:boot-timeout";

// Runs in <head>, before the browser can paint the unenhanced scenes.
// The independent timeout also reveals the site if hydration fails entirely.
export const firstVisitBootstrap = `(()=>{
  let remembered=false;
  try{
    remembered=localStorage.getItem('${firstVisitKey}')==='ready';
    if(!remembered&&localStorage.getItem('${legacyFirstVisitKey}')==='ready'){localStorage.setItem('${firstVisitKey}','ready');remembered=true}
  }catch{}
  document.documentElement.dataset.cyberBoot=remembered?'preparing':'loading';
  setTimeout(()=>{if(['loading','preparing'].includes(document.documentElement.dataset.cyberBoot)){delete document.documentElement.dataset.cyberBoot;window.dispatchEvent(new Event('${bootTimeoutEvent}'))}},15000);
})()`;

export function bindFirstVisitLoading(page: Document = document, view: Window = window) {
  const html = page.documentElement;
  const firstVisit = html.dataset.cyberBoot === "loading";
  if (!firstVisit && html.dataset.cyberBoot !== "preparing") return () => {};
  const content = page.querySelector<HTMLElement>("[data-site-content]");
  const originalInert = content?.inert ?? false;
  if (content) content.inert = true;
  let stopped = false;
  let finishing = false;
  let assetsReady = false;
  let scenesReady = html.dataset.cyberScenes === "ready";
  let frame = 0;
  let fade = 0;
  const deadline = view.setTimeout(() => reveal(false), firstVisit ? 12000 : 8000);
  let cancelVideo = () => {};

  function reveal(remember: boolean) {
    if (stopped || finishing) return;
    finishing = true;
    view.clearTimeout(deadline);
    cancelVideo();
    if (content) content.inert = originalInert;
    // A timeout is a recovery path, not a successful first load to cache.
    if (remember && html.dataset.cyberBoot === "loading") {
      try { view.localStorage.setItem(firstVisitKey, "ready"); } catch { /* Storage is optional. */ }
    }
    if (!["loading", "preparing"].includes(html.dataset.cyberBoot ?? "")) return;
    html.dataset.cyberBoot = firstVisit ? "leaving" : "revealing";
    const duration = view.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : firstVisit ? 450 : 180;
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
  const video = page.querySelector<HTMLVideoElement>("[data-hero] video");
  const videoReady = new Promise<void>((resolve) => {
    // A decoded frame is sufficient. Slow networks, blocked playback and reduced
    // motion use the poster instead of waiting for the entire video download.
    if (!video || video.readyState >= 2 || video.error || view.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      resolve();
      return;
    }
    let settled = false;
    const timer = view.setTimeout(finish, 2000);
    function finish() {
      if (settled) return;
      settled = true;
      view.clearTimeout(timer);
      video!.removeEventListener("loadeddata", finish);
      video!.removeEventListener("canplay", finish);
      video!.removeEventListener("error", finish, true);
      resolve();
    }
    video.addEventListener("loadeddata", finish);
    video.addEventListener("canplay", finish);
    video.addEventListener("error", finish, true);
    cancelVideo = finish;
    video.preload = "auto";
  });
  void Promise.allSettled([page.fonts?.ready ?? Promise.resolve(), ...imagesReady, videoReady]).then(() => {
    assetsReady = true;
    check();
  });
  check();
  return () => {
    stopped = true;
    cancelVideo();
    view.clearTimeout(deadline);
    view.clearTimeout(fade);
    view.cancelAnimationFrame(frame);
    view.removeEventListener(scenesReadyEvent, ready);
    view.removeEventListener(bootTimeoutEvent, recover);
    if (content) content.inert = originalInert;
    // React Strict Mode can remount the effect while preparation is pending.
    if (["leaving", "revealing"].includes(html.dataset.cyberBoot ?? "")) delete html.dataset.cyberBoot;
  };
}
