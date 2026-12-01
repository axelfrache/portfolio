/*
 * WebGL renderer for the stack train (three.js). It reproduces the former CSS-3D scene:
 *  - same geometry and CSS backgrounds (see build.ts / paint.ts),
 *  - same projection: the DOM world was `rotateX(60deg) rotateZ(30deg)` without
 *    perspective, placed at (196, 96) in a 920×480 stage; we use that exact matrix
 *    with an orthographic camera spanning the stage, and a depth buffer instead of
 *    the browser's per-frame plane sorting (which is what made the DOM version slow),
 *  - same animation logic (train speed easing, crate drop/lift/bump, honk, cat),
 *  - same bubbles, still HTML (positioned on the projected anchor points).
 */
import * as THREE from 'three';
import { logoUrl } from '../data.ts';
import { Anim, EASE_IN_OUT, EASE_OUT, Transition, cssKeyframes, cubicBezier, type Key } from './anim.ts';
import { CAT_POS, RX, RY, RZ, S, T, TRACK, Z, around, buildTrain, chain, type Face, type Images, type SNode, type TrainLabels, type TrainWorld } from './build.ts';
import { paintBackground, paintFrame, resolveVars } from './paint.ts';

export const STAGE_W = 920, STAGE_H = 480;
const OX = 196, OY = 96;
const C30 = Math.cos(Math.PI / 6), S30 = Math.sin(Math.PI / 6), C60 = Math.cos(Math.PI / 3), S60 = Math.sin(Math.PI / 3);

/** World point → stage px (the DOM world transform). */
export function project(x: number, y: number, z: number): [number, number] {
  const x1 = x * C30 - y * S30, y1 = x * S30 + y * C30;
  return [OX + x1, OY + y1 * C60 - z * S60];
}

THREE.ColorManagement.enabled = false; // CSS colors are written as-is (sRGB in, sRGB out)

const CRATE_EASE = cubicBezier(.3, 1.35, .5, 1);
// @keyframes puff / tailw (index.css), and the WAAPI keyframes of the DOM version
const PUFF: Key[] = [[0, [0, 0, 0, .3]], [.2, [-6, 0, 14, 1]], [1, [-44, -8, 78, 0]]];
const TAIL: Key[] = [[0, [-18, 6]], [.5, [18, -6]], [1, [-18, 6]]];
const CAT_JUMP: Key[] = [[0, [0, 1, 1]], [.15, [0, 1.1, .8]], [.5, [16, .95, 1.1]], [.85, [0, 1.1, .85]], [1, [0, 1, 1]]];
const HONK_OPACITY: Key[] = [[0, [0]], [.08, [1]], [.85, [1]], [1, [0]]];
/**
 * Honk smoke: the DOM keyframes went from `scale3d(0,0,0)` to `translate3d(…) scale3d(…)`;
 * those lists don't match and a zero scale can't be decomposed, so browsers animate that
 * first segment discretely (flip at its midpoint). Reproduced here.
 */
const burstKeys = (j: number): Key[] => {
  const dx = -10 - j * 9, dy = (j % 2 ? 6 : -6), mid: number[] = [dx * .3, dy, 18, 1.2];
  return [[0, [0, 0, 0, 0]], [.125, [0, 0, 0, 0]], [.125, mid], [.25, mid], [1, [dx, dy * 2, 60 + j * 14, 0]]];
};

type Rgba = [number, number, number, number];
function parseColor(c: string): Rgba | null {
  if (/^#[0-9a-f]{3}$/i.test(c)) return [1, 2, 3].map(i => parseInt(c[i] + c[i], 16) / 255).concat(1) as Rgba;
  if (/^#[0-9a-f]{6}$/i.test(c)) return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).concat(1) as Rgba;
  const m = /^rgba?\(([^)]*)\)$/.exec(c);
  if (m) { const p = m[1].split(',').map(Number); return [p[0] / 255, p[1] / 255, p[2] / 255, p[3] ?? 1]; }
  return null;
}

function loadImage(url: string) {
  return new Promise<HTMLImageElement | undefined>(res => {
    const im = new Image(); im.crossOrigin = 'anonymous';
    const t = setTimeout(() => res(undefined), 5000);
    im.onload = () => { clearTimeout(t); res(im); };
    im.onerror = () => { clearTimeout(t); res(undefined); };
    im.src = url;
  });
}

/** Quad corners of a face, in its node's coordinates. */
function corners(f: Face): number[] {
  const p = (u: number, v: number) => [0, 1, 2].map(i => f.o[i] + u * f.U[i] + v * f.V[i]);
  return [...p(0, 0), ...p(f.fw, 0), ...p(f.fw, f.fh), ...p(0, f.fh)];
}
function quadGeometry(faces: Face[], extra?: (i: number) => { color?: number[]; uv?: number[] }) {
  const pos: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [];
  faces.forEach((f, i) => {
    const b = i * 4;
    pos.push(...corners(f));
    const e = extra?.(i);
    if (e?.color) for (let k = 0; k < 4; k++) col.push(...e.color);
    if (e?.uv) uv.push(...e.uv);
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (col.length) g.setAttribute('color', new THREE.Float32BufferAttribute(col, col.length / pos.length * 3));
  if (uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

interface Atlas { faces: Face[]; canvas: HTMLCanvasElement; texture: THREE.CanvasTexture; place: [number, number, number, number][]; i18n: boolean }

export interface TrainOpts {
  motion: boolean;
  ln: string; // --ln theme variable (grid lines)
  labels: TrainLabels;
  onEnter: (ab: string) => void;
  onLeave: (ab: string) => void;
  onPick: (ab: string) => void;
}

export class TrainScene {
  /** Loads logos and the pixel font, then builds the scene in `stage` (a 920×480 box). */
  static async create(stage: HTMLElement, opts: TrainOpts) {
    const labels = { ...opts.labels };
    const world = buildTrain(labels);
    const entries = await Promise.all(world.crateKeys.map(async ab => [ab, await loadImage(logoUrl(ab))] as const));
    await document.fonts.load('11px Silkscreen').catch(() => undefined);
    return new TrainScene(stage, opts, world, Object.fromEntries(entries), labels);
  }

  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(0, STAGE_W, 0, STAGE_H, 1, 3000);
  private canvas: HTMLCanvasElement;
  private refs: Record<string, THREE.Group> = {};
  private pickables: THREE.Mesh[] = [];
  private atlases: Atlas[] = [];
  private themed: Atlas[] = [];
  private k: number; // texture px per CSS px
  private vars: Record<string, string>;
  private raycaster = new THREE.Raycaster();
  private client: [number, number] | null = null;
  private hoverHit: string | null = null;
  private written = new WeakMap<HTMLElement, Record<string, string>>();
  // overlays
  private tag: HTMLDivElement; private locoBubble: HTMLDivElement; private catBubble: HTMLDivElement;
  // train state (same as the DOM version)
  private v: number | null = null; private s: number | null = null; private lt = 0; private placed = false;
  private catAng: number | null = null; private honkUntil = 0;
  private hov: string | null = null; private catHov: number | null = null;
  private dropped = false; private dropAt = 0;
  private crateZ: Record<string, Transition> = {};
  private crateAnim: Record<string, Anim | undefined> = {};
  private honkAnim: Anim | null = null; private bursts: (Anim | null)[] = [null, null, null, null, null];
  private catJump: Anim | null = null; private catBubbleUntil = 0;
  private clock = 0; private lastNow = 0; // time base of the CSS (infinite) animations

  private opts: TrainOpts; private world: TrainWorld; private imgs: Images; private labels: TrainLabels;

  private constructor(stage: HTMLElement, opts: TrainOpts, world: TrainWorld, imgs: Images, labels: TrainLabels) {
    this.opts = opts; this.world = world; this.imgs = imgs; this.labels = labels;
    this.vars = { ln: opts.ln };
    this.k = Math.min(3, Math.max(2, Math.ceil((window.devicePixelRatio || 1) * 1.5)));
    this.canvas = document.createElement('canvas');
    Object.assign(this.canvas.style, { position: 'absolute', left: '0', top: '0', width: STAGE_W + 'px', height: STAGE_H + 'px', display: 'block' });
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, premultipliedAlpha: true });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(1);
    this.camera.updateProjectionMatrix();

    // root = the DOM world transform; z is pushed back so everything sits inside the camera range
    const root = this.buildNode(world.root, false);
    root.matrix.copy(chain(T(OX, OY, -1000), RX(60), RZ(30)));
    this.scene.add(root);
    world.crateKeys.forEach(ab => { this.crateZ[ab] = new Transition(170, CRATE_EASE); this.refs['crate_' + ab].visible = false; });
    for (let j = 0; j < 5; j++) this.refs['burst' + j].visible = false;

    const bubble = (fontSize: number, padding: string, text: string, extra: Partial<CSSStyleDeclaration> = {}) => {
      const el = document.createElement('div');
      Object.assign(el.style, { position: 'absolute', left: '0', top: '0', display: 'none', transformOrigin: '0 0', pointerEvents: 'none', fontFamily: "'Silkscreen'", whiteSpace: 'nowrap', fontSize: fontSize + 'px', padding, background: '#ecebe6', color: '#0d0e10', boxShadow: '0 3px 0 #0d0e10' }, extra);
      el.textContent = text;
      return el;
    };
    this.tag = bubble(12, '4px 8px', '', { background: '#0d0e10', color: '#ecebe6', border: '2px solid #f5c518', boxShadow: 'none' });
    this.catBubble = bubble(12, '3px 8px', labels.meow);
    this.locoBubble = bubble(13, '4px 9px', labels.choo);
    const [cx, cy] = project(CAT_POS[0], CAT_POS[1], Z + 56);
    this.catBubble.style.transform = `translate(${cx}px,${cy}px) translate(-50%,-100%)`;
    stage.append(this.canvas, this.tag, this.catBubble, this.locoBubble);

    this.canvas.addEventListener('pointermove', this.onMove);
    this.canvas.addEventListener('pointerleave', this.onLeave);
    this.canvas.addEventListener('click', this.onClick);
  }

  /* ---------- scene graph ---------- */

  private buildNode(node: SNode, parentNoPick: boolean): THREE.Group {
    const g = new THREE.Group();
    g.matrixAutoUpdate = false;
    g.matrix.copy(node.m);
    if (node.name) this.refs[node.name] = g;
    const noPick = parentNoPick || !!node.noPick;
    const add = (mesh: THREE.Mesh, pickable: boolean) => { mesh.frustumCulled = false; g.add(mesh); if (pickable) this.pickables.push(mesh); };

    if (node.hit) { // invisible hit box (the DOM transparent boxes with handlers)
      const mesh = new THREE.Mesh(quadGeometry(node.faces), new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }));
      mesh.userData.hit = node.hit;
      add(mesh, true);
    } else {
      const opaque: Face[] = [], alpha: Face[] = [], tex: Face[] = [], themed: Face[] = [];
      for (const f of node.faces) {
        if (f.bg === 'transparent' && !f.kids) continue;
        if (f.bg.includes('var(')) { themed.push(f); continue; }
        const c = !f.kids && !f.frame ? parseColor(f.bg) : null;
        if (!c) tex.push(f); else if (c[3] < 1) alpha.push(f); else opaque.push(f);
      }
      const solid = (faces: Face[], transparent: boolean) => {
        const geo = quadGeometry(faces, i => { const c = parseColor(faces[i].bg)!; return { color: transparent ? c : c.slice(0, 3) }; });
        add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent, depthWrite: !transparent })), !noPick);
      };
      if (opaque.length) solid(opaque, false);
      if (alpha.length) solid(alpha, true);
      if (tex.length) add(this.atlasMesh(tex, false), !noPick);
      if (themed.length) add(this.atlasMesh(themed, true), !noPick);
    }
    for (const kid of node.kids) g.add(this.buildNode(kid, noPick));
    return g;
  }

  /** Packs the faces' textures in one canvas (shelf packing) and returns a single mesh. */
  private atlasMesh(faces: Face[], themed: boolean) {
    const k = this.k, pad = 3;
    const sizes = faces.map(f => [Math.max(1, Math.ceil(f.fw * k)), Math.max(1, Math.ceil(f.fh * k))]);
    const maxW = Math.max(1024, ...sizes.map(s => s[0] + 2 * pad));
    const place: [number, number, number, number][] = [];
    let x = pad, y = pad, row = 0, W = 0;
    sizes.forEach(([w, h]) => {
      if (x + w + pad > maxW) { x = pad; y += row + 2 * pad; row = 0; }
      place.push([x, y, w, h]); x += w + 2 * pad; row = Math.max(row, h); W = Math.max(W, x);
    });
    const H = y + row + pad;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.NoColorSpace;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    const atlas: Atlas = { faces, canvas, texture, place, i18n: faces.some(f => f.i18n) };
    this.paintAtlas(atlas);
    this.atlases.push(atlas);
    if (themed) this.themed.push(atlas);
    const geo = quadGeometry(faces, i => {
      const [px, py] = place[i], f = faces[i];
      const u0 = px / W, u1 = (px + f.fw * k) / W, v0 = 1 - py / H, v1 = 1 - (py + f.fh * k) / H;
      return { uv: [u0, v0, u1, v0, u1, v1, u0, v1] };
    });
    return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }));
  }

  private paintAtlas(a: Atlas) {
    const k = this.k, pad = 3;
    const ctx = a.canvas.getContext('2d')!;
    ctx.clearRect(0, 0, a.canvas.width, a.canvas.height);
    const scratch = document.createElement('canvas'), sc = scratch.getContext('2d')!;
    a.faces.forEach((f, i) => {
      const [px, py, w, h] = a.place[i];
      scratch.width = w; scratch.height = h;
      sc.setTransform(k, 0, 0, k, 0, 0);
      paintBackground(sc, resolveVars(f.bg, this.vars), f.fw, f.fh);
      if (f.frame) paintFrame(sc, f.fw, f.fh);
      f.kids?.(sc, f.fw, f.fh, this.imgs);
      ctx.drawImage(scratch, px - pad, py - pad, w + 2 * pad, h + 2 * pad); // bleed, against mipmap seams
      ctx.drawImage(scratch, px, py);
    });
    a.texture.needsUpdate = true;
  }

  private setMatrix(name: string, m: THREE.Matrix4) {
    const g = this.refs[name];
    g.matrix.copy(m);
    g.matrixWorldNeedsUpdate = true;
  }

  private css(el: HTMLElement, prop: string, value: string) {
    let c = this.written.get(el);
    if (!c) this.written.set(el, c = {});
    if (c[prop] === value) return;
    c[prop] = value;
    el.style.setProperty(prop, value);
  }

  private place(el: HTMLElement, x: number, y: number, z: number) {
    const [sx, sy] = project(x, y, z);
    this.css(el, 'transform', `translate(${sx}px,${sy}px) translate(-50%,-100%)`);
  }

  /* ---------- public API ---------- */

  /** Stage scale (the box is 920×480 CSS px scaled by s): sizes the drawing buffer for crisp output. */
  setScale(s: number) {
    const dpr = window.devicePixelRatio || 1;
    this.renderer.setSize(Math.max(1, Math.round(STAGE_W * s * dpr)), Math.max(1, Math.round(STAGE_H * s * dpr)), false);
  }

  setTheme(ln: string) {
    if (this.vars.ln === ln) return;
    this.vars.ln = ln;
    this.themed.forEach(a => this.paintAtlas(a));
  }

  /** Language change: bubbles text + repaint of the textures showing text. */
  setLabels(l: TrainLabels) {
    if (l.station === this.labels.station && l.choo === this.labels.choo && l.meow === this.labels.meow) return;
    Object.assign(this.labels, l);
    this.catBubble.textContent = l.meow;
    this.locoBubble.textContent = l.choo;
    this.atlases.filter(a => a.i18n).forEach(a => this.paintAtlas(a));
  }

  /** Called when the scene goes offscreen: resume later without a time jump. */
  suspend() { this.lt = 0; this.lastNow = 0; }

  drop() {
    if (this.dropped) return;
    this.dropped = true;
    const now = performance.now(), motion = this.opts.motion;
    this.dropAt = now;
    this.world.crateKeys.forEach((k, j) => this.crateZ[k].set(0, now, motion ? 600 : 0, motion ? j * 80 : 0));
  }

  private get crateDur() { return this.dropAt && performance.now() - this.dropAt >= 2400 ? 250 : (this.opts.motion ? 600 : 0); }
  private liftOf(k: string) { return this.hov === k ? 16 : (this.catHov != null && this.world.crateCat[k] === this.catHov ? 12 : 0); }

  /** Hovering an inventory row lifts its crates. */
  catIn(ci: number) {
    this.catHov = ci; this.placed = false; if (!this.dropped) return;
    const now = performance.now();
    (this.world.catKeys[ci] || []).forEach((k, j) => this.crateZ[k].set(this.liftOf(k), now, this.crateDur, j * 50));
  }
  catOut(ci: number) {
    this.catHov = null; if (!this.dropped) return;
    const now = performance.now();
    (this.world.catKeys[ci] || []).forEach((k, j) => this.crateZ[k].set(this.hov === k ? 16 : 0, now, this.crateDur, j * 30));
  }

  /** Hovered crate (from the scene or the inventory): lifted, with its name tag. */
  setHover(key: string | null) {
    const prev = this.hov, now = performance.now();
    const base = (k: string) => (this.catHov != null && this.world.crateCat[k] === this.catHov ? 12 : 0);
    if (prev && prev !== key && this.dropped) this.crateZ[prev].set(base(prev), now, this.crateDur, 0);
    const loc = key ? this.world.crateLoc[key] : undefined;
    if (key && this.dropped) {
      this.crateZ[key].set(16, now, this.crateDur, 0);
      if (loc) { this.tag.textContent = loc.name; this.tag.style.borderColor = loc.color; this.tag.style.display = 'block'; }
    } else this.tag.style.display = 'none';
    this.hov = key;
    this.placed = false;
  }

  /** Clicked crate: squash-and-stretch hop. */
  bump(ab: string) {
    if (!this.dropped || !this.crateZ[ab]) return;
    const b = this.liftOf(ab);
    this.crateAnim[ab] = new Anim([[0, [b, 1, 1]], [.15, [b, 1.12, .8]], [.5, [b + 46, .94, 1.12]], [.82, [b, 1.14, .8]], [1, [b, 1, 1]]], performance.now(), 640, 0, EASE_OUT);
  }

  honk() {
    const now = performance.now();
    this.honkUntil = now + 1400;
    this.honkAnim = new Anim(HONK_OPACITY, now, 1400);
    this.locoBubble.style.display = 'block';
    for (let j = 0; j < 5; j++) this.bursts[j] = new Anim(burstKeys(j), now, 1100, j * 90, EASE_OUT);
  }

  catClick() {
    const now = performance.now();
    this.catJump = new Anim(CAT_JUMP, now, 560, 0, EASE_OUT);
    this.catBubble.style.display = 'block';
    this.catBubbleUntil = now + 1300;
  }

  /** One animation frame: advance everything and draw. */
  frame(now: number, paused: boolean) {
    this.clock += this.lastNow ? Math.min(50, now - this.lastNow) : 0;
    this.lastNow = now;
    this.trainTick(now, paused);
    this.updateCrates(now);
    this.updateLoco(now);
    this.updateCat(now);
    if (this.client) this.setHit(this.pick());
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.canvas.removeEventListener('pointermove', this.onMove);
    this.canvas.removeEventListener('pointerleave', this.onLeave);
    this.canvas.removeEventListener('click', this.onClick);
    this.scene.traverse(o => {
      if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.MeshBasicMaterial).map?.dispose(); (o.material as THREE.Material).dispose(); }
    });
    this.renderer.dispose();
    this.canvas.remove(); this.tag.remove(); this.catBubble.remove(); this.locoBubble.remove();
  }

  /* ---------- animation ---------- */

  private trainTick(now: number, paused: boolean) {
    const cars = this.world.cars;
    const dt = this.lt ? Math.min(.05, (now - this.lt) / 1000) : 0; this.lt = now;
    const hovering = this.hov != null || this.catHov != null;
    const target = (!this.opts.motion || paused || hovering) ? 0 : 64;
    if (this.v == null) this.v = target;
    this.v += (target - this.v) * Math.min(1, dt * 2.4);
    if (target === 0 && this.v < .4) this.v = 0;
    if (this.s == null) this.s = 2 * TRACK.a - 30;
    this.s += this.v * dt;
    const moving = this.v > 0, v = this.v, s = this.s;
    if (moving || !this.placed) {
      cars.forEach((car, idx) => {
        const sc = s - car.off, h2 = car.len * .36;
        const [fx, fy] = trackPt(sc + h2), [bx, by] = trackPt(sc - h2);
        const x = (fx + bx) / 2, y = (fy + by) / 2, th = Math.atan2(fy - by, fx - bx);
        car.pose = { x, y, th };
        const bump = moving ? Math.abs(Math.sin(now / 1000 * 30 + car.off)) * .6 * Math.min(1, v / 64) : 0;
        this.setMatrix('car' + idx, new THREE.Matrix4().makeRotationZ(th).setPosition(x, y, bump));
      });
      this.placed = true;
      const lp = cars[0].pose!;
      let ang = Math.atan2(lp.y - CAT_POS[1], lp.x - CAT_POS[0]) * 180 / Math.PI - 55;
      ang = ((ang + 540) % 360) - 180;
      const tgt = Math.abs(ang) > 110 ? 0 : Math.max(-45, Math.min(45, ang));
      this.catAng = this.catAng == null ? tgt : this.catAng + (tgt - this.catAng) * .05;
      this.setMatrix('catHead', chain(T(1, 0, 7), RZ(+this.catAng.toFixed(2))));
    }
    const hv = this.hov;
    if (hv && this.tag.style.display !== 'none' && this.world.crateLoc[hv]) {
      const p = this.world.crateLoc[hv], q = p.car.pose;
      if (q) this.place(this.tag, q.x + p.lx * Math.cos(q.th), q.y + p.lx * Math.sin(q.th), 16 + 19 + 30 + 16 + 34);
    }
    const q = cars[0].pose;
    if (q && this.honkUntil && now < this.honkUntil) {
      this.place(this.locoBubble, q.x, q.y, 16 + 96);
      this.css(this.locoBubble, 'opacity', String(this.honkAnim?.at(now)?.[0] ?? 0));
    } else if (this.locoBubble.style.display !== 'none') this.locoBubble.style.display = 'none';
  }

  private updateCrates(now: number) {
    for (const ab of this.world.crateKeys) {
      const tr = this.crateZ[ab];
      let z = tr.value(now), sx = 1, sz = 1;
      const anim = this.crateAnim[ab];
      if (anim) {
        const vals = anim.at(now);
        if (vals) [z, sx, sz] = vals;
        else if (anim.done(now)) this.crateAnim[ab] = undefined;
      }
      this.refs['crate_' + ab].visible = this.dropped && tr.started(now);
      this.setMatrix('crate_' + ab, around([this.world.crateOrigin[ab], 0, 0], chain(T(0, 0, z), S(sx, sx, sz))));
    }
  }

  private updateLoco(now: number) {
    for (let j = 0; j < 3; j++) {
      const vals = this.opts.motion ? cssKeyframes(PUFF, this.clock, 2400, j * 800, EASE_OUT) : null;
      const g = this.refs['puff' + j];
      g.visible = !!vals && vals[3] > 0;
      if (vals && g.visible) this.setMatrix('puff' + j, chain(T(vals[0], vals[1], vals[2]), S(vals[3], vals[3], vals[3])));
    }
    for (let j = 0; j < 5; j++) {
      const vals = this.bursts[j]?.at(now) ?? null;
      const g = this.refs['burst' + j];
      g.visible = !!vals && vals[3] > 0;
      if (vals && g.visible) this.setMatrix('burst' + j, chain(T(vals[0], vals[1], vals[2]), S(vals[3], vals[3], vals[3])));
    }
  }

  private updateCat(now: number) {
    const tail = this.opts.motion ? cssKeyframes(TAIL, this.clock, 2400, 0, EASE_IN_OUT) : null;
    this.setMatrix('catTail', tail ? around([-10.2, 0, 10], chain(RX(tail[0]), RY(tail[1]))) : new THREE.Matrix4());
    const j = this.catJump?.at(now);
    this.setMatrix('catJump', j ? chain(T(0, 0, j[0]), S(j[1], j[1], j[2])) : new THREE.Matrix4());
    if (this.catBubbleUntil && now >= this.catBubbleUntil) { this.catBubble.style.display = 'none'; this.catBubbleUntil = 0; }
  }

  /* ---------- pointer (replaces the DOM hit boxes) ---------- */

  private onMove = (e: PointerEvent) => { this.client = [e.clientX, e.clientY]; this.setHit(this.pick()); };
  private onLeave = () => { this.client = null; this.setHit(null); };
  private onClick = (e: MouseEvent) => {
    this.client = [e.clientX, e.clientY];
    const hit = this.pick();
    if (hit === 'loco') this.honk();
    else if (hit === 'cat') this.catClick();
    else if (hit?.startsWith('crate:')) this.opts.onPick(hit.slice(6));
  };

  /** Front-most thing under the pointer (like the browser's hit testing did). */
  private pick(): string | null {
    if (!this.client) return null;
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((this.client[0] - r.left) / r.width) * 2 - 1, -(((this.client[1] - r.top) / r.height) * 2 - 1));
    this.scene.updateMatrixWorld();
    this.raycaster.setFromCamera(ndc, this.camera);
    for (const h of this.raycaster.intersectObjects(this.pickables, false)) {
      let o: THREE.Object3D | null = h.object, shown = true;
      while (o) { if (!o.visible) { shown = false; break; } o = o.parent; }
      if (shown) return (h.object.userData.hit as string | undefined) ?? null;
    }
    return null;
  }

  private setHit(hit: string | null) {
    if (hit === this.hoverHit) return;
    const prev = this.hoverHit;
    this.hoverHit = hit;
    this.canvas.style.cursor = hit ? 'pointer' : '';
    if (prev?.startsWith('crate:')) this.opts.onLeave(prev.slice(6));
    if (hit?.startsWith('crate:')) this.opts.onEnter(hit.slice(6));
  }
}

/** Point at curvilinear abscissa s on the stadium track. */
function trackPt(s: number): [number, number] {
  const { cx0, cy0, a, r, P } = TRACK; s = ((s % P) + P) % P;
  if (s < 2 * a) return [cx0 - a + s, cy0 + r];
  s -= 2 * a; if (s < Math.PI * r) { const f = Math.PI / 2 - s / r; return [cx0 + a + r * Math.cos(f), cy0 + r * Math.sin(f)]; }
  s -= Math.PI * r; if (s < 2 * a) return [cx0 + a - s, cy0 - r];
  s -= 2 * a; const f = -Math.PI / 2 - s / r; return [cx0 - a + r * Math.cos(f), cy0 + r * Math.sin(f)];
}

