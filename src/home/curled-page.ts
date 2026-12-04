import { pageCurlFrame } from "./page-curl";

type CurlClasses = { layer: string; paper: string; edge: string };
const svgNamespace = "http://www.w3.org/2000/svg";
let curlId = 0;

function svgElement<K extends keyof SVGElementTagNameMap>(tag: K, attributes: Record<string, string> = {}) {
  const element = document.createElementNS(svgNamespace, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

/** Constant-size SVG overlay. The live HTML is never copied, rasterized or rebuilt during scroll. */
export class CurledPage {
  private page: HTMLElement;
  private layer: SVGSVGElement;
  private clip: SVGPathElement;
  private back: SVGPathElement;
  private shading: SVGPathElement;
  private frontShade: SVGPathElement;
  private shadow: SVGPathElement;
  private edge: SVGPathElement;
  private clipId: string;
  private originalClip: string;
  private active = false;

  constructor(page: HTMLElement, classes: CurlClasses) {
    this.page = page;
    this.originalClip = page.style.clipPath;
    const prefix = "institution-fold-" + curlId++;
    this.clipId = prefix + "-clip";
    this.layer = svgElement("svg", { viewBox: "0 0 1 1", preserveAspectRatio: "none", "aria-hidden": "true", focusable: "false", class: classes.layer });
    this.layer.setAttribute("inert", "");
    this.layer.style.opacity = "0";
    const defs = svgElement("defs");
    const clipPath = svgElement("clipPath", { id: this.clipId, clipPathUnits: "objectBoundingBox" });
    this.clip = svgElement("path");
    clipPath.append(this.clip);
    const paperLight = svgElement("linearGradient", { id: prefix + "-light", x1: "0", x2: "1" });
    for (const [offset, color, opacity] of [["0", "#061e2b", "0.24"], ["0.3", "#ffffff", "0.28"], ["0.68", "#ffffff", "0.02"], ["1", "#061e2b", "0.15"]]) {
      paperLight.append(svgElement("stop", { offset, "stop-color": color, "stop-opacity": opacity }));
    }
    const shadowLight = svgElement("linearGradient", { id: prefix + "-shadow", x1: "0", x2: "1" });
    shadowLight.append(svgElement("stop", { offset: "0", "stop-color": "#061e2b", "stop-opacity": "0.3" }), svgElement("stop", { offset: "1", "stop-color": "#061e2b", "stop-opacity": "0" }));
    defs.append(clipPath, paperLight, shadowLight);
    this.shadow = svgElement("path", { fill: "url(#" + prefix + "-shadow)" });
    this.back = svgElement("path", { class: classes.paper });
    this.shading = svgElement("path", { fill: "url(#" + prefix + "-light)" });
    this.frontShade = svgElement("path", { fill: "url(#" + prefix + "-shadow)" });
    this.edge = svgElement("path", { class: classes.edge, fill: "none", "stroke-width": "0.8", "vector-effect": "non-scaling-stroke" });
    this.layer.append(defs, this.shadow, this.frontShade, this.back, this.shading, this.edge);
    page.parentElement?.append(this.layer);
    this.refreshLayout();
    window.addEventListener("resize", this.refreshLayout, { passive: true });
  }

  private refreshLayout = () => {
    Object.assign(this.layer.style, {
      width: this.page.offsetWidth + "px", height: this.page.offsetHeight + "px",
      left: this.page.offsetLeft + "px", top: this.page.offsetTop + "px",
      zIndex: String((Number(getComputedStyle(this.page).zIndex) || 1) + 10),
    });
  };

  render(progress: number) {
    if (progress <= 0) {
      if (this.active) this.restoreSource();
      this.layer.style.opacity = "0";
      this.active = false;
      return;
    }
    this.active = true;
    const frame = pageCurlFrame(progress);
    this.clip.setAttribute("d", frame.clip);
    this.page.style.clipPath = "url(#" + this.clipId + ")";
    const invisible = progress >= 1 || this.page.style.opacity !== "" && Number(this.page.style.opacity) === 0;
    this.page.style.visibility = invisible ? "hidden" : "visible";
    this.back.setAttribute("d", frame.back);
    this.shading.setAttribute("d", frame.back);
    this.frontShade.setAttribute("d", frame.frontShade);
    this.shadow.setAttribute("d", frame.shadow);
    this.edge.setAttribute("d", frame.edge);
    this.layer.style.opacity = String(frame.opacity);
  }

  private restoreSource() {
    this.page.style.clipPath = this.originalClip;
    this.page.style.visibility = Number(getComputedStyle(this.page).opacity) > 0.01 ? "visible" : "hidden";
  }

  destroy() {
    window.removeEventListener("resize", this.refreshLayout);
    if (this.active) this.restoreSource();
    this.layer.remove();
  }
}
