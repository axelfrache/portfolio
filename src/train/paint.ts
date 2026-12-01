/*
 * Paints CSS `background` values (the subset used by the train scene) on a 2D canvas,
 * so the WebGL faces look exactly like the former DOM faces:
 * solid colors, linear-gradient / repeating-linear-gradient with hard or soft stops,
 * several comma-separated layers, and var(--x, fallback).
 */

type Ctx = CanvasRenderingContext2D;

/** Splits on commas that are not inside parentheses. */
function splitTop(s: string): string[] {
  const out: string[] = []; let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** Splits on spaces that are not inside parentheses. */
function splitSpaces(s: string): string[] {
  const out: string[] = []; let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (/\s/.test(ch) && depth === 0) { if (cur) out.push(cur); cur = ''; } else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}

function length(tok: string, total: number): number {
  if (tok.endsWith('%')) return parseFloat(tok) / 100 * total;
  if (tok.endsWith('px')) return parseFloat(tok);
  const n = parseFloat(tok);
  if (n === 0) return 0;
  throw new Error('unsupported length ' + tok);
}

interface Stop { color: string; pos: number | null }

/** Resolves stops to absolute positions along a gradient line of length L (CSS rules). */
function resolveStops(args: string[], L: number): { color: string; pos: number }[] {
  const raw: Stop[] = [];
  for (const a of args) {
    const [color, ...pos] = splitSpaces(a);
    if (pos.length === 0) raw.push({ color, pos: null });
    for (const p of pos) raw.push({ color, pos: length(p, L) });
  }
  if (raw[0].pos == null) raw[0].pos = 0;
  if (raw[raw.length - 1].pos == null) raw[raw.length - 1].pos = L;
  let max = -Infinity;
  for (const s of raw) if (s.pos != null) { s.pos = Math.max(s.pos, max); max = s.pos; }
  for (let i = 0; i < raw.length; i++) {
    if (raw[i].pos != null) continue;
    let j = i; while (raw[j].pos == null) j++;
    const p0 = raw[i - 1].pos!, p1 = raw[j].pos!;
    for (let k = i; k < j; k++) raw[k].pos = p0 + (p1 - p0) * (k - i + 1) / (j - i + 1);
  }
  return raw as { color: string; pos: number }[];
}

function paintGradient(ctx: Ctx, fn: string, body: string, w: number, h: number) {
  const args = splitTop(body);
  let angle = 180;
  if (/^-?[\d.]+deg$/.test(args[0])) angle = parseFloat(args.shift()!);
  else if (args[0].startsWith('to ')) throw new Error('unsupported gradient direction ' + args[0]);
  const th = angle * Math.PI / 180;
  const dx = Math.sin(th), dy = -Math.cos(th);
  const L = Math.abs(w * dx) + Math.abs(h * dy);
  const sx = w / 2 - dx * L / 2, sy = h / 2 - dy * L / 2; // start of the gradient line
  const stops = resolveStops(args, L);
  const make = (a: number, b: number) => {
    const g = ctx.createLinearGradient(sx + dx * a, sy + dy * a, sx + dx * b, sy + dy * b);
    for (const s of stops) g.addColorStop(Math.min(1, Math.max(0, (s.pos - a) / ((b - a) || 1))), s.color);
    return g;
  };
  if (fn === 'linear-gradient') {
    ctx.fillStyle = make(0, L);
    ctx.fillRect(0, 0, w, h);
    return;
  }
  // repeating: tile the [first, last] period along the line (axis-aligned only, which is all we need)
  const first = stops[0].pos, period = stops[stops.length - 1].pos - first;
  if (period <= 0) { ctx.fillStyle = stops[stops.length - 1].color; ctx.fillRect(0, 0, w, h); return; }
  if (Math.abs(dx) > 1e-9 && Math.abs(dy) > 1e-9) throw new Error('unsupported repeating angle ' + angle);
  for (let k = Math.floor(-first / period) - 1; first + k * period < L; k++) {
    const a = first + k * period, b = a + period;
    const g = ctx.createLinearGradient(sx + dx * a, sy + dy * a, sx + dx * b, sy + dy * b);
    for (const s of stops) g.addColorStop((s.pos - first) / period, s.color);
    ctx.fillStyle = g;
    const x0 = sx + dx * a, x1 = sx + dx * b, y0 = sy + dy * a, y1 = sy + dy * b;
    if (Math.abs(dx) > 1e-9) ctx.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), h);
    else ctx.fillRect(0, Math.min(y0, y1), w, Math.abs(y1 - y0));
  }
}

/** Replaces var(--name, fallback) with the given values. */
export function resolveVars(bg: string, vars: Record<string, string>) {
  return bg.replace(/var\(--([\w-]+),([^)]*)\)/g, (_, n: string, fb: string) => vars[n] ?? fb);
}

/** Paints a CSS `background` value on a w×h box (CSS px; scale the context beforehand). */
export function paintBackground(ctx: Ctx, bg: string, w: number, h: number) {
  const layers = splitTop(bg);
  for (let i = layers.length - 1; i >= 0; i--) { // last layer is the bottom one
    const l = layers[i];
    const m = /^(repeating-linear-gradient|linear-gradient)\((.*)\)$/s.exec(l);
    if (m) paintGradient(ctx, m[1], m[2], w, h);
    else { ctx.fillStyle = l; ctx.fillRect(0, 0, w, h); }
  }
}

/** `box-shadow: inset 0 0 0 2px rgba(0,0,0,.2)` */
export function paintFrame(ctx: Ctx, w: number, h: number) {
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.rect(2, 2, Math.max(0, w - 4), Math.max(0, h - 4));
  ctx.fillStyle = 'rgba(0,0,0,.2)';
  ctx.fill('evenodd');
}

/**
 * The DOM `lbl()`: a single line of Silkscreen text, centered in the face, inside a
 * `scaleY(-1)` wrapper (south faces are seen from their back side).
 */
export function paintLabel(ctx: Ctx, txt: string, color: string, size: number, w: number, h: number) {
  ctx.save();
  ctx.translate(0, h); ctx.scale(1, -1);
  ctx.font = `${size}px Silkscreen`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const m = ctx.measureText(txt);
  const asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
  ctx.fillText(txt, w / 2, h / 2 - (asc + desc) / 2 + asc); // centered line box, like flex centering
  ctx.restore();
}
