/*
 * The stack-train scene as data. This is a straight port of the former DOM builder
 * (same B(...) boxes, same CSS backgrounds), but instead of nested divs it produces a
 * tree of nodes holding flat faces, which TrainScene turns into WebGL meshes.
 *
 * Coordinates are the DOM ones: x right, y down, z up (translateZ). A face is the
 * quad o + u·U + v·V for u∈[0,fw], v∈[0,fh], where (u, v) are the face's own 2D
 * coordinates (its texture is painted in that space, exactly like the DOM face).
 */
import { Matrix4 } from 'three';
import { INVENTORY, type InvCat, type InvItem } from '../data.ts';
import { shade } from '../util.ts';
import { paintLabel } from './paint.ts';

export type V3 = [number, number, number];
export type Images = Record<string, HTMLImageElement | undefined>;
export type Paint = (ctx: CanvasRenderingContext2D, w: number, h: number, imgs: Images) => void;

/** `i18n`: the face shows translated text and is repainted on language change */
export interface Face { o: V3; U: V3; V: V3; fw: number; fh: number; bg: string; frame?: boolean; kids?: Paint; i18n?: boolean }

/** Texts shown in the scene (the sign is painted in a texture, the bubbles are HTML). */
export interface TrainLabels { station: string; choo: string; meow: string }
export interface SNode { name?: string; m: Matrix4; faces: Face[]; kids: SNode[]; hit?: string; noPick?: boolean }

export interface Pose { x: number; y: number; th: number }
export interface Car { kind: 'loco' | 'wagon'; len: number; off: number; ci?: number; c?: InvCat; items?: InvItem[]; pose?: Pose }
export interface CrateLoc { car: Car; lx: number; name: string; color: string }

export const Z = 16;
export const GRID = 'repeating-linear-gradient(0deg,rgba(var(--ln,255,255,255),.045) 0 1px,transparent 1px 20px),repeating-linear-gradient(90deg,rgba(var(--ln,255,255,255),.045) 0 1px,transparent 1px 20px),#2b2e34';
const TR = 'transparent';

/* ---------- CSS transform functions as matrices (same conventions as CSS) ---------- */
const D = Math.PI / 180;
export const T = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);
export const RX = (deg: number) => new Matrix4().makeRotationX(deg * D);
export const RY = (deg: number) => new Matrix4().makeRotationY(deg * D);
export const RZ = (deg: number) => new Matrix4().makeRotationZ(deg * D);
export const S = (x: number, y: number, z: number) => new Matrix4().makeScale(x, y, z);
/** `transform: a b c` = a·b·c */
export const chain = (...ms: Matrix4[]) => ms.reduce((acc, m) => acc.multiply(m), new Matrix4());
/** Applies `m` around a transform-origin. */
export const around = (o: V3, m: Matrix4) => chain(T(o[0], o[1], o[2]), m, T(-o[0], -o[1], -o[2]));

/* ---------- face / box / group builders (the DOM B() and W() helpers) ---------- */
interface BoxOpts {
  top?: string; south?: string; east?: string; north?: string; west?: string;
  label?: Paint; topKids?: Paint; eastKids?: Paint; northKids?: Paint; westKids?: Paint;
  all?: boolean; frame?: boolean; i18n?: boolean;
}

/** A DOM box: translateZ(z) at (x, y), size w×d×ht. Top/south/east faces, plus north/west/bottom with `all`. */
export function B(x: number, y: number, z: number, w: number, d: number, ht: number, c: string, o: BoxOpts = {}): Face[] {
  const fr = !!o.frame, i18n = o.i18n || undefined;
  const f: Face[] = [
    { o: [x, y, z + ht], U: [1, 0, 0], V: [0, 1, 0], fw: w, fh: d, bg: o.top || c, frame: fr, kids: o.topKids },
    { o: [x, y + d, z], U: [1, 0, 0], V: [0, 0, 1], fw: w, fh: ht, bg: o.south || shade(c, 0.8), frame: fr, kids: o.label },
    { o: [x + w, y, z], U: [0, 0, 1], V: [0, 1, 0], fw: ht, fh: d, bg: o.east || shade(c, 0.62), frame: fr, kids: o.eastKids },
  ];
  if (i18n) f.forEach(x => { x.i18n = true; });
  if (o.all) f.push(
    { o: [x, y, z], U: [1, 0, 0], V: [0, 0, 1], fw: w, fh: ht, bg: o.north || shade(c, 0.74), frame: fr, kids: o.northKids },
    { o: [x, y, z], U: [0, 0, 1], V: [0, 1, 0], fw: ht, fh: d, bg: o.west || shade(c, 0.66), frame: fr, kids: o.westKids },
    { o: [x, y, z], U: [1, 0, 0], V: [0, 1, 0], fw: w, fh: d, bg: shade(c, 0.5) },
  );
  return f;
}

type Content = Face[] | SNode | null;
/** A DOM wrapper (0×0 div): optional transform, name (ref) and hit target. */
export function W(opts: { m?: Matrix4; name?: string; hit?: string; noPick?: boolean }, ...content: Content[]): SNode {
  const n: SNode = { name: opts.name, m: opts.m ?? new Matrix4(), faces: [], kids: [], hit: opts.hit, noPick: opts.noPick };
  for (const c of content) {
    if (!c) continue;
    if (Array.isArray(c)) n.faces.push(...c); else n.kids.push(c);
  }
  return n;
}

const lbl = (txt: string, col = '#0d0e10', size = 11): Paint => (ctx, w, h) => paintLabel(ctx, txt, col, size, w, h);

/** Logo centered in a face, inside a wrapper with the given 2D transform (DOM `img(rot)`). */
const logo = (ab: string, rot: (ctx: CanvasRenderingContext2D) => void): Paint => (ctx, w, h, imgs) => {
  const im = imgs[ab]; if (!im) return;
  ctx.save(); ctx.translate(w / 2, h / 2); rot(ctx); ctx.drawImage(im, -9, -9, 18, 18); ctx.restore();
};

/* ---------- the scene ---------- */
export const GW = 820, GD = 380, CX0 = 410, CY0 = 178, TA = 225, TRR = 112;
export const TRACK = { cx0: CX0, cy0: CY0, a: TA, r: TRR, P: 4 * TA + 2 * Math.PI * TRR };
export const CAT_POS: [number, number] = [CX0 + 20, CY0 - 40];

/** Stadium-shaped path of radius rr around the track center (SVG path syntax). */
const stad = (rr: number) => { const { cx0, cy0, a } = TRACK; return 'M' + (cx0 - a) + ' ' + (cy0 + rr) + 'L' + (cx0 + a) + ' ' + (cy0 + rr) + 'A' + rr + ' ' + rr + ' 0 0 0 ' + (cx0 + a) + ' ' + (cy0 - rr) + 'L' + (cx0 - a) + ' ' + (cy0 - rr) + 'A' + rr + ' ' + rr + ' 0 0 0 ' + (cx0 - a) + ' ' + (cy0 + rr) + 'Z'; };

/** The SVG track drawn on the ground (same paths and strokes as the DOM <svg>). */
const drawTrack: Paint = ctx => {
  const r = TRR;
  const path = (d: string, stroke: string, width: number, dash?: number[]) => {
    ctx.save(); ctx.lineWidth = width; ctx.strokeStyle = stroke; ctx.setLineDash(dash ?? []); ctx.stroke(new Path2D(d)); ctx.restore();
  };
  ctx.fillStyle = '#2f6b35'; ctx.fill(new Path2D(stad(r - 26)));
  path(stad(r - 26), '#357a3c', 2);
  path(stad(r), '#4a4339', 52);
  path(stad(r), '#5a4632', 40, [7, 11]);
  path(stad(r - 15), '#1d1b18', 5); path(stad(r + 15), '#1d1b18', 5);
  path(stad(r - 15), '#c3c8cf', 2.5); path(stad(r + 15), '#c3c8cf', 2.5);
};

export interface TrainWorld {
  root: SNode;
  cars: Car[];
  crateKeys: string[]; crateLoc: Record<string, CrateLoc>; catKeys: string[][]; crateCat: Record<string, number>;
  crateOrigin: Record<string, number>; // crate transform-origin x (car-local)
}

/** `labels` is read at paint time: mutate it and repaint the i18n faces to change language. */
export function buildTrain(labels: TrainLabels): TrainWorld {
  const { cx0, cy0, a, r } = TRACK;
  const st: Face[] = []; // static scenery faces
  // ground board with grid + track
  st.push(...B(0, 0, 0, GW, GD, Z, '#2b2e34', { top: GRID, topKids: drawTrack, south: 'linear-gradient(180deg,#4a3828,#6b5440)', east: 'linear-gradient(90deg,#3a2c20,#55432f)' }));
  // back decor
  const tree = (x: number, y: number, s2 = 1) => { st.push(...B(x + 10, y + 10, Z, 10, 10, 16, '#8b5a2b'), ...B(x, y, Z + 16, 30, 30, 24 * s2, '#4caf50'), ...B(x + 6, y + 6, Z + 16 + 24 * s2, 18, 18, 10, '#6cc35d')); };
  st.push(...B(0, 0, Z, GW, 30, 5, '#2f6b35', { top: '#357a3c' }));
  tree(40, 0, 1.1); tree(GW - 80, -2); tree(150, 2, .8);
  [cx0 - a - 30, cx0 + a + 26].forEach(x => st.push(...B(x, 34, Z, 4, 4, 54, '#5d6068'), ...B(x - 4, 30, Z + 54, 12, 12, 4, '#f5c518', { top: '#ffe066' })));
  st.push(...B(cx0 - 52, 12, Z + 5, 4, 4, 44, '#5d6068'), ...B(cx0 + 48, 12, Z + 5, 4, 4, 44, '#5d6068'));
  st.push(...B(cx0 - 56, 10, Z + 49, 108, 6, 20, '#0d0e10', { label: (ctx, w, h) => paintLabel(ctx, labels.station, '#f5c518', 11, w, h), top: '#f5c518', i18n: true }));
  // interior
  st.push(...B(cx0 - 140, cy0 - 10, Z, 280, 22, 6, '#2a5f30', { top: '#3a8a42' }));
  // court decor
  [cx0 - 56, cx0 - 30].forEach(x => st.push(...B(x, cy0 - 58, Z, 3, 10, 6, '#5a4632')));
  st.push(...B(cx0 - 60, cy0 - 60, Z + 6, 36, 14, 3, '#a0763f', { top: 'repeating-linear-gradient(90deg,#b5874a 0 8px,#8f6a38 8px 9px)' }));
  st.push(...B(cx0 - 60, cy0 - 62, Z + 9, 36, 3, 9, '#a0763f'));
  // front quai
  st.push(...B(cx0 - a - 10, cy0 + r + 32, Z, 2 * a + 20, 34, 6, '#3a3d45', { top: 'repeating-linear-gradient(90deg,#3d4048 0 39px,#34373e 39px 40px)' }));
  st.push(...B(cx0 - a - 10, cy0 + r + 32, Z + 6, 2 * a + 20, 3, .6, '#f5c518'));

  // cat
  const fur = '#ff9a4d', furD = '#e0782c', tab = 'repeating-linear-gradient(90deg,' + fur + ' 0 3px,' + furD + ' 3px 5px)';
  const cream = '#f6e7d3', pink = '#ff9e9e';
  const eyes: Paint = ctx => [2.5, 6.5].forEach(t => { ctx.fillStyle = '#5fd068'; ctx.fillRect(3, t, 2, 2); ctx.fillStyle = '#1d1b18'; ctx.fillRect(3, t, 1, 2); });
  const head = W({ name: 'catHead', m: T(1, 0, 7) },
    B(-4, -5.5, 0, 9, 11, 8, fur, { all: true, top: tab, eastKids: eyes }),
    B(5, -3, 0, 1.5, 6, 3, cream, { all: true }),
    B(6.3, -.8, 2.4, .6, 1.6, 1.2, pink),
    B(-3, -5.5, 8, 4, 3.5, 2, fur, { all: true, east: pink }), B(-2.5, -5, 10, 3, 2.5, 2, fur, { all: true }), B(-2, -4.6, 12, 2, 1.6, 1.4, fur, { all: true }),
    B(-3, 2, 8, 4, 3.5, 2, fur, { all: true, east: pink }), B(-2.5, 2.5, 10, 3, 2.5, 2, fur, { all: true }), B(-2, 3, 12, 2, 1.6, 1.4, fur, { all: true }),
  );
  const tip = W({ name: 'catTail' }, B(-11.4, -1.2, 10, 2.4, 2.4, 3, furD, { all: true }), B(-11.4, .6, 12, 2.4, 2.6, 2.2, furD, { all: true }));
  const catBody = W({ name: 'catJump' },
    B(-9, -5, 0, 11, 10, 6, fur, { all: true, top: tab }),
    B(-2, -4, 0, 7, 8, 8, fur, { all: true, top: tab, east: 'linear-gradient(90deg,' + cream + ' 0 70%,' + fur + ' 70%)' }),
    B(4, -3.5, 0, 3, 2.5, 2, cream, { all: true }), B(4, 1, 0, 3, 2.5, 2, cream, { all: true }),
    B(-11.4, -1.2, 2, 2.4, 2.4, 8, fur, { all: true }),
    W({}, tip),
    head,
  );
  const cat = W({ m: chain(T(CAT_POS[0], CAT_POS[1], Z), RZ(55)) },
    W({ m: S(2.1, 2.1, 2.1) }, catBody),
    W({ hit: 'cat' }, B(-26, -16, 0, 46, 32, 44, TR, { top: TR, south: TR, east: TR })),
  );

  // cars
  const cars: Car[] = [{ kind: 'loco', len: 120, off: 0 }];
  INVENTORY.forEach((c, ci) => { for (let j = 0; j < c.items.length; j += 3) { const its = c.items.slice(j, j + 3); cars.push({ kind: 'wagon', ci, c, items: its, len: its.length * 40 + 14, off: 0 }); } });
  let off = 0; cars.forEach((car, idx) => { if (idx) off += cars[idx - 1].len / 2 + 10 + car.len / 2; car.off = off; });
  const crateKeys: string[] = [], crateLoc: Record<string, CrateLoc> = {}, catKeys: string[][] = [], crateCat: Record<string, number> = {}, crateOrigin: Record<string, number> = {};
  const wheel = (x: number, y: number) => B(x, y, Z + 2, 12, 4, 9, '#1d1b18', { all: true });
  const carNodes = cars.map((car, idx) => {
    const C: Content[] = [], L2 = car.len / 2;
    if (car.kind === 'loco') {
      [-50, -22, 10, 38].forEach(x => C.push(wheel(x, -21), wheel(x, 17)));
      C.push(B(-60, -23, Z + 11, 120, 46, 8, '#2b2d33', { all: true }));
      C.push(B(60, -19, Z + 7, 6, 38, 8, '#e53935', { east: 'repeating-linear-gradient(0deg,#e53935 0 3px,#ecebe6 3px 6px)' }));
      const hoodS = 'linear-gradient(180deg,#e0b210 0 3px,#f5c518 3px 60%,#1d1b18 60% 72%,#f5c518 72%)';
      C.push(B(-22, -17, Z + 19, 76, 34, 24, '#f5c518', { all: true, south: hoodS, north: hoodS, label: lbl('ci-express', '#0d0e10', 9) }));
      C.push(B(54, -5, Z + 30, 1, 10, 6, '#fff6c2'));
      C.push(B(34, -6, Z + 43, 12, 12, 14, '#2b2d33', { top: '#111' }));
      const cabS = 'linear-gradient(180deg,#d9561f 0 14%,#bfe6ff 14% 50%,#d9561f 50%)';
      C.push(B(-60, -21, Z + 19, 40, 42, 40, '#ff6a2b', { all: true, south: cabS, north: cabS, east: 'linear-gradient(90deg,#a9441a 0 14%,#9fd0ee 14% 50%,#a9441a 50%)' }));
      C.push(B(-63, -24, Z + 59, 46, 48, 4, '#2b2d33', { all: true }));
      C.push(B(-46, -5, Z + 63, 6, 10, 5, '#5fd068'));
      [0, 1, 2].forEach(j => C.push(W({ m: T(40, 0, Z + 59) }, W({ name: 'puff' + j }, B(-6, -6, 0, 12, 12, 12, '#d8d6cf', { south: '#bdbab2', east: '#a3a09a' })))));
      [0, 1, 2, 3, 4].forEach(j => C.push(W({ m: T(40, 0, Z + 59) }, W({ name: 'burst' + j }, B(-7, -7, 0, 14, 14, 14, '#ecebe6', { south: '#cfccc4', east: '#b3b0a8' })))));
      C.push(W({ hit: 'loco' }, B(-66, -26, Z + 2, 134, 52, 72, TR, { top: TR, south: TR, east: TR })));
    } else {
      const c = car.c!, col0 = c.color, ci = car.ci!;
      [-L2 + 6, L2 - 18].forEach(x => C.push(wheel(x, -21), wheel(x, 17)));
      const side = 'linear-gradient(180deg,' + col0 + ' 0 2px,#2b2d33 2px)';
      C.push(B(-L2, -23, Z + 11, car.len, 46, 8, '#2b2d33', { all: true, south: side, north: side, label: lbl(c.k, col0, 7) }));
      C.push(B(L2, -3, Z + 13, 10, 6, 3, '#1d1b18'));
      if (!catKeys[ci]) catKeys[ci] = [];
      car.items!.forEach(([ab, n], j) => {
        const x = -L2 + 7 + j * 40, col = j % 2 ? shade(col0, .9) : col0;
        crateKeys.push(ab); catKeys[ci].push(ab); crateCat[ab] = ci; crateOrigin[ab] = x + 17;
        crateLoc[ab] = { car, lx: x + 17, name: n, color: col0 };
        C.push(B(x + 1, -14, Z + 19.1, 32, 28, .4, '#0d0e10', { top: 'rgba(0,0,0,.8)', south: '#0d0e10', east: '#0d0e10' }));
        C.push(W({ name: 'crate_' + ab, noPick: true }, B(x, -15, Z + 19, 34, 30, 30, col, {
          frame: true, all: true,
          label: logo(ab, ctx => ctx.scale(1, -1)),
          northKids: logo(ab, ctx => ctx.rotate(Math.PI)),
          eastKids: logo(ab, ctx => { ctx.scale(1, -1); ctx.rotate(Math.PI / 2); }),
          westKids: logo(ab, ctx => ctx.rotate(Math.PI / 2)),
          topKids: (ctx, _w, _h, imgs) => {
            const im = imgs[ab]; if (!im) return;
            ctx.save(); ctx.globalAlpha = .9; ctx.translate(8 + 9, 6 + 9); ctx.rotate(-Math.PI / 2); ctx.drawImage(im, -9, -9, 18, 18); ctx.restore();
          },
        })));
        C.push(W({ hit: 'crate:' + ab }, B(x - 3, -18, Z + 19, 40, 36, 50, TR, { top: TR, south: TR, east: TR })));
      });
    }
    return W({ name: 'car' + idx }, ...C);
  });

  const root = W({}, st, cat, ...carNodes);
  return { root, cars, crateKeys, crateLoc, catKeys, crateCat, crateOrigin };
}

