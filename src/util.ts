export const shade = (col: string, f: number) => {
  let r: number, g: number, b: number;
  if (col[0] === '#') { const n = parseInt(col.slice(1), 16); r = n >> 16; g = (n >> 8) & 255; b = n & 255; }
  else [r, g, b] = (col.match(/\d+/g) ?? []).map(Number);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, '0');
  return '#' + c(r) + c(g) + c(b);
};

export const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 2147483647, 7);

/** easeInOutQuad */
export const ease2 = (p: number) => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
