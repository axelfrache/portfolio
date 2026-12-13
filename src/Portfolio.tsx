import { Component, createElement as h, type CSSProperties, type ReactNode } from 'react';
import { Hov } from './Hov.tsx';
import { Arrow } from './Arrow.tsx';
import { DARK, INVENTORY, LAB, LIGHT, PROJECTS, STAGES, STUDIES, logoUrl, iconUrl, type LabId } from './data.ts';
import { DICTIONARIES, type Locale, type Messages } from './i18n/context.ts';
import { ease2, shade } from './util.ts';
import { COL, EYEBROW, H2, HEAD_ROW, HOVER_BG, LEAD, LINE, PX_SQ, SCENE_BOX, TAG, TAP, UNSET, WRAP, icon, sectionPad, tapTarget } from './styles.ts';
import { SectionHead } from './SectionHead.tsx';
import { watchOffscreen } from './offscreen.ts';
import type { TrainScene } from './train/TrainScene.ts';
import { Marquee } from './sections/Marquee.tsx';
import { Pipeline } from './sections/Pipeline.tsx';
import { Parcours } from './sections/Parcours.tsx';
import { Projects } from './sections/Projects.tsx';
import { Contact } from './sections/Contact.tsx';

const INK = '#1d1b18';
const GRID = 'repeating-linear-gradient(0deg,rgba(var(--ln,255,255,255),.045) 0 1px,transparent 1px 20px),repeating-linear-gradient(90deg,rgba(var(--ln,255,255,255),.045) 0 1px,transparent 1px 20px),#2b2e34';

/**
 * Style shared by every face of the iso boxes. All faces are oriented outward
 * (the south, east and bottom ones get a `scaleZ(-1)`, which moves no pixel on a
 * flat element but flips its normal), so faces turned away from the camera can be
 * culled. This halves the planes the compositor has to sort and draw each frame.
 */
const FACE: CSSProperties = { backfaceVisibility: 'hidden' };

/** Writes an inline style only when its value changed, so still frames invalidate nothing. */
const written = new WeakMap<HTMLElement, Record<string, string>>();
function set(el: HTMLElement | undefined, prop: string, value: string) {
  if (!el) return;
  let cache = written.get(el);
  if (!cache) written.set(el, cache = {});
  if (cache[prop] === value) return;
  cache[prop] = value;
  el.style.setProperty(prop, value);
}

type El = HTMLDivElement;
type Kids = ReactNode;
interface FaceOpts {
  top?: string; south?: string; east?: string; north?: string; west?: string;
  label?: Kids; eastKids?: Kids; northKids?: Kids; westKids?: Kids; topKids?: Kids;
  all?: boolean; frame?: boolean; cargo?: boolean;
}
interface PartNodes { o?: El; t?: El; s?: El; e?: El }
interface TruckPart { x: number; w: number; n: PartNodes; cargo: boolean }
type Seg = { t0: number; t1: number; k: 'wait' | 'turn' | 'hop' | 'land'; x?: number; y?: number; a?: number; a0?: number; a1?: number; x0?: number; y0?: number; x1?: number; y1?: number };
type PathOp = ['wait', number] | ['turn', number, number] | ['hop', number, number, number];

interface Props {
  motion?: boolean; autoTour?: boolean;
  /** phone layout / finger input / real hover (see media.ts) */
  mobile?: boolean; touch?: boolean; canHover?: boolean;
  /** current language (see src/i18n) */
  t?: Messages; locale?: Locale; setLocale?: (l: Locale) => void;
}
interface State {
  scale: number; sScale?: number; lScale?: number;
  hov: string | null; sel?: string; paused?: boolean; theme?: 'light' | 'dark'; labHov?: LabId | null;
}

/**
 * Page shell + the three isometric scenes (hero site, stack train, homelab), which
 * are driven imperatively. The other sections are memoized components that own
 * their own state, so scene interactions never re-render them.
 */
export default class Portfolio extends Component<Props, State> {
  state: State = { scale: 1, hov: null };

  get motion() { return this.props.motion ?? true; }
  get t() { return this.props.t ?? DICTIONARIES.en; }

  _n: Record<string, El> = {};
  _tparts: TruckPart[] = [];
  _cabN: PartNodes = {};
  _ro?: ResizeObserver; _sro?: ResizeObserver; _lro?: ResizeObserver; _io?: IntersectionObserver;
  _raf = 0; _scrollRaf = 0; _kick = 0; _dropFallback = 0; _hovT = 0;
  _anchor?: (e: MouseEvent) => void;
  _still = false; _cycle = 0;
  _paths?: { b: Seg[] };
  _world?: ReactNode; _lworld?: ReactNode;
  // which JS-driven scenes are on screen (the rAF loop only runs while one is)
  _vis = { hero: false, stack: false };
  _unwatch: (() => void)[] = [];
  // stack/train
  _train?: TrainScene; _trainStage?: HTMLDivElement; _wantDrop = false;

  sceneRef = (el: El | null) => {
    if (!el || this._ro) return;
    this._ro = new ResizeObserver(([e]) => this.setState({ scale: Math.min(1, e.contentRect.width / 600) }));
    this._ro.observe(el);
    this.watch(el, 'hero');
  };

  /** Pauses a scene (CSS animations, rendering, and its part of the rAF loop) while offscreen. */
  watch(el: Element, key: 'hero' | 'stack' | 'lab') {
    this._unwatch.push(watchOffscreen(el, visible => {
      if (key === 'lab') return;
      this._vis[key] = visible;
      if (key === 'stack' && !visible) this._train?.suspend(); // resume without a time jump
      if (visible) this.startLoop();
    }));
  }
  startLoop() { if (!this._raf) this._raf = requestAnimationFrame(this.tick); }
  tick = (now: number) => {
    const { hero, stack } = this._vis;
    if (!hero && !stack) { this._raf = 0; return; }
    this._raf = requestAnimationFrame(this.tick);
    if (stack) this._train?.frame(now, !!this.state.paused);
    if (!hero) return;
    const motion = this.motion;
    if (!motion && this._still) return;
    this._still = !motion;
    this._cycle = motion ? Math.floor(now / 15600) : 0;
    this.animateHero(motion ? (now % 15600) / 1500 : 6.6);
  };

  componentDidMount() {
    this._anchor = e => {
      const a = (e.target as Element).closest?.('a[href^="#"]'); if (!a) return;
      const t = document.getElementById(a.getAttribute('href')!.slice(1)); if (!t) return;
      e.preventDefault();
      const navH = document.querySelector('nav')?.offsetHeight ?? 58; // nav is sticky: land below it
      const y0 = window.scrollY, y1 = Math.max(0, t.getBoundingClientRect().top + y0 - navH - 26), dy = y1 - y0;
      if (!this.motion) { window.scrollTo({ top: y1, behavior: 'instant' }); return; }
      const dur = Math.min(1100, 450 + Math.abs(dy) * .25), t0 = performance.now();
      cancelAnimationFrame(this._scrollRaf);
      const ease = (p: number) => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      const step = (now: number) => { const p = Math.min(1, (now - t0) / dur); window.scrollTo({ top: y0 + dy * ease(p), behavior: 'instant' }); if (p < 1) this._scrollRaf = requestAnimationFrame(step); };
      this._scrollRaf = requestAnimationFrame(step);
    };
    document.addEventListener('click', this._anchor);
    this.animateHero(this.motion ? 3.2 : 6.6);
    this._kick = window.setTimeout(() => this.animateHero(this.motion ? 3.2 : 6.6), 0);
    this.syncBody();
  }
  componentDidUpdate() {
    this.syncBody();
    this._train?.setScale(this.state.sScale ?? 1);
    this._train?.setTheme(this.theme().ln);
    this._train?.setLabels(this.t.stack.train);
  }
  componentWillUnmount() {
    if (this._anchor) document.removeEventListener('click', this._anchor);
    cancelAnimationFrame(this._scrollRaf); cancelAnimationFrame(this._raf); this._raf = 0;
    [this._dropFallback, this._kick, this._hovT].forEach(clearTimeout);
    this._train?.dispose(); this._train = undefined; this._trainStage = undefined;
    this._unwatch.forEach(f => f()); this._unwatch = [];
    this._ro?.disconnect(); this._sro?.disconnect(); this._lro?.disconnect(); this._io?.disconnect();
    this._ro = this._sro = this._lro = undefined; this._io = undefined;
  }

  theme() { return (this.state.theme ?? 'dark') === 'light' ? LIGHT : DARK; }
  syncBody() { document.body.style.background = this.theme().bg; }

  /* ================= hero: construction site ================= */

  mkPath(x: number, y: number, a: number, ops: PathOp[]): Seg[] {
    const segs: Seg[] = []; let t = 0;
    const push = (d: number, o: Omit<Seg, 't0' | 't1'>) => { segs.push({ t0: t, t1: t + d, ...o }); t += d; };
    ops.forEach(op => {
      if (op[0] === 'wait') push(op[1], { k: 'wait', x, y, a });
      if (op[0] === 'turn') { push(op[2], { k: 'turn', x, y, a0: a, a1: op[1] }); a = op[1]; }
      if (op[0] === 'hop') for (let j = 0; j < op[3]; j++) {
        push(0.36, { k: 'hop', x0: x, y0: y, x1: x + op[1], y1: y + op[2], a }); x += op[1]; y += op[2];
        push(0.17, { k: 'land', x, y, a });
      }
    });
    if (t < 10.4) push(10.4 - t, { k: 'wait', x, y, a });
    return segs;
  }
  evalPath(segs: Seg[], t: number) {
    let sg = segs[segs.length - 1]; for (const q of segs) if (t >= q.t0 && t < q.t1) { sg = q; break; }
    const p = Math.min(1, (t - sg.t0) / (sg.t1 - sg.t0));
    let x = sg.x ?? 0, y = sg.y ?? 0, z = 0, a = sg.a ?? 0, sz = 1, walk = 0;
    if (sg.k === 'turn') { a = sg.a0! + (sg.a1! - sg.a0!) * ease2(p); sz = 1 - .05 * Math.sin(Math.PI * p); }
    if (sg.k === 'hop') { x = sg.x0! + (sg.x1! - sg.x0!) * p; y = sg.y0! + (sg.y1! - sg.y0!) * p; z = 64 * p * (1 - p); sz = 1 + .1 * Math.sin(Math.PI * p); walk = Math.sin(Math.PI * p); }
    if (sg.k === 'land') sz = 1 - .15 * Math.sin(Math.PI * p);
    if (sg.k === 'wait') sz = 1 - .015 * Math.sin(t * 4);
    return { x, y, z, a, sz, walk };
  }

  animateHero(t: number) {
    const R = this._n; if (!R.slew) return;
    const E = ease2;
    const seg = (t0: number, t1: number) => Math.max(0, Math.min(1, (t - t0) / (t1 - t0)));
    const L = (a: number, b: number, p: number) => a + (b - a) * p;
    const show = (el: El | undefined, v: boolean) => { if (el) set(el, 'display', v ? 'block' : 'none'); };
    const cyc = this._cycle || 0;
    const nameOf = (c: number) => PROJECTS[((c % PROJECTS.length) + PROJECTS.length) % PROJECTS.length].name.toLowerCase();
    const setName = (k: string, nm: string) => {
      const el = R[k] as El & { _nm?: string }; if (!el || el._nm === nm) return; el._nm = nm;
      const lines = nm.split(/[-\s]/), longest = Math.max(...lines.map(l => l.length));
      el.innerHTML = lines.join('<br>'); set(el, 'font-size', Math.max(5, Math.min(10, Math.floor(52 / (longest * 0.95)))) + 'px'); set(el, 'line-height', '1.05'); set(el, 'text-align', 'center');
    };
    const HITS = [2.3, 2.9, 3.5, 4.1, 4.7];
    setName('lab_pad', nameOf(t >= HITS[4] ? cyc + 1 : cyc));
    setName('lab_load', nameOf(cyc)); setName('lab_cargo', nameOf(cyc));
    // crane
    const TP = 26.13, RP = 238.4, TB = 65.05, RB = 286.8, HI = 170;
    let th = TP, r = RP, hz = HI, carry = false;
    if (t < .8) hz = L(HI, 56, E(seg(0, .8)));
    else if (t >= .8 && t < 1.1) { hz = 56; carry = t >= .95; }
    else if (t >= 1.1 && t < 2.1) { hz = L(56, HI, E(seg(1.1, 2.1))); carry = true; }
    else if (t >= 2.1 && t < 4.1) { const p = E(seg(2.1, 4.1)); th = L(TP, TB, p); r = L(RP, RB, p); carry = true; }
    else if (t >= 4.1 && t < 5.7) { th = TB; r = RB; hz = L(HI, 68, E(seg(4.1, 5.2))); carry = t < 5.4; }
    else if (t >= 5.7 && t < 6.7) { th = TB; r = RB; hz = L(68, HI, E(seg(5.7, 6.7))); }
    else if (t >= 6.7 && t < 9.2) { const p = E(seg(6.7, 9.2)); th = L(TB, TP, p); r = L(RB, RP, p); }
    set(R.slew, 'transform', 'rotateZ(' + th + 'deg)');
    set(R.trolley, 'transform', 'translate3d(' + r + 'px,0,0)');
    set(R.hook, 'transform', 'translate3d(' + r + 'px,0,' + hz + 'px)');
    set(R.cable, 'transform', 'translate3d(' + r + 'px,0,' + (hz + 6) + 'px)');
    const cn = this._cabN, len = Math.max(1, 250 - hz - 6);
    if (cn.t && cn.s && cn.e) { set(cn.t, 'transform', 'translateZ(' + len + 'px)'); set(cn.s, 'height', len + 'px'); set(cn.e, 'width', len + 'px'); }
    set(R.load, 'transform', 'translate3d(' + (60 + r) + 'px,60px,' + (hz - 28) + 'px) rotateZ(' + (-th) + 'deg)');
    show(R.load, carry);
    // build pad: full container sits from last hit until next pickup
    const st: [string, number][] = [['plate', HITS[0]], ['posts', HITS[1]], ['low', HITS[2]], ['high', HITS[3]]];
    st.forEach(([k, t0]) => { const el = R['pad_' + k]; const v = t >= t0 && t < HITS[4]; show(el, v); if (v) set(el, 'transform', 'scale3d(1,1,' + (.05 + .95 * E(seg(t0, t0 + .18))) + ')'); });
    const full = t >= HITS[4] || t < .95;
    show(R.pad_full, full);
    if (full) set(R.pad_full, 'transform', 'scale3d(1,1,' + (t >= HITS[4] ? .85 + .15 * E(seg(HITS[4], HITS[4] + .2)) : 1) + ')');
    const sp = [[248, 178], [304, 150], [248, 152], [304, 178], [274, 180]];
    let fx: number[] | null = null;
    HITS.forEach((hh, j) => { if (t >= hh && t < hh + .2) { const q = seg(hh, hh + .2); fx = [sp[j][0], sp[j][1], 34 + q * 22 + j * 4, 1.4 - q]; } });
    if (t >= 7.5 && t < 7.7) { const q = seg(7.5, 7.7); fx = [246, 223, 44 + q * 20, 1.6 - q]; }
    show(R.spark, !!fx);
    if (fx) { const f: number[] = fx; set(R.spark, 'transform', 'translate3d(' + f[0] + 'px,' + f[1] + 'px,' + f[2] + 'px) scale3d(' + f[3] + ',' + f[3] + ',' + f[3] + ')'); }
    // truck
    let tx = 0, moving = false;
    if (t >= 1.2 && t < 4.2) { tx = 148 * (1 - Math.pow(1 - seg(1.2, 4.2), 3)); moving = true; }
    else if (t >= 4.2 && t < 7.9) tx = 148;
    else if (t >= 7.9 && t < 9.8) { tx = 148 + 170 * Math.pow(seg(7.9, 9.8), 2); moving = true; }
    else if (t >= 9.8) tx = 318;
    const bump = moving ? Math.abs(Math.sin(t * 38)) * .7 : 0;
    set(R.truck, 'transform', 'translate3d(' + tx + 'px,300px,' + bump + 'px)');
    const cargoOn = t >= 5.4;
    this._tparts.forEach(p => {
      const n = p.n; if (!n.o || !n.t || !n.s || !n.e) return;
      if (p.cargo && !cargoOn) { set(n.o, 'display', 'none'); return; }
      const v0 = Math.max(tx + p.x, 84), v1 = Math.min(tx + p.x + p.w, 316);
      if (v1 - v0 < .5) { set(n.o, 'display', 'none'); return; }
      const w = v1 - v0;
      set(n.o, 'display', 'block'); set(n.o, 'left', (v0 - tx) + 'px'); set(n.o, 'width', w + 'px');
      set(n.t, 'width', w + 'px'); set(n.s, 'width', w + 'px'); set(n.e, 'left', w + 'px');
    });
    // gate
    let ga = 0;
    if (t >= 7.65 && t < 9.9) ga = 80 * E(seg(7.65, 8.2));
    else if (t >= 9.9) ga = 80 * (1 - E(seg(9.9, 10.35)));
    set(R.gate, 'transform', 'rotateX(' + ga + 'deg)');
    const scanning = t >= 8 && t < 9.8;
    set(R.rackScreen, 'background', scanning ? '#4fc3f7' : '#5fd068');
    set(R.rackScreen, 'width', scanning ? (20 + 80 * ((t * 1.4) % 1)) + '%' : '100%');
    // worker
    if (!this._paths) this._paths = {
      b: this.mkPath(214, 154, 0, [['wait', 5.4], ['turn', 90, .3], ['hop', 0, 20, 2], ['turn', 0, .3], ['wait', .84], ['turn', 270, .3], ['hop', 0, -20, 2], ['turn', 360, .3]]),
    };
    const pb = this.evalPath(this._paths.b, t);
    let bR = -15, bL = -25;
    for (const hh of HITS) {
      if (t >= hh - .4 && t < hh + .2) {
        if (t < hh - .12) bR = L(-15, -165, E(seg(hh - .4, hh - .12)));
        else if (t < hh) bR = L(-165, -50, seg(hh - .12, hh));
        else bR = L(-50, -15, E(seg(hh, hh + .2)));
        if (t >= hh && t < hh + .1) pb.sz *= .95;
      }
    }
    if (t < .9) { bR = -165 + 22 * Math.sin(t * 14); bL = -15; }
    if (t >= 7.1 && t < 8.1) {
      if (t < 7.38) bR = L(-15, -170, E(seg(7.1, 7.38)));
      else if (t < 7.5) bR = L(-170, -42, seg(7.38, 7.5));
      else if (t < 7.75) bR = -42;
      else bR = L(-42, -15, E(seg(7.75, 8.1)));
      if (t >= 7.5 && t < 7.6) pb.sz *= .94;
    }
    if (pb.walk) { bR += 25 * pb.walk; bL -= 25 * pb.walk; }
    if (R.btn) set(R.btn, 'transform', 'translateZ(' + (t >= 7.5 && t < 7.8 ? -4 : 0) + 'px)');
    if (R.btnGlow) set(R.btnGlow, 'opacity', String((t >= 7.5 && t < 9.8) ? 1 : (.25 + .35 * (0.5 + 0.5 * Math.sin(t * 6)))));
    const w = R.broot; if (!w) return;
    const sx = 1 / Math.sqrt(pb.sz);
    set(w, 'transform', 'translate3d(' + pb.x + 'px,' + pb.y + 'px,' + pb.z + 'px) rotateZ(' + pb.a + 'deg) scale3d(' + sx + ',' + sx + ',' + pb.sz + ')');
    set(R.barmR, 'transform', 'rotateY(' + bR + 'deg)');
    set(R.barmL, 'transform', 'rotateY(' + bL + 'deg)');
    const cx = pb.x + 7, cy = pb.y + 11, k2 = 1 - pb.z / 50;
    set(R.bshadow, 'transform', 'translate3d(' + (cx - 13) + 'px,' + (cy - 13) + 'px,24.6px) scale(' + k2 + ')');
    const say = this.t.hero.bubbles;
    const bubble: [string, number] | null = t >= .05 && t < 1.0 ? [say[0], .05] : t >= 3.0 && t < 3.9 ? [say[1], 3.0] : t >= 7.55 && t < 8.5 ? [say[2], 7.55] : null;
    const bb = R.bbubble;
    if (bubble) {
      if (bb.textContent !== bubble[0]) bb.textContent = bubble[0];
      set(bb, 'display', 'block');
      set(bb, 'transform', 'translate3d(' + cx + 'px,' + cy + 'px,' + (pb.z + 118 + 3 * Math.sin(t * 5)) + 'px) rotateZ(-45deg) rotateX(-60deg) translate(-50%,-100%) scale(' + Math.min(1, (t - bubble[1]) / .15) + ')');
    } else set(bb, 'display', 'none');
  }

  buildWorld() {
    const A = (v: string) => (this.motion ? v : 'none');
    let i = 0;
    const ref = (k: string) => (el: El | null) => { if (el) this._n[k] = el; };
    const lbl = (txt: string, col = '#fff', size = 11, rk?: string) => h('div', { ref: rk ? ref(rk) : undefined, style: { transform: 'scaleY(-1)', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Silkscreen'", fontSize: size, color: col, whiteSpace: 'nowrap' } }, txt);
    const nref = (n: PartNodes | undefined, f: keyof PartNodes) => n && ((el: El | null) => { if (el) n[f] = el; });
    const faces = (w: number, d: number, ht: number, c: string, o: FaceOpts, n?: PartNodes) => [
      h('div', { key: 't', ref: nref(n, 't'), style: { ...FACE, position: 'absolute', left: 0, top: 0, width: w, height: d, background: o.top || c, transform: 'translateZ(' + ht + 'px)' } }),
      h('div', { key: 's', ref: nref(n, 's'), style: { ...FACE, position: 'absolute', left: 0, top: d, width: w, height: ht, background: o.south || shade(c, 0.8), transformOrigin: '0 0', transform: 'rotateX(90deg) scaleZ(-1)', overflow: 'hidden' } }, o.label || null),
      h('div', { key: 'e', ref: nref(n, 'e'), style: { ...FACE, position: 'absolute', left: w, top: 0, width: ht, height: d, background: o.east || shade(c, 0.62), transformOrigin: '0 0', transform: 'rotateY(-90deg) scaleZ(-1)', overflow: 'hidden' } }, o.eastKids || null),
      o.all ? h('div', { key: 'n', style: { ...FACE, position: 'absolute', left: 0, top: 0, width: w, height: ht, background: o.north || shade(c, 0.7), transformOrigin: '0 0', transform: 'rotateX(90deg)' } }) : null,
      o.all ? h('div', { key: 'w', style: { ...FACE, position: 'absolute', left: 0, top: 0, width: ht, height: d, background: o.west || shade(c, 0.7), transformOrigin: '0 0', transform: 'rotateY(-90deg)' } }) : null,
    ];
    const B = (x: number, y: number, z: number, w: number, d: number, ht: number, c: string, o: FaceOpts = {}) => h('div', { key: 'b' + i++, style: { position: 'absolute', left: x, top: y, width: w, height: d, transformStyle: 'preserve-3d', transform: 'translateZ(' + z + 'px)' } }, faces(w, d, ht, c, o));
    const TBx = (x: number, y: number, z: number, w: number, d: number, ht: number, c: string, o: FaceOpts = {}) => { const p: TruckPart = { x, w, n: {}, cargo: !!o.cargo }; this._tparts.push(p); return h('div', { key: 'tb' + i++, ref: (el: El | null) => { if (el) p.n.o = el; }, style: { position: 'absolute', left: x, top: y, width: w, height: d, display: 'none', transformStyle: 'preserve-3d', transform: 'translateZ(' + z + 'px)' } }, faces(w, d, ht, c, o, p.n)); };
    const W = (k: string | null, kids: Kids[], st: CSSProperties = {}) => h('div', { key: 'w' + i++, ref: k ? ref(k) : undefined, style: { position: 'absolute', left: 0, top: 0, width: 0, height: 0, transformStyle: 'preserve-3d', ...st } }, kids);
    const Z = 24, k: Kids[] = [];
    k.push(B(0, 0, 0, 400, 400, 16, '#5a4632', { south: 'linear-gradient(180deg,#4a3828,#6b5440)', east: 'linear-gradient(90deg,#3a2c20,#55432f)' }));
    k.push(B(0, 0, 16, 400, 400, 8, '#2b2e34', { top: GRID }));
    k.push(B(0, 280, Z, 400, 80, 1, '#1c1d21'));
    for (let x = 96; x < 300; x += 50) k.push(B(x, 318, Z + 1, 24, 4, 1, '#f5c518'));
    k.push(B(86, 274, Z, 228, 6, 3, '#5d6068'));
    k.push(B(86, 360, Z, 228, 6, 3, '#5d6068'));
    k.push(B(86, 366, Z, 228, 34, 5, '#2f6b35', { top: '#357a3c' }));
    const mouth = [h('div', { key: 'hz', style: { position: 'absolute', left: 0, top: 4, width: 56, height: 92, background: 'repeating-linear-gradient(45deg,#f5c518 0 6px,#1d1b18 6px 12px)' } }), h('div', { key: 'op', style: { position: 'absolute', left: 0, top: 10, width: 50, height: 80, background: 'linear-gradient(90deg,#050506,#0d0e10)' } })];
    k.push(B(0, 270, Z, 86, 100, 64, '#4a4d55', { eastKids: mouth, label: lbl('build', '#f5c518', 12), top: 'linear-gradient(0deg,#4a4d55 0 92%,#f5c518 92%)' }));
    k.push(B(314, 270, Z, 86, 100, 64, '#4a4d55', { label: lbl('prod', '#5fd068', 12), top: 'linear-gradient(0deg,#4a4d55 0 92%,#5fd068 92%)' }));
    k.push(B(326, 290, Z + 64, 10, 10, 6, '#5fd068'));
    k.push(B(0, 110, Z, 58, 120, 8, '#2f6b35', { top: '#357a3c' }));
    k.push(B(0, 150, Z + 8, 36, 70, 8, '#357a3c', { top: '#3f8a45' }));
    const tree = (x: number, y: number, s = 1, z0 = Z) => { k.push(B(x + 10, y + 10, z0, 10, 10, 18, '#8b5a2b')); k.push(B(x, y, z0 + 18, 30, 30, 26 * s, '#4caf50')); k.push(B(x + 6, y + 6, z0 + 18 + 26 * s, 18, 18, 12, '#6cc35d')); };
    tree(26, 112, 1.1, Z + 8); tree(356, 222); tree(246, 368, .8, Z + 5);
    k.push(B(100, 24, Z, 74, 32, 30, '#ff6a2b', { label: lbl('web') }));
    k.push(B(100, 56, Z, 74, 32, 30, '#2bc4b1', { label: lbl('db', INK) }));
    k.push(B(104, 30, Z + 30, 68, 30, 28, '#4f86f0', { label: lbl('api') }));
    k.push(B(296, 28, Z, 66, 74, 6, '#45484f'));
    const leds = h('div', { style: { transform: 'scaleY(-1)', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 6, padding: '0 7px' } }, [
      h('div', { key: 'scr', style: { height: 6, background: '#141518', padding: 1 } }, h('div', { ref: ref('rackScreen'), style: { height: '100%', width: '100%', background: '#5fd068' } })),
      ...[0, 1, 2, 3, 4].map(r => h('div', { key: r, style: { display: 'flex', gap: 4, alignItems: 'center', height: 8, background: '#141518', padding: '0 3px' } },
        h('span', { style: { width: 4, height: 4, background: r === 3 ? '#ff6a2b' : '#5fd068', animation: A('blink ' + (1 + r * 0.37) + 's steps(2) infinite') } }),
        h('span', { style: { width: 4, height: 4, background: '#5fd068', animation: A('blink ' + (1.6 + r * 0.21) + 's steps(2) infinite') } }),
        h('span', { style: { flex: 1, height: 2, background: '#3a3d45' } })))]);
    k.push(B(306, 36, Z + 6, 46, 44, 92, '#3a3d45', { label: leds }));
    [110, 134].forEach(x => { k.push(B(x, 260, Z, 12, 12, 18, '#ff6a2b')); k.push(B(x - .5, 259.5, Z + 7, 13, 13, 4, '#ffffff')); });
    k.push(B(150, 200, Z, 30, 24, 4, '#a0763f'));
    k.push(B(152, 202, Z + 4, 26, 20, 4, '#3f72d8')); k.push(B(152, 202, Z + 8, 26, 20, 4, '#4f86f0'));
    k.push(B(236, 214, Z, 24, 22, 12, '#3a3d45', { top: 'repeating-linear-gradient(45deg,#f5c518 0 4px,#1d1b18 4px 8px)', south: 'linear-gradient(180deg,#f5c518 0 3px,#3a3d45 3px)', east: 'linear-gradient(90deg,#f5c518 0 3px,#2b2d33 3px)' }));
    k.push(B(239.5, 217.5, Z + 12, 17, 15, 2, '#1d1b18'));
    k.push(W('btn', [B(241, 219, Z + 14, 14, 12, 6, '#e53935', { top: 'radial-gradient(circle at 40% 40%,#ff8a80 0 25%,#ff3d33 26%)', south: '#b71c1c', east: '#8e1414' })]));
    k.push(W('btnGlow', [B(236, 214, Z + 12.2, 24, 22, .5, 'rgba(255,61,51,.0)', { top: 'radial-gradient(closest-side,rgba(255,80,70,.55),transparent)' })]));
    k.push(B(240, 140, Z, 68, 50, 4, '#5d6068', { top: 'repeating-linear-gradient(90deg,#5d6068 0 16px,#565961 16px 17px)' }));
    const PO: CSSProperties = { transformOrigin: '274px 165px 31px', display: 'none' };
    k.push(W('pad_plate', [B(244, 150, 28, 60, 30, 3, '#3a3d45')], { ...PO, transformOrigin: '274px 165px 28px' }));
    k.push(W('pad_posts', [[244, 150], [300, 150], [244, 176], [300, 176]].map(([x, y]) => B(x, y, 31, 4, 4, 25, '#2f5fb8')), PO));
    k.push(W('pad_low', [B(248, 154, 31, 52, 22, 12, '#4f86f0')], PO));
    k.push(W('pad_high', [B(248, 154, 43, 52, 22, 13, '#4f86f0')], { ...PO, transformOrigin: '274px 165px 43px' }));
    k.push(W('pad_full', [B(244, 150, 28, 60, 30, 28, '#4f86f0', { label: lbl('', '#fff', 10, 'lab_pad') })], { ...PO, transformOrigin: '274px 165px 28px' }));
    k.push(W('spark', [B(0, 0, 0, 4, 4, 4, '#ffe066', { top: '#fff6c2' })], { display: 'none' }));
    k.push(B(298, 262, Z, 10, 10, 26, '#f5c518', { south: 'repeating-linear-gradient(180deg,#f5c518 0 5px,#1d1b18 5px 10px)' }));
    const stripes = 'repeating-linear-gradient(0deg,#e53935 0 10px,#ecebe6 10px 20px)';
    k.push(W('gate', [B(302, 272, 44, 4, 80, 4, '#ecebe6', { top: stripes, east: stripes })], { transformOrigin: '304px 272px 46px' }));
    k.push(B(40, 40, Z, 40, 40, 8, '#4a4c52'));
    k.push(B(50, 50, Z + 8, 20, 20, 224, '#f5c518', { south: 'repeating-linear-gradient(0deg,#d9a90c 0 3px,#f5c518 3px 18px)', east: 'repeating-linear-gradient(0deg,#b88d06 0 3px,#cfa20f 3px 18px)' }));
    k.push(W('slew', [
      B(44, 44, 232, 32, 32, 20, '#f5c518', { south: 'linear-gradient(180deg,#e0b210 0 30%,#bfe6ff 30% 70%,#e0b210 70%)' }),
      B(54, 54, 266, 12, 12, 22, '#f5c518'),
      B(20, 52, 256, 340, 16, 10, '#f5c518', { south: 'repeating-linear-gradient(90deg,#e0b210 0 2px,#f5c518 2px 20px)' }),
      B(22, 48, 238, 30, 24, 18, '#6a6c72'),
      W('trolley', [B(51, 51, 250, 18, 18, 6, '#4a4c52')]),
      W('cable', [h('div', { key: 'cab', style: { position: 'absolute', left: 59, top: 59, width: 2, height: 2, transformStyle: 'preserve-3d' } }, faces(2, 2, 1, '#9a9a9a', { south: '#8a8a8a', east: '#6a6a6a' }, this._cabN))]),
      W('hook', [B(56, 56, 0, 8, 8, 6, '#3a3d45', { top: '#f5c518' })]),
      W('load', [B(-30, -15, 0, 60, 30, 28, '#4f86f0', { label: lbl('', '#fff', 10, 'lab_load') })], { display: 'none' }),
    ], { transformOrigin: '60px 60px' }));
    k.push(W('truck', [
      ...[6, 40, 70].flatMap(x => [TBx(x, -2, Z + 1, 12, 6, 11, '#111'), TBx(x, 36, Z + 1, 12, 6, 11, '#111')]),
      TBx(0, 0, Z + 8, 64, 40, 8, '#555'),
      TBx(2, 5, 40, 60, 30, 28, '#4f86f0', { cargo: true, label: lbl('', '#fff', 10, 'lab_cargo') }),
      TBx(66, 0, Z + 8, 26, 40, 30, '#ff6a2b', { east: 'linear-gradient(90deg,#c4521f 0 50%,#bfe6ff 50% 82%,#c4521f 82%)' }),
      TBx(72, 8, Z + 38, 10, 24, 3, '#f5c518'),
    ]));
    const worker = (id: string, vest: string, extra: { hammer?: boolean }) => {
      const skin = '#f1c7a0', jean = '#3a4a6e', P = { all: true };
      const vS = 'linear-gradient(180deg,' + shade(vest, .8) + ' 0 40%,#e8f05a 40% 58%,' + shade(vest, .8) + ' 58%)';
      const vE = 'linear-gradient(90deg,' + shade(vest, .62) + ' 0 40%,#d7de4a 40% 58%,' + shade(vest, .62) + ' 58%)';
      const eyes = [4, 11].map(tp => h('span', { key: tp, style: { position: 'absolute', left: 6, top: tp, width: 3, height: 3, background: '#1d1b18' } }));
      k.push(h('div', { key: id + 'sh', ref: ref(id + 'shadow'), style: { position: 'absolute', left: 0, top: 0, width: 26, height: 26, background: 'rgba(0,0,0,.32)' } }));
      k.push(h('div', { key: id + 'bb', ref: ref(id + 'bubble'), style: { position: 'absolute', left: 0, top: 0, display: 'none', transformOrigin: '0 0', fontFamily: "'Silkscreen'", fontSize: 11, padding: '3px 6px', background: '#ecebe6', color: '#0d0e10', whiteSpace: 'nowrap', boxShadow: '0 2px 0 #0d0e10' } }));
      k.push(W(id + 'root', [W(null, [
        B(1, 2, Z + 1, 10, 8, 4, '#2b2b2b', P), B(1, 14, Z + 1, 10, 8, 4, '#2b2b2b', P),
        B(2, 3, Z + 5, 8, 7, 10, jean, P), B(2, 14, Z + 5, 8, 7, 10, jean, P),
        B(0, 1, Z + 15, 12, 22, 16, vest, { all: true, south: vS, north: vS, east: vE, west: vE }),
        B(-1, 3, Z + 31, 14, 18, 14, skin, { all: true, eastKids: eyes, west: '#5a3a22', north: 'linear-gradient(90deg,#5a3a22 0 30%,#d9ae88 30%)', south: 'linear-gradient(90deg,#5a3a22 0 30%,#e3b892 30%)' }),
        B(-2, 2, Z + 45, 16, 20, 5, '#f5c518', P), B(14, 2, Z + 45, 5, 20, 2, '#e0b210', P), B(1, 5, Z + 50, 10, 14, 3, '#ffd83d', P),
        W(id + 'armR', [B(2, 23, Z + 17, 8, 5, 13, vest, P), B(3, 23, Z + 13, 6, 5, 4, skin, P), ...(extra.hammer ? [W('bhammer', [B(5, 24, Z + 3, 2, 3, 11, '#8b5a2b', P), B(1, 22.5, Z + 1, 10, 6, 4, '#9aa0a8', P)])] : [])], { transformOrigin: '6px 25.5px 54px' }),
        W(id + 'armL', [B(2, -4, Z + 17, 8, 5, 13, vest, P), B(3, -4, Z + 13, 6, 5, 4, skin, P)], { transformOrigin: '6px -1.5px 54px' }),
      ], { transformOrigin: '7px 11px 0', transform: 'translateZ(-12px) scale3d(1.5,1.5,1.5)' })], { transformOrigin: '7px 11px 25px' }));
    };
    worker('b', '#ff6a2b', { hammer: true });
    return h('div', { style: { position: 'absolute', left: 100, top: 160, width: 400, height: 400, transformStyle: 'preserve-3d', transform: 'rotateX(60deg) rotateZ(45deg)' } }, k);
  }

  buildScene() {
    if (!this._world) this._world = this.buildWorld();
    const s = this.state.scale;
    return h('div', { style: { position: 'relative', width: '100%', height: 560 * s } },
      h('div', { style: { position: 'absolute', left: 0, top: 0, width: 600, height: 560, transform: 'scale(' + s + ')', transformOrigin: '0 0' } }, this._world));
  }

  /* ================= stack: train (WebGL, see src/train) ================= */

  stackRef = (el: El | null) => {
    if (!el || this._sro) return;
    this._sro = new ResizeObserver(([e]) => this.setState({ sScale: Math.min(1.15, e.contentRect.width / 920) }));
    this._sro.observe(el);
    this.watch(el, 'stack');
    this._io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) this.dropCrates(); }, { threshold: .3 });
    this._io.observe(el);
    this._dropFallback = window.setTimeout(() => this.dropCrates(), 6000);
  };
  /** Mount point of the WebGL train. The scene (three.js, lazy-loaded) is created once the page is idle. */
  trainStageRef = (el: HTMLDivElement | null) => {
    if (!el || this._trainStage) return;
    this._trainStage = el;
    const start = () => {
      import('./train/TrainScene.ts')
        .then(({ TrainScene }) => TrainScene.create(el, {
          motion: this.motion,
          ln: this.theme().ln,
          labels: this.t.stack.train,
          onEnter: ab => this.hovIn(ab),
          onLeave: ab => this.hovOut(ab),
          onPick: ab => this.bump(ab),
        }))
        .then(scene => {
          if (!this._trainStage) { scene.dispose(); return; } // unmounted meanwhile
          this._train = scene;
          scene.setScale(this.state.sScale ?? 1);
          if (this._wantDrop) scene.drop();
          this.startLoop();
        })
        .catch(err => console.error('train scene unavailable', err));
    };
    if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 1500 }); else setTimeout(start, 200);
  };
  dropCrates() {
    if (this._wantDrop) return;
    this._wantDrop = true;
    this._io?.disconnect();
    this._train?.drop();
  }
  catIn(ci: number) { this._train?.catIn(ci); }
  catOut(ci: number) { this._train?.catOut(ci); }
  bump(ab: string) {
    if (this.state.sel !== ab) this.setState({ sel: ab });
    this._train?.bump(ab);
  }
  hovIn = (key: string) => { clearTimeout(this._hovT); this.setHov(key); };
  hovOut = (key: string) => { clearTimeout(this._hovT); this._hovT = window.setTimeout(() => { if (this.state.hov === key) this.setHov(null); }, 90); };
  setHov = (key: string | null) => {
    this._train?.setHover(key);
    if (this.state.hov !== key) this.setState({ hov: key });
  };

  buildStackScene() {
    const s = this.state.sScale ?? 1;
    return (
      <div style={{ position: 'relative', width: '100%', height: 480 * s }}>
        <div ref={this.trainStageRef} role="img" aria-label={this.t.stack.sceneLabel} style={{ position: 'absolute', left: '50%', top: 0, width: 920, height: 480, marginLeft: -460 * s, transform: 'scale(' + s + ')', transformOrigin: '0 0' }} />
      </div>
    );
  }

  /* ================= homelab ================= */

  labRef = (el: El | null) => {
    if (!el || this._lro) return;
    this._lro = new ResizeObserver(([e]) => this.setState({ lScale: Math.min(1.35, e.contentRect.width / 720) }));
    this._lro.observe(el);
    this.watch(el, 'lab');
  };
  hlZone(id: LabId | null) {
    (['cluster', 'gitops', 'virt', 'obs'] as const).forEach(k => { const el = this._n['lab_' + k]; if (!el) return; el.style.transitionDelay = '0s'; el.style.transform = 'none'; el.style.opacity = ''; });
    if (this.state.labHov !== id) this.setState({ labHov: id });
  }
  jumpEl(el: El | undefined, ht = 14, d = 520, delay = 0) { el?.animate?.([{ transform: 'translateZ(0px)' }, { transform: 'translateZ(' + ht + 'px)', offset: .4 }, { transform: 'translateZ(0px)', offset: .75 }, { transform: 'translateZ(2px)', offset: .87 }, { transform: 'translateZ(0px)' }], { duration: d, delay, easing: 'ease-out' }); }
  flashScr(j: number, col: string, delay = 0, dur = 700) { this._n['rackScr' + j]?.animate?.([{ background: col }, { background: col, offset: .8 }, { background: '#5fd068' }], { duration: dur, delay }); }
  rackClick(j: number) { this.jumpEl(this._n['rack' + j], 12); this.flashScr(j, '#ff6a2b', 0, 1000); }
  deploy() {
    [0, 1, 2, 3].forEach(j => this._n['gpk' + j]?.animate?.([{ transform: 'translate3d(0,0,0) scale3d(0,0,0)' }, { transform: 'translate3d(8px,0,0) scale3d(1,1,1)', offset: .1 }, { transform: 'translate3d(88px,0,0) scale3d(1,1,1)', offset: .9 }, { transform: 'translate3d(96px,0,0) scale3d(0,0,0)' }], { duration: 650, delay: j * 120, easing: 'linear' }));
    [0, 1, 2, 3, 4].forEach(j => { const d = 800 + j * 130; this.flashScr(j, '#4fc3f7', d, 800); this.jumpEl(this._n['rack' + j], 8, 420, d); });
  }
  alertObs() {
    this._n.mastLight?.animate?.([{ transform: 'scale3d(1,1,1)' }, { transform: 'scale3d(1.6,1.6,1.6)' }, { transform: 'scale3d(1,1,1)' }], { duration: 300, iterations: 5 });
    this.jumpEl(this._n.obsBoard, 6, 400); this.flashScr(2, '#e53935', 0, 1600);
  }
  vmClick(id: 'nas' | 'dev') { this.jumpEl(this._n['vm_' + id], 16); }

  buildLabWorld() {
    let i = 0;
    const ref = (k: string) => (el: El | null) => { if (el) this._n[k] = el; };
    const A = (v: string) => this.motion ? v : 'none';
    const B = (x: number, y: number, z: number, w: number, d: number, ht: number, c: string, o: FaceOpts = {}) => h('div', { key: 'l' + i++, style: { position: 'absolute', left: x, top: y, width: w, height: d, transformStyle: 'preserve-3d', transform: 'translateZ(' + z + 'px)' } }, [
      h('div', { key: 't', style: { ...FACE, position: 'absolute', left: 0, top: 0, width: w, height: d, background: o.top || c, transform: 'translateZ(' + ht + 'px)', overflow: 'hidden' } }, o.topKids || null),
      h('div', { key: 's', style: { ...FACE, position: 'absolute', left: 0, top: d, width: w, height: ht, background: o.south || shade(c, 0.8), transformOrigin: '0 0', transform: 'rotateX(90deg) scaleZ(-1)', overflow: 'hidden' } }, o.label || null),
      h('div', { key: 'e', style: { ...FACE, position: 'absolute', left: w, top: 0, width: ht, height: d, background: o.east || shade(c, 0.62), transformOrigin: '0 0', transform: 'rotateY(-90deg) scaleZ(-1)', overflow: 'hidden' } }, o.eastKids || null),
    ]);
    type Extra = { ref?: (el: El | null) => void; onClick?: () => void; onMouseEnter?: () => void; onMouseLeave?: () => void };
    const W = (kids: Kids[], st: CSSProperties = {}, extra: Extra = {}) => h('div', { key: 'w' + i++, ...extra, style: { position: 'absolute', left: 0, top: 0, width: 0, height: 0, transformStyle: 'preserve-3d', ...st } }, kids);
    const face = (kids: Kids[], st: CSSProperties = {}) => h('div', { style: { transform: 'scaleY(-1)', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontFamily: "'Silkscreen'", whiteSpace: 'nowrap', ...st } }, kids);
    const logo = (slug: string, col: string, sz: number) => h('img', { key: 'lg' + i++, src: iconUrl(slug, col), alt: '', draggable: false, style: { width: sz, height: sz, display: 'block', flex: 'none' } });
    const txt = (t: string, col: string, sz: number) => h('span', { key: 'tx' + i++, style: { color: col, fontSize: sz } }, t);
    const hazard = 'repeating-linear-gradient(-45deg,#f5c518 0 6px,#1d1b18 6px 12px)';
    const lift: CSSProperties = { transition: 'transform .35s cubic-bezier(.3,1.3,.5,1)' };
    const Z = 16, GW = 520, GD = 420, k: Kids[] = [];
    k.push(B(0, 0, 0, GW, GD, Z, '#2b2e34', { top: GRID, south: 'linear-gradient(180deg,#4a3828,#6b5440)', east: 'linear-gradient(90deg,#3a2c20,#55432f)' }));
    const tree = (x: number, y: number, s2 = 1) => { k.push(B(x + 10, y + 10, Z, 10, 10, 16, '#8b5a2b')); k.push(B(x, y, Z + 16, 30, 30, 24 * s2, '#4caf50')); k.push(B(x + 6, y + 6, Z + 16 + 24 * s2, 18, 18, 10, '#6cc35d')); };
    tree(10, 150); tree(480, 250, .8); tree(196, 392, .9);
    // cluster
    const CL: Kids[] = [B(222, 26, Z, 284, 210, 7, '#3a3d45', { top: 'repeating-linear-gradient(0deg,#3d4048 0 39px,#363940 39px 40px)', south: hazard, east: hazard })];
    CL.push(B(250, 34, Z + 7, 4, 4, 70, '#5d6068')); CL.push(B(470, 34, Z + 7, 4, 4, 70, '#5d6068'));
    CL.push(B(244, 36, Z + 60, 236, 8, 26, '#0d0e10', { top: '#f5c518', label: face([logo('kubernetes', '326ce5', 14), txt('firelink cluster', '#f5c518', 12)]) }));
    [0, 1, 2, 3, 4].forEach(j => {
      const x = 236 + j * 52;
      const leds = h('div', { style: { transform: 'scaleY(-1)', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 5, padding: '0 6px' } }, [
        h('div', { key: 'scr', ref: ref('rackScr' + j), style: { height: 5, background: '#5fd068' } }),
        ...[0, 1, 2, 3].map(r => h('div', { key: r, style: { display: 'flex', gap: 3, alignItems: 'center', height: 7, background: '#141518', padding: '0 3px' } },
          h('span', { style: { width: 3, height: 3, background: (r + j) % 4 === 0 ? '#ff6a2b' : '#5fd068', animation: A('blink ' + (1 + r * .31 + j * .17) + 's steps(2) infinite') } }),
          h('span', { style: { flex: 1, height: 2, background: '#3a3d45' } }))),
        h('div', { key: 'lb', style: { fontFamily: "'Silkscreen'", fontSize: 9, color: '#c9c8c2', textAlign: 'center', marginTop: 3, whiteSpace: 'nowrap' } }, '0' + (j + 1)),
      ]);
      CL.push(W([B(x, 104, Z + 7, 40, 40, 78, '#3a3d45', { label: leds, top: '#45484f' })], { cursor: 'pointer' }, { ref: ref('rack' + j), onClick: () => this.rackClick(j) }));
    });
    k.push(W(CL, lift, { ref: ref('lab_cluster'), onMouseEnter: () => this.hlZone('cluster'), onMouseLeave: () => this.hlZone(null) }));
    // gitops depot + belt
    const GO: Kids[] = [B(30, 26, Z, 100, 90, 4, '#45484f')];
    GO.push(B(40, 36, Z + 4, 80, 64, 44, '#ff6a2b', { top: '#2b2d33', south: 'linear-gradient(180deg,#e85f24 0 4px,#ff6a2b 4px)', label: face([logo('git', 'ffffff', 15), txt('gitops', '#ffffff', 12)], { flexDirection: 'column', gap: 5 }), east: 'linear-gradient(180deg,#b8491b 0 22%,transparent 22% 78%,#b8491b 78%),linear-gradient(90deg,transparent 0 68%,#b8491b 68%),repeating-linear-gradient(90deg,#3a3d45 0 3px,#4a4d55 3px 6px)' }));
    GO.push(B(38, 34, Z + 48, 84, 68, 3, '#2b2d33', { top: 'linear-gradient(#f5c518,#f5c518) 0 100%/100% 3px no-repeat,#33363c', south: '#1d1b18', east: '#1d1b18' }));
    GO.push(B(52, 46, Z + 51, 16, 16, 7, '#45484f', { top: 'repeating-linear-gradient(90deg,#3a3d45 0 2px,#55585f 2px 4px)' }));
    GO.push(B(124, 54, Z + 4, 98, 30, 12, '#2b2d33', { top: 'linear-gradient(180deg,#45484f 0 3px,transparent 3px calc(100% - 3px),#45484f calc(100% - 3px)),repeating-linear-gradient(90deg,#3a3d45 0 6px,#2b2d33 6px 12px)', label: face([txt('pull →', '#f5c518', 8)]) }));
    [0, 1, 2].forEach(j => GO.push(W([W([B(0, -5, 0, 10, 10, 10, ['#f5c518', '#2bc4b1', '#4f86f0'][j])], { animation: A('packet 2.4s linear ' + (j * .8) + 's infinite'), transform: 'scale3d(0,0,0)' })], { transform: 'translate3d(124px,69px,' + (Z + 16) + 'px)' })));
    [0, 1, 2, 3].forEach(j => GO.push(W([W([B(0, -5, 0, 10, 10, 10, '#ecebe6', { south: '#cfccc4', east: '#b3b0a8' })], { transform: 'scale3d(0,0,0)' }, { ref: ref('gpk' + j) })], { transform: 'translate3d(124px,69px,' + (Z + 16) + 'px)' })));
    k.push(W(GO, { ...lift, cursor: 'pointer' }, { ref: ref('lab_gitops'), onClick: () => this.deploy(), onMouseEnter: () => this.hlZone('gitops'), onMouseLeave: () => this.hlZone(null) }));
    // proxmox hangar + VM containers
    const VZ: Kids[] = [B(22, 196, Z, 170, 160, 4, '#45484f', { top: 'repeating-linear-gradient(90deg,#45484f 0 34px,#3e4148 34px 35px)' })];
    VZ.push(B(52, 210, Z + 4, 110, 76, 52, '#5d6068', { top: 'repeating-linear-gradient(90deg,#50535b 0 10px,#4a4d55 10px 11px)', south: 'linear-gradient(90deg,#4a4d55 0 12%,transparent 12% 88%,#4a4d55 88%),linear-gradient(180deg,#4a4d55 0 22%,transparent 22%),repeating-linear-gradient(180deg,#3a3d45 0 3px,#454850 3px 6px)', east: '#3e4148' }));
    VZ.push(B(68, 266, Z + 56, 4, 4, 8, '#3a3d45')); VZ.push(B(142, 266, Z + 56, 4, 4, 8, '#3a3d45'));
    VZ.push(B(60, 268, Z + 64, 94, 6, 20, '#0d0e10', { top: '#e57000', label: face([logo('proxmox', 'e57000', 13), txt('proxmox', '#ecebe6', 11)]) }));
    VZ.push(W([B(34, 310, Z + 4, 70, 32, 28, '#2bc4b1', { label: face([txt('nas', '#0d0e10', 11)]) })], { cursor: 'pointer' }, { ref: ref('vm_nas'), onClick: () => this.vmClick('nas') }));
    VZ.push(W([B(110, 310, Z + 4, 70, 32, 28, '#4f86f0', { label: face([txt('dev', '#ffffff', 11)]) })], { cursor: 'pointer' }, { ref: ref('vm_dev'), onClick: () => this.vmClick('dev') }));
    k.push(W(VZ, lift, { ref: ref('lab_virt'), onMouseEnter: () => this.hlZone('virt'), onMouseLeave: () => this.hlZone(null) }));
    // observability board + mast
    const bars = h('div', { style: { transform: 'scaleY(-1)', width: '100%', height: '100%', display: 'flex', flexDirection: 'column', padding: 6, boxSizing: 'border-box', gap: 4 } }, [
      h('div', { key: 'hd', style: { display: 'flex', alignItems: 'center', gap: 5 } }, [logo('prometheus', 'e6522c', 11), logo('grafana', 'f46800', 11), h('span', { key: 't', style: { fontFamily: "'Silkscreen'", fontSize: 8, color: '#a3a29c' } }, 'observability')]),
      h('div', { key: 'gr', style: { flex: 1, display: 'flex', alignItems: 'flex-end', gap: 3 } }, Array.from({ length: 14 }, (_, j) => h('span', { key: j, style: { flex: 1, height: (30 + ((j * 37) % 60)) + '%', background: j % 5 === 3 ? '#ff6a2b' : '#f5c518', transformOrigin: 'bottom', animation: A('bar ' + (1.2 + (j % 4) * .35) + 's ease-in-out ' + (j * .09) + 's infinite') } }))),
    ]);
    const OB: Kids[] = [B(290, 296, Z, 190, 100, 4, '#45484f')];
    OB.push(B(312, 350, Z + 4, 5, 5, 14, '#5d6068')); OB.push(B(432, 350, Z + 4, 5, 5, 14, '#5d6068'));
    OB.push(W([B(300, 352, Z + 18, 148, 8, 58, '#141518', { top: '#f5c518', label: bars, east: '#0d0e10' })], {}, { ref: ref('obsBoard') }));
    const lat = (c: string) => 'linear-gradient(90deg,' + c + ' 0 2px,transparent 2px calc(100% - 2px),' + c + ' calc(100% - 2px)),repeating-linear-gradient(45deg,transparent 0 5px,' + c + ' 5px 6.5px),repeating-linear-gradient(-45deg,#24262b 0 5px,' + c + ' 5px 6.5px)';
    const sec = (x: number, z: number, w: number, ht: number, c: string) => OB.push(B(x, x - 146, z, w, w, ht, '#24262b', { south: lat(c), east: lat(shade(c, .75)), top: c }));
    OB.push(B(448, 302, Z + 4, 28, 28, 6, '#5d6068', { top: '#6a6d75' }));
    sec(452, Z + 10, 20, 38, '#e53935');
    OB.push(B(450, 304, Z + 48, 24, 24, 2, '#45484f'));
    sec(454, Z + 50, 16, 34, '#ecebe6');
    OB.push(B(452, 306, Z + 84, 20, 20, 2, '#45484f'));
    sec(456, Z + 86, 12, 28, '#e53935');
    OB.push(B(470, 311, Z + 60, 3, 14, 16, '#ecebe6', { east: 'radial-gradient(circle,#ffffff 0 30%,#cfd3d9 31%)' }));
    OB.push(B(450, 314, Z + 92, 2, 10, 12, '#ecebe6'));
    OB.push(B(461, 315, Z + 114, 2, 2, 18, '#9aa0a8'));
    OB.push(B(455, 304, Z + 50, 4, 4, 3, '#ff6a2b', { top: '#ffb36b' }));
    OB.push(W([B(459, 313, Z + 132, 6, 6, 5, '#e53935', { top: '#ff6b5e' })], { transformOrigin: '462px 316px ' + (Z + 134) + 'px', animation: A('blink 1.4s steps(2) infinite') }, { ref: ref('mastLight') }));
    k.push(W(OB, { ...lift, cursor: 'pointer' }, { ref: ref('lab_obs'), onClick: () => this.alertObs(), onMouseEnter: () => this.hlZone('obs'), onMouseLeave: () => this.hlZone(null) }));
    return h('div', { style: { position: 'absolute', left: 320, top: 128, width: GW, height: GD, transformOrigin: '0 0', transformStyle: 'preserve-3d', transform: 'rotateX(60deg) rotateZ(45deg)' } }, k);
  }

  buildLabScene() {
    if (!this._lworld) this._lworld = this.buildLabWorld();
    const s = this.state.lScale ?? 1;
    return h('div', { style: { position: 'relative', width: '100%', height: 500 * s } },
      h('div', { style: { position: 'absolute', left: '50%', top: 0, width: 720, height: 500, marginLeft: -360 * s, transform: 'scale(' + s + ')', transformOrigin: '0 0' } }, this._lworld));
  }

  /* ================= render ================= */

  render() {
    const th = this.theme();
    const ink = th.label === 'dark' ? '1d1b18' : 'ecebe6';
    const selK = this.state.hov || this.state.sel || 'K8';
    const T = this.t;
    const selected = INVENTORY.flatMap((c, ci) => c.items.filter(([ab]) => ab === selK).map(([ab, n, proj]) => (
      { n, ctx: T.stack.ctx[ab], proj: proj.map(p => (p === STUDIES ? T.stack.studies : p)), color: c.color, css: 'url(' + logoUrl(ab) + ')', where: T.stack.wagon(c.k, T.pipeline.stages[STAGES[ci].k].t) }
    )))[0];
    const motion = this.motion;
    const paused = !!this.state.paused || !motion; // reduced motion: the train stays at the station
    const { mobile = false, touch = false, canHover = true } = this.props;

    const rootVars = {
      '--bg': th.bg, '--fg': th.fg, '--muted': th.muted, '--faint': th.faint, '--sub': th.sub, '--card': th.card, '--card2': th.card2,
      '--sc1': th.sc1, '--sc2': th.sc2, '--ln': th.ln, '--ov': th.ov, '--nav': th.nav, '--acc': th.acc,
    } as CSSProperties;

    const navLink: CSSProperties = tapTarget(touch, { padding: touch ? '0 12px' : '6px 10px', borderRadius: 8, color: 'var(--muted,#a3a29c)', whiteSpace: 'nowrap' });
    const navHover: CSSProperties = { background: 'rgba(var(--ln,255,255,255),.06)', color: 'var(--fg,#ecebe6)' };
    const ghostBtn: CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 500, color: 'var(--fg,#ecebe6)', padding: '13px 20px', borderRadius: 11, border: LINE(.14), whiteSpace: 'nowrap' };

    const navLinks = (
      <div className={mobile ? 'no-scrollbar' : undefined} style={mobile
        ? { flex: 1, minWidth: 0, display: 'flex', gap: 2, overflowX: 'auto', marginLeft: -12, paddingLeft: 4, fontSize: 14, color: 'var(--muted,#a3a29c)', maskImage: 'linear-gradient(90deg,#000 75%,transparent)' }
        : { display: 'flex', gap: 4, marginLeft: 'auto', flexWrap: 'wrap', fontSize: 14, color: 'var(--muted,#a3a29c)' }}>
        {(['pipeline', 'stack', 'parcours', 'homelab', 'projets'] as const).map(id => (
          <Hov key={id} href={'#' + id} style={navLink} hover={navHover}>{T.nav.links[id]}</Hov>
        ))}
      </div>
    );
    // language: a two-option segmented control (both choices visible, one tap)
    const langSwitch = (
      <div role="group" aria-label={T.nav.language} style={{ flex: 'none', display: 'flex', padding: touch ? 0 : 2, gap: touch ? 0 : 2, borderRadius: 9, border: LINE(.14) }}>
        {(['en', 'fr'] as const).map(l => {
          const on = l === (this.props.locale ?? 'en');
          return (
            <Hov as="button" key={l} lang={l} title={l === 'en' ? 'English' : 'Français'} aria-pressed={on} onClick={() => this.props.setLocale?.(l)}
              style={tapTarget(touch, { ...UNSET, fontFamily: "'Silkscreen'", fontSize: 12, padding: touch ? '0 10px' : '6px 9px', minWidth: touch ? TAP : undefined, borderRadius: touch ? 8 : 7, background: on ? 'var(--fg,#ecebe6)' : 'transparent', color: on ? 'var(--bg,#0d0e10)' : 'var(--muted,#a3a29c)' })}
              hover={on ? {} : { color: 'var(--fg,#ecebe6)' }}>{l}</Hov>
          );
        })}
      </div>
    );

    return (
      <div style={{ ...rootVars, minHeight: '100vh', background: 'var(--bg,#0d0e10)', color: 'var(--fg,#ecebe6)', fontFamily: "'Geist',sans-serif", overflowX: 'clip' }}>

        {/* ---------- nav ---------- */}
        <nav style={{ position: 'sticky', top: mobile ? 8 : 14, zIndex: 20, maxWidth: 1160, margin: (mobile ? '8px' : '14px') + ' auto 0', padding: mobile ? '0 8px' : '0 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: mobile ? 8 : 20, flexWrap: 'wrap', padding: mobile ? '8px 8px 4px 12px' : '10px 10px 10px 16px', borderRadius: 14, background: 'var(--nav,rgba(22,23,26,.78))', backdropFilter: 'blur(14px)', border: LINE(.08) }}>
            <a href="#top" style={tapTarget(touch, { display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'flex-start' })}>
              {/* AF monogram (same file as the favicon); 24px = 3 device px per grid cell on HiDPI screens */}
              <img src="/favicon.svg" alt="" width={24} height={24} style={{ display: 'block', flex: 'none' }} />
              <span style={{ fontWeight: 600, fontSize: 15, letterSpacing: '-.01em' }}>axel frache</span>
            </a>
            {/* phones: second row = scrolling section links + language switch; desktop: inline */}
            {mobile
              ? <div style={{ order: 1, flexBasis: '100%', minWidth: 0, display: 'flex', alignItems: 'center', gap: 6, paddingBottom: 4 }}>{navLinks}{langSwitch}</div>
              : <>{navLinks}{langSwitch}</>}
            <Hov as="button" aria-label={T.nav.theme + ' : ' + th.label} onClick={() => this.setState(st => ({ theme: (st.theme ?? 'dark') === 'light' ? 'dark' : 'light' }))}
              style={tapTarget(touch, { ...UNSET, display: 'flex', alignItems: 'center', gap: 8, fontFamily: "'Silkscreen'", fontSize: 12, padding: mobile ? '8px 14px' : '8px 12px', borderRadius: 9, border: LINE(.14), color: 'var(--fg,#ecebe6)', whiteSpace: 'nowrap', marginLeft: mobile ? 'auto' : undefined })} hover={HOVER_BG}>
              <span style={{ width: 10, height: 10, background: th.dot, ...PX_SQ }} />{!mobile && th.label}
            </Hov>
            <Hov href="#contact" style={tapTarget(touch, { fontSize: 14, fontWeight: 600, background: '#f5c518', color: '#0d0e10', padding: '8px 14px', borderRadius: 9, whiteSpace: 'nowrap' })} hover={{ background: '#ffd83d', color: '#0d0e10' }}>{T.nav.contact}</Hov>
          </div>
        </nav>

        {/* ---------- hero ---------- */}
        <header id="top" style={{ position: 'relative', ...WRAP, padding: mobile ? '32px 24px 24px' : '48px 24px 48px', boxSizing: 'border-box', minHeight: 'calc(100svh - 72px)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,460px),1fr))', gap: 16, alignItems: 'center', alignContent: 'center' }}>
          <div style={{ position: 'absolute', right: '-10%', top: 0, width: '70%', height: '100%', background: 'radial-gradient(closest-side,rgba(245,197,24,.13),transparent)', pointerEvents: 'none' }} />
          <div style={{ ...COL(28), position: 'relative' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: "'Geist Mono'", fontSize: 13, color: 'var(--muted,#a3a29c)' }}>
              <span style={{ width: 8, height: 8, background: '#5fd068', boxShadow: '0 0 12px #5fd068' }} />
              {T.hero.location}
            </span>
            <div style={COL(18)}>
              <h1 style={{ margin: 0, display: 'flex', alignItems: 'flex-end', gap: '.12em', flexWrap: 'wrap', fontWeight: 600, fontSize: 'clamp(46px,6vw,84px)', lineHeight: .95, letterSpacing: '-.05em' }}>
                Axel Frache<span style={{ width: '.18em', height: '.18em', marginBottom: '.1em', background: '#f5c518', flex: 'none', animation: 'blink 1.1s steps(2) infinite' }} />
              </h1>
              <span style={{ display: 'flex', alignItems: 'center', gap: 12, fontFamily: "'Silkscreen'", fontSize: 'clamp(15px,1.6vw,20px)', color: 'var(--acc,#f5c518)', lineHeight: 1.3 }}>
                <span style={{ width: 28, height: 3, background: '#f5c518', flex: 'none' }} />software engineer / devops
              </span>
            </div>
            <p style={{ margin: 0, fontSize: 18, lineHeight: 1.6, maxWidth: 520, color: 'var(--muted,#a3a29c)', textWrap: 'pretty' }}>{T.hero.intro}</p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Hov href="#projets" style={{ fontSize: 15, fontWeight: 600, background: 'var(--fg,#ecebe6)', color: 'var(--bg,#0d0e10)', padding: '13px 20px', borderRadius: 11, whiteSpace: 'nowrap', display: 'flex', gap: 10, alignItems: 'center' }} hover={{ background: '#ffffff', color: '#0d0e10' }}>{T.hero.cta} <Arrow dir="right" /></Hov>
              <Hov href="https://github.com/axelfrache" style={ghostBtn} hover={HOVER_BG}>GitHub <Arrow /></Hov>
            </div>
          </div>
          <div ref={this.sceneRef} data-scene aria-hidden="true" style={{ width: '100%', maxWidth: 600, justifySelf: 'center', position: 'relative' }}>
            {this.buildScene()}
            <p style={{ margin: '14px 0 0', textAlign: 'center', fontFamily: "'Geist Mono'", fontSize: 12, color: 'var(--muted,#a3a29c)', opacity: .55 }}>{T.hero.caption}</p>
          </div>
        </header>

        <Marquee motion={motion} />
        <Pipeline ink={ink} motion={motion} autoTour={this.props.autoTour ?? true} />

        {/* ---------- 02 stack ---------- */}
        <section id="stack" style={{ ...WRAP, padding: sectionPad(mobile) }}>
          <SectionHead n={T.stack.eyebrow} title={T.stack.title} mb={28} lead={canHover ? T.stack.leadHover : T.stack.leadTouch} />
          <div ref={this.stackRef} data-scene style={SCENE_BOX}>
            {this.buildStackScene()}
            <div style={{ position: 'absolute', left: 16, top: 16, right: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', pointerEvents: 'none' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: "'Silkscreen'", fontSize: 12, color: 'var(--sub,#c9c8c2)', padding: '7px 11px', borderRadius: 8, background: 'rgba(var(--ov,13,14,16),.72)', backdropFilter: 'blur(6px)', whiteSpace: 'nowrap' }}>
                <span style={{ width: 8, height: 8, background: paused ? '#f5c518' : '#5fd068' }} />{paused ? T.stack.docked : T.stack.running}
              </span>
              {motion && <Hov as="button" onClick={() => this.setState(st => ({ paused: !st.paused }))} style={tapTarget(touch, { ...UNSET, pointerEvents: 'auto', display: 'flex', alignItems: 'center', gap: 10, fontFamily: "'Silkscreen'", fontSize: 13, padding: '9px 14px', borderRadius: 10, background: '#f5c518', color: '#0d0e10', boxShadow: 'inset 0 -3px 0 #c99a00', whiteSpace: 'nowrap' })} hover={{ background: '#ffd83d' }}>
                {paused ? T.stack.resume : T.stack.pause}
              </Hov>}
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,340px),1fr))', gap: 14, marginTop: 14 }}>
            <div style={{ ...COL(2), padding: 10, borderRadius: 16, border: LINE(.08), background: 'var(--card,#141518)' }}>
              {INVENTORY.map((c, ci) => (
                <Hov as="div" key={c.k} onMouseEnter={() => this.catIn(ci)} onMouseLeave={() => this.catOut(ci)} style={{ display: 'grid', gridTemplateColumns: mobile ? '12px minmax(0,1fr) auto' : '12px 64px minmax(0,1fr) auto', alignItems: 'center', gap: mobile ? '10px 12px' : 12, padding: '10px 12px', borderRadius: 10 }} hover={{ background: 'rgba(var(--ln,255,255,255),.04)' }}>
                  <span style={{ width: 12, height: 12, background: c.color, ...PX_SQ }} />
                  <span style={{ fontSize: 15, fontWeight: 600 }}>{c.name}</span>
                  <div style={{ display: 'flex', gap: touch ? 6 : 5, flexWrap: 'wrap', ...(mobile ? { gridColumn: '1 / -1', gridRow: 2 } : {}) }}>
                    {c.items.map(([ab, n]) => {
                      const on = ab === selK, size = touch ? TAP : 30;
                      return (
                        <Hov as="button" key={ab} title={n} aria-label={n} onClick={() => this.bump(ab)} onMouseEnter={() => this.hovIn(ab)} onMouseLeave={() => this.hovOut(ab)}
                          style={{ ...UNSET, width: size, height: size, display: 'grid', placeItems: 'center', borderRadius: 5, background: on ? c.color : 'rgba(var(--ln,255,255,255),.06)', transition: 'background .15s' }} hover={{ background: 'rgba(var(--ln,255,255,255),.14)' }}>
                          <span style={icon('url(' + logoUrl(ab, on ? '0d0e10' : ink) + ')', 16)} />
                        </Hov>
                      );
                    })}
                  </div>
                  <span style={{ fontFamily: "'Geist Mono'", fontSize: 12, color: 'var(--faint,#6f6e69)', whiteSpace: 'nowrap', ...(mobile ? { gridColumn: 3, gridRow: 1 } : {}) }}>{T.stack.crates(c.items.length)}</span>
                </Hov>
              ))}
            </div>
            {selected && (
              <div style={{ ...COL(16), padding: 24, borderRadius: 16, border: LINE(.08), background: 'var(--card,#141518)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <span style={{ flex: 'none', width: 56, height: 56, borderRadius: 6, background: selected.color, display: 'grid', placeItems: 'center', boxShadow: 'inset -4px -4px 0 rgba(0,0,0,.22),inset 4px 4px 0 rgba(255,255,255,.28)' }}><span style={icon(selected.css, 28)} /></span>
                  <div style={{ ...COL(4), minWidth: 0 }}>
                    <span style={{ fontFamily: "'Silkscreen'", fontSize: 11, color: 'var(--faint,#6f6e69)' }}>{selected.where}</span>
                    <span style={{ fontSize: 26, fontWeight: 600, letterSpacing: '-.03em', lineHeight: 1.1 }}>{selected.n}</span>
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: 16, lineHeight: 1.55, color: 'var(--muted,#a3a29c)', textWrap: 'pretty' }}>{selected.ctx}</p>
                {selected.proj.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {selected.proj.map(p => <span key={p} style={{ fontFamily: "'Geist Mono'", fontSize: 13, padding: '5px 10px', borderRadius: 7, border: LINE(.12) }}>{p}</span>)}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        <Parcours />

        {/* ---------- 04 homelab ---------- */}
        <section id="homelab" style={{ ...WRAP, padding: sectionPad(mobile) }}>
          <div style={{ ...HEAD_ROW, marginBottom: mobile ? 24 : 28 }}>
            <div style={COL(14)}>
              <span style={EYEBROW}>{T.homelab.eyebrow}</span>
              <h2 style={H2}>{T.homelab.title}</h2>
              <p style={{ ...LEAD, maxWidth: 520, textWrap: 'pretty' }}>{T.homelab.lead} {canHover ? T.homelab.actionHover : T.homelab.actionTouch}</p>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {T.homelab.tags.map(tag => <span key={tag} style={{ ...TAG, padding: '4px 9px' }}>{tag}</span>)}
            </div>
          </div>
          <div style={COL(14)}>
            <div ref={this.labRef} data-scene aria-hidden="true" style={SCENE_BOX}>
              {this.buildLabScene()}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,190px),1fr))', gap: 10 }}>
              {LAB.map(it => {
                const on = this.state.labHov === it.id;
                return (
                  <div key={it.id} onMouseEnter={canHover ? () => this.hlZone(it.id) : undefined} onMouseLeave={canHover ? () => this.hlZone(null) : undefined} style={{ display: 'flex', gap: 12, padding: 16, borderRadius: 14, border: '1px solid ' + (on ? it.color : 'rgba(var(--ln,255,255,255),.08)'), background: on ? 'rgba(var(--ln,255,255,255),.06)' : 'var(--card,#141518)', cursor: 'default', transition: 'background .15s,border-color .15s' }}>
                    <span style={{ width: 10, height: 10, marginTop: 6, flex: 'none', background: it.color, ...PX_SQ }} />
                    <div style={{ ...COL(4), minWidth: 0 }}>
                      <span style={{ fontSize: 16, fontWeight: 600, letterSpacing: '-.01em' }}>{T.homelab.zones[it.id].t}</span>
                      <span style={{ fontSize: 14, lineHeight: 1.5, color: 'var(--muted,#a3a29c)', textWrap: 'pretty' }}>{T.homelab.zones[it.id].d}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <Projects />
        <Contact />
      </div>
    );
  }
}
