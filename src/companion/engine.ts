import { elementId, readWorld, surfaceSelector, visibleElement } from "./dom-world";
import { flightPosition, idleDuration, randomDestination } from "./flight";
import { clamp, jumpTo, stepBody, type RobotBody } from "./physics";
import { robotAnimations, spriteFrame, spriteLayout, spriteRectangle, type RobotAnimation } from "./sprites";
import { RobotSpeech } from "./speech-dom";

export type CompanionCommand = "wave" | "point" | "sit" | "jump" | "explore" | "fly";
type Gesture = "wave" | "point" | "sit" | "stand";
type Goal = { id: string; x: number; reaction: "wave" | "point" | "sit" | "idle"; expires: number };
type Flight = { start: { x: number; y: number }; started: number; duration: number; destination: string; ratio: number };
type Elements = { canvas: HTMLCanvasElement; hitbox: HTMLButtonElement; speech?: HTMLDivElement; onReady: () => void; onError: () => void; onActivity: (text: string) => void; random?: () => number };
const texturePromises = new Map<RobotAnimation, Promise<HTMLImageElement>>();

function loadTexture(name: RobotAnimation) {
  if (!texturePromises.has(name)) {
    const promise = new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = `/robot/sprites/${name}.webp`;
    });
    texturePromises.set(name, promise);
    promise.catch(() => texturePromises.delete(name));
  }
  return texturePromises.get(name)!;
}

export class CyberEngine {
  private elements: Elements;
  private textures = new Map<RobotAnimation, HTMLImageElement>();
  private context: CanvasRenderingContext2D;
  private world: ReturnType<typeof readWorld>;
  private body: RobotBody;
  private goal: Goal | null = null;
  private gesture: Gesture | null = null;
  private flight: Flight | null = null;
  private manualFlight = false;
  private queuedGesture: { gesture: Gesture; duration: number } | null = null;
  private gestureStart = 0;
  private gestureEnd = 1.2;
  private clock = 0;
  private animation: RobotAnimation = "idle";
  private animationStart = 0;
  private jumpStart = 0;
  private flightDuration = 0.8;
  private landing = -1;
  private nextExplore = 12;
  private random: () => number;
  private speech?: RobotSpeech;
  private frame = 0;
  private lastTime = 0;
  private lastWorld = -1;
  private paused = false;
  private destroyed = false;
  private ready = false;
  private dirty = true;
  private dragging = false;
  private follow = false;
  private manualRest = false;
  private facing = 1;
  private lastElement: HTMLElement | null = null;
  private pointer = { x: 0, y: 0 };
  private lastReaction = -2;
  private keys = new Set<string>();
  private activity = "";
  private pixelRatio = 1;
  private cleanups: (() => void)[] = [];

  constructor(elements: Elements) {
    this.elements = elements;
    this.random = elements.random ?? Math.random;
    if (elements.speech) this.speech = new RobotSpeech(elements.speech, this.random);
    this.nextExplore = idleDuration(this.random);
    const context = elements.canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D unavailable");
    this.context = context;
    const height = innerWidth < 640 ? 92 : 124;
    this.world = readWorld(height);
    this.body = { x: innerWidth * 0.8, y: innerHeight - 24, vx: 0, vy: 0, width: height * 0.45, height, grounded: "floor" };
    this.resize();
    this.listen();
    void Promise.all((Object.keys(robotAnimations) as RobotAnimation[]).map(async (name) => {
      this.textures.set(name, await loadTexture(name));
    })).then(() => {
      if (this.destroyed) return;
      this.ready = true;
      elements.onReady();
      this.render();
      this.resume();
    }).catch(() => { if (!this.destroyed) elements.onError(); });
  }

  private listen() {
    const scroll = () => { this.dirty = true; };
    const resize = () => { this.resize(); this.dirty = true; };
    const visibility = () => {
      if (document.hidden) { this.stopFrame(); this.speech?.interrupt(this.clock); }
      else { this.dirty = true; this.resume(); }
    };
    const move = (event: PointerEvent) => { this.pointer = { x: event.clientX, y: event.clientY }; };
    const interact = (event: Event) => {
      if (this.paused || this.dragging || this.flight || this.manualFlight || this.keys.size || this.manualRest) return;
      if (this.clock - this.lastReaction < (event.type === "pointerover" ? 8 : 1.5)) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const element = target.closest<HTMLElement>(surfaceSelector + ",input,select,textarea");
      if (!element || element.closest("[data-cyber-companion]") || !visibleElement(element)) return;
      if (event.type === "pointerover" && element === this.lastElement) return;
      this.lastElement = element;
      // Hover is an occasional curiosity, so idle remains the dominant behavior.
      if (event.type === "pointerover" && this.random() > 0.18) return;
      this.lastReaction = this.clock;
      if (event.type === "focusin" && element.matches("input,select,textarea")) {
        this.goal = { id: "floor", x: innerWidth - 55, reaction: "sit", expires: this.clock + 12 };
        this.gesture = null;
      } else this.approach(element, event.type === "click" ? "wave" : "point");
    };
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", visibility);
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerover", interact, { passive: true });
    document.addEventListener("focusin", interact);
    document.addEventListener("click", interact);
    this.cleanups.push(() => {
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", visibility);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerover", interact);
      document.removeEventListener("focusin", interact);
      document.removeEventListener("click", interact);
    });
  }

  private resize() {
    this.pixelRatio = Math.min(devicePixelRatio || 1, 2);
    this.elements.canvas.width = Math.round(innerWidth * this.pixelRatio);
    this.elements.canvas.height = Math.round(innerHeight * this.pixelRatio);
    this.body.height = innerWidth < 640 ? 92 : 124;
    this.body.width = this.body.height * 0.45;
    this.body.x = clamp(this.body.x, 40, innerWidth - 40);
  }

  private approach(element: HTMLElement, reaction: "wave" | "point") {
    const id = elementId(element);
    const platform = this.world.platforms.find((platform) => platform.id === id)
      ?? this.world.platforms.filter((platform) => platform.element?.contains(element)).at(-1);
    const rect = element.getBoundingClientRect();
    const reachable = platform;
    this.gesture = null;
    this.goal = {
      id: reachable ? platform.id : "floor",
      x: reachable ? platform.right - 12 : clamp(rect.right + 28, 45, innerWidth - 45),
      reaction,
      expires: this.clock + 12,
    };
  }

  private explore(forceFlight = false) {
    const selected = randomDestination(this.world.platforms, this.body.grounded, this.random);
    if (!selected) return;
    const x = clamp(selected.left + (selected.right - selected.left) * (0.25 + this.random() * 0.5), 45, innerWidth - 45);
    const choice = this.random();
    const reaction = choice < 0.7 ? "idle" : choice < 0.8 ? "wave" : choice < 0.9 ? "point" : "sit";
    this.goal = { id: selected.id, x, reaction, expires: this.clock + 14 };
    if (forceFlight || selected.id !== this.body.grounded) this.ignite(selected.id, x);
  }

  private ignite(destination: string, x: number) {
    const platform = this.world.platforms.find(({ id }) => id === destination);
    if (!platform) return;
    this.flight = {
      start: { x: this.body.x, y: this.body.y }, started: this.clock,
      duration: clamp(Math.hypot(x - this.body.x, platform.y - this.body.y) / 240 + 1.2, 1.8, 4),
      destination, ratio: clamp((x - platform.left) / (platform.right - platform.left), 0, 1),
    };
    this.body = { ...this.body, vx: 0, vy: 0, grounded: null };
    this.gesture = null;
    this.queuedGesture = null;
    this.landing = -1;
  }

  private arrive() {
    const reaction = this.goal?.reaction ?? "idle";
    this.goal = null;
    if (this.queuedGesture) {
      const queued = this.queuedGesture;
      this.queuedGesture = null;
      this.perform(queued.gesture, queued.duration);
    } else if (reaction !== "idle") this.perform(reaction, reaction === "sit" ? 2.5 : 1.3);
    else this.nextExplore = this.clock + idleDuration(this.random);
  }

  private updateFlight() {
    const flight = this.flight!;
    const platform = this.world.platforms.find(({ id }) => id === flight.destination);
    if (!platform) {
      this.flight = null;
      this.goal = null;
      this.jumpStart = this.clock;
      this.nextExplore = this.clock + idleDuration(this.random);
      return;
    }
    const target = { x: clamp(platform.left + (platform.right - platform.left) * flight.ratio, 45, innerWidth - 45), y: platform.y };
    const progress = (this.clock - flight.started) / flight.duration;
    const next = flightPosition(flight.start, target, progress, this.world.arena.ceiling + this.body.height * 0.95);
    const direction = Number(this.keys.has("d") || this.keys.has("ArrowRight")) - Number(this.keys.has("a") || this.keys.has("ArrowLeft"));
    if (direction) this.facing = direction;
    else if (Math.abs(next.x - this.body.x) > 0.1) this.facing = Math.sign(next.x - this.body.x);
    this.body = { ...this.body, ...next, vx: 0, vy: 0, grounded: null };
    if (progress >= 1) {
      this.body = { ...this.body, ...target, grounded: platform.id };
      this.flight = null;
      this.arrive();
    }
  }

  private launch(target: { x: number; y: number }) {
    const jump = jumpTo(this.body, target);
    this.body = { ...this.body, vx: jump.vx, vy: jump.vy, grounded: null };
    this.flightDuration = jump.duration;
    this.jumpStart = this.clock;
    this.gesture = null;
    this.queuedGesture = null;
    this.landing = -1;
  }

  private perform(gesture: Gesture, duration: number) {
    if (!this.body.grounded) { this.queuedGesture = { gesture, duration }; return; }
    this.gesture = gesture;
    this.gestureStart = this.clock;
    this.gestureEnd = this.clock + duration;
    this.body.vx = 0;
    this.nextExplore = this.gestureEnd + idleDuration(this.random);
  }

  command(command: CompanionCommand) {
    this.speech?.interrupt(this.clock);
    this.goal = null;
    this.queuedGesture = null;
    this.manualRest = command === "sit" && this.gesture !== "sit";
    if (command === "fly") {
      this.key("jetpack", true);
    } else if (command === "explore") {
      this.manualFlight = false;
      this.flight = null;
      this.gesture = null;
      this.explore();
    } else if (command === "jump") {
      if (this.body.grounded) this.launch({ x: clamp(this.body.x + 100, 45, innerWidth - 45), y: this.body.y });
    } else if (command === "sit") {
      this.perform(this.gesture === "sit" ? "stand" : "sit", this.gesture === "sit" ? 0.75 : Infinity);
    } else this.perform(command, command === "wave" ? 1.3 : 1.5);
  }

  setFollow(value: boolean) {
    if (value === this.follow) return;
    this.follow = value; this.manualRest = false; this.gesture = null; this.queuedGesture = null; this.goal = null; this.nextExplore = this.clock + (value ? 1 : idleDuration(this.random));
  }
  key(code: string, down: boolean) {
    if (down) this.speech?.interrupt(this.clock);
    if (code === "w" || code === "ArrowUp" || code === "jetpack") {
      if (down) this.keys.add(code);
      else this.keys.delete(code);
      this.syncThrust();
      if (this.ready) this.render();
      return;
    }
    if (down) {
      this.keys.add(code);
      // Left/right also orient the character during its autonomous flight.
      if (this.flight && (code === "a" || code === "ArrowLeft" || code === "d" || code === "ArrowRight")) {
        this.facing = code === "a" || code === "ArrowLeft" ? -1 : 1;
      }
      this.manualRest = false;
      this.queuedGesture = null;
      this.goal = null;
      this.nextExplore = this.clock + idleDuration(this.random);
    }
    else this.keys.delete(code);
  }
  clearKeys() { this.keys.clear(); this.key("jetpack", false); }
  private syncThrust() {
    const thrust = this.keys.has("w") || this.keys.has("ArrowUp") || this.keys.has("jetpack");
    if (thrust === this.manualFlight) return;
    this.manualFlight = thrust;
    this.flight = null;
    this.goal = null;
    this.gesture = null;
    this.queuedGesture = null;
    this.manualRest = false;
    this.body = { ...this.body, grounded: null, vx: 0, vy: 0 };
    this.jumpStart = this.clock;
    this.landing = -1;
    this.nextExplore = this.clock + idleDuration(this.random);
  }
  drag(x: number, y: number) {
    this.speech?.interrupt(this.clock);
    this.dragging = true;
    this.manualFlight = false;
    this.flight = null;
    this.manualRest = false;
    this.queuedGesture = null;
    this.gesture = null;
    this.goal = null;
    this.body = { ...this.body, x: clamp(x, 45, innerWidth - 45), y: clamp(y + this.body.height / 2, this.world.arena.ceiling + this.body.height, innerHeight - 24), vx: 0, vy: 0, grounded: null };
    this.render();
  }
  drop() { this.dragging = false; this.jumpStart = this.clock; this.nextExplore = this.clock + idleDuration(this.random); }
  setPaused(value: boolean) {
    this.paused = value;
    if (value) { this.stopFrame(); this.speech?.interrupt(this.clock); }
    else this.resume();
  }
  private stopFrame() { cancelAnimationFrame(this.frame); this.frame = 0; this.lastTime = 0; }
  private resume() { if (!this.frame && !this.paused && !this.destroyed && !document.hidden && this.ready) this.frame = requestAnimationFrame(this.tick); }

  private tick = (time: number) => {
    this.frame = 0;
    if (this.destroyed || this.paused || document.hidden) return;
    const dt = this.lastTime ? Math.min((time - this.lastTime) / 1000, 1 / 30) : 1 / 60;
    this.lastTime = time;
    this.clock += dt;
    if (this.dirty || this.clock - this.lastWorld > 0.12) {
      this.world = readWorld(this.body.height);
      this.lastWorld = this.clock;
      this.dirty = false;
    }
    if (!this.dragging) this.update(dt);
    this.render();
    this.resume();
  };

  private update(dt: number) {
    // Held input is the source of truth on every frame, independently of gestures and auto exploration.
    this.syncThrust();
    const horizontal = Number(this.keys.has("ArrowRight") || this.keys.has("d")) - Number(this.keys.has("ArrowLeft") || this.keys.has("a"));
    if (this.manualFlight) {
      const margin = this.body.width / 2 + 6;
      this.body = {
        ...this.body,
        x: clamp(this.body.x + horizontal * 210 * dt, margin, innerWidth - margin),
        y: clamp(this.body.y - 180 * dt, this.world.arena.ceiling + this.body.height * 0.95, innerHeight - 24),
        grounded: null, vx: 0, vy: 0,
      };
      if (horizontal) this.facing = horizontal;
      return;
    }
    if (this.flight) { this.updateFlight(); return; }
    if (this.gesture && this.clock >= this.gestureEnd) this.gesture = null;
    const manual = horizontal;
    if (manual) {
      if (this.gesture === "sit") this.perform("stand", 0.5);
      else if (this.gesture !== "stand") { this.gesture = null; this.body.vx = manual * 155; }
    } else if (this.gesture) this.body.vx = this.body.grounded ? 0 : this.body.vx;
    else {
      if (!this.goal && this.body.grounded && this.clock >= this.nextExplore) {
        if (this.follow) this.goal = { id: "floor", x: clamp(this.pointer.x, 45, innerWidth - 45), reaction: "point", expires: this.clock + 4 };
        else this.explore();
      }
      if (this.flight) { this.updateFlight(); return; }
      const goal = this.goal;
      const platform = this.world.platforms.find(({ id }) => id === goal?.id);
      if (goal && (!platform || this.clock > goal.expires)) { this.goal = null; this.nextExplore = this.clock + idleDuration(this.random); }
      if (goal && platform && this.body.grounded) {
        const targetX = clamp(goal.x, platform.left + 4, platform.right - 4);
        const dx = targetX - this.body.x;
        if (this.body.grounded === platform.id) {
          if (Math.abs(dx) > 7) this.body.vx = Math.sign(dx) * 135;
          else {
            this.facing = platform.id === "floor" ? -1 : (platform.left + platform.right) / 2 < this.body.x ? -1 : 1;
            this.arrive();
          }
        } else this.ignite(platform.id, targetX);
      } else if (this.body.grounded && !manual) this.body.vx = 0;
    }
    const wasAirborne = !this.body.grounded;
    if (Math.abs(this.body.vx) > 1) this.facing = Math.sign(this.body.vx);
    this.body = stepBody(this.body, this.world.platforms, dt, this.world.arena);
    if (wasAirborne && this.body.grounded) {
      this.landing = this.clock;
      this.body.vx = 0;
      if (this.queuedGesture) {
        const queued = this.queuedGesture;
        this.queuedGesture = null;
        this.perform(queued.gesture, queued.duration);
      }
    }
  }

  private render() {
    const context = this.context;
    context.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
    context.clearRect(0, 0, innerWidth, innerHeight);
    let animation: RobotAnimation = "idle";
    if (this.flight || this.manualFlight) animation = "jetpack";
    else if (!this.body.grounded) animation = "jump";
    else if (this.clock - this.landing < 0.18) animation = "jump";
    else if (this.gesture) animation = this.gesture === "stand" ? "sit" : this.gesture;
    else if (Math.abs(this.body.vx) > 1) animation = this.body.vx > 0 ? "walk-right" : "walk-left";
    if (animation !== this.animation) { this.animation = animation; this.animationStart = this.clock; }
    let index = spriteFrame(animation, this.clock - this.animationStart);
    if (animation === "jump") {
      index = this.body.grounded ? Math.min(7, 6 + Math.floor((this.clock - this.landing) * 11))
        : clamp(1 + Math.floor((this.clock - this.jumpStart) / this.flightDuration * 6), 1, 6);
    } else if (this.gesture === "stand") index = Math.max(0, 7 - Math.floor((this.clock - this.gestureStart) * 11));
    else if (this.gesture === "point" && this.gestureEnd - this.clock > 0.25) index = Math.min(5, index);
    const texture = this.textures.get(animation);
    const height = this.body.height;
    const width = height * spriteLayout.cellWidth / spriteLayout.cellHeight;
    const sitProgress = this.gesture === "sit" ? Math.min(1, (this.clock - this.gestureStart) / 0.8)
      : this.gesture === "stand" ? Math.max(0, 1 - (this.clock - this.gestureStart) / 0.75) : 0;
    const sitOffset = this.body.grounded !== "floor" ? sitProgress * height * 0.28 : 0;
    const top = this.body.y - height * spriteLayout.baseline / spriteLayout.cellHeight + sitOffset;
    this.speech?.update(this.clock, this.body.x, top, height, this.world.arena.ceiling, Boolean(this.flight), this.dragging || this.manualFlight || this.keys.size > 0 || this.paused);
    if (texture) {
      const source = spriteRectangle(index);
      const textureScale = texture.naturalWidth / spriteLayout.width;
      context.imageSmoothingEnabled = true;
      context.save();
      context.translate(this.body.x, top);
      if ((animation === "point" || animation === "jetpack") && this.facing < 0) context.scale(-1, 1);
      context.drawImage(texture, source.x * textureScale, source.y * textureScale, source.width * textureScale, source.height * textureScale, -width / 2, 0, width, height);
      context.restore();
    }
    const hitbox = this.elements.hitbox;
    hitbox.style.transform = `translate3d(${this.body.x - this.body.width / 2}px,${top + height * 0.1}px,0)`;
    hitbox.style.width = this.body.width + "px";
    hitbox.style.height = height * 0.85 + "px";
    const obscuresControl = this.world.controls.some((rect) => this.body.x + this.body.width / 2 > rect.left && this.body.x - this.body.width / 2 < rect.right && top + height * 0.95 > rect.top && top + height * 0.1 < rect.bottom);
    hitbox.style.pointerEvents = obscuresControl && !this.dragging ? "none" : "auto";
    const labels: Record<RobotAnimation, string> = { idle: "Observando tranquilamente", jetpack: "Volando con el jetpack", "walk-right": "Caminando", "walk-left": "Caminando", jump: "Saltando", wave: "Saludando", point: "Presentando el contenido", sit: "Descansando" };
    const activity = labels[animation];
    if (activity !== this.activity) { this.activity = activity; this.elements.onActivity(activity); }
  }

  destroy() {
    this.destroyed = true;
    this.stopFrame();
    this.speech?.destroy();
    this.cleanups.forEach((cleanup) => cleanup());
    this.context.clearRect(0, 0, this.elements.canvas.width, this.elements.canvas.height);
  }
}
