import type { CSSProperties } from 'react';

/* Shared inline styles of the page. */
export const WRAP: CSSProperties = { maxWidth: 1160, margin: '0 auto' };
export const EYEBROW: CSSProperties = { fontFamily: "'Silkscreen'", fontSize: 13, color: 'var(--acc,#f5c518)' };
export const H2: CSSProperties = { margin: 0, fontWeight: 600, fontSize: 'clamp(32px,4.4vw,56px)', lineHeight: 1, letterSpacing: '-.04em' };
export const LEAD: CSSProperties = { margin: 0, maxWidth: 380, color: 'var(--muted,#a3a29c)', fontSize: 16, lineHeight: 1.55 };
export const HEAD_ROW: CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24, flexWrap: 'wrap' };
export const COL = (gap: number): CSSProperties => ({ display: 'flex', flexDirection: 'column', gap });
export const LINE = (a: number) => `1px solid rgba(var(--ln,255,255,255),${a})`;
export const TAG: CSSProperties = { fontFamily: "'Geist Mono'", fontSize: 12, padding: '3px 8px', borderRadius: 6, background: 'rgba(var(--ln,255,255,255),.05)', color: 'var(--sub,#c9c8c2)' };
export const PX_SQ: CSSProperties = { boxShadow: 'inset -3px -3px 0 rgba(0,0,0,.25)' };
export const SCENE_BOX: CSSProperties = { position: 'relative', width: '100%', borderRadius: 20, border: LINE(.08), background: 'radial-gradient(ellipse at 50% 45%,var(--sc1,#191b1f),var(--sc2,#0f1013) 75%)', overflow: 'hidden' };
export const UNSET: CSSProperties = { all: 'unset', cursor: 'pointer' };
export const HOVER_BG: CSSProperties = { background: 'rgba(var(--ln,255,255,255),.06)' };
export const CARD: CSSProperties = { borderRadius: 20, border: LINE(.08), background: 'var(--card,#141518)' };
export const icon = (css: string, size: number): CSSProperties => ({ width: size, height: size, display: 'block', background: css + ' center/contain no-repeat' });

/** Vertical rhythm of the sections: tighter on phones. */
export const sectionPad = (mobile: boolean, desktop = '72px 24px') => (mobile ? '48px 24px' : desktop);
/** Minimum tap target on touch screens. */
export const TAP = 40;
/** On touch screens, makes an element at least TAP px tall (content vertically centered). */
export const tapTarget = (touch: boolean, s: CSSProperties): CSSProperties =>
  touch ? { ...s, minHeight: TAP, boxSizing: 'border-box', display: s.display ?? 'flex', alignItems: 'center', justifyContent: s.justifyContent ?? 'center' } : s;
