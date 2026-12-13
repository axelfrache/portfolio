import { memo, type CSSProperties } from 'react';
import { Hov } from '../Hov.tsx';
import { Arrow } from '../Arrow.tsx';
import { COL, WRAP } from '../styles.ts';
import { MOBILE, useMedia } from '../media.ts';
import { useI18n } from '../i18n/context.ts';

const OUTLINE: CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 600, color: '#0d0e10', padding: '12px 19px', borderRadius: 11, border: '1.5px solid #0d0e10', whiteSpace: 'nowrap' };
const OUTLINE_HOVER: CSSProperties = { background: 'rgba(var(--ov,13,14,16),.08)', color: '#0d0e10' };

/** 06 / contact + footer (static). */
export const Contact = memo(function Contact() {
  const mobile = useMedia(MOBILE);
  const { t } = useI18n();
  return (
    <section id="contact" style={{ ...WRAP, padding: mobile ? '32px 24px 24px' : '48px 24px 32px' }}>
      <div style={{ position: 'relative', borderRadius: 24, overflow: 'hidden', background: '#f5c518', color: '#0d0e10', padding: 'clamp(32px,6vw,72px)' }}>
        <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '45%', backgroundImage: 'radial-gradient(#0d0e10 1.6px,transparent 1.8px)', backgroundSize: '14px 14px', opacity: .18, pointerEvents: 'none' }} />
        <div style={{ position: 'relative', ...COL(28) }}>
          <span style={{ fontFamily: "'Silkscreen'", fontSize: 13 }}>{t.contact.eyebrow}</span>
          <h2 style={{ margin: 0, fontWeight: 600, fontSize: 'clamp(40px,6.4vw,88px)', lineHeight: .95, letterSpacing: '-.05em', maxWidth: 820, textWrap: 'balance' }}>{t.contact.title}</h2>
          <p style={{ margin: 0, fontSize: 18, lineHeight: 1.55, maxWidth: 520 }}>{t.contact.text}</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Hov href="https://github.com/axelfrache" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 600, background: 'var(--bg,#0d0e10)', color: 'var(--fg,#ecebe6)', padding: '13px 20px', borderRadius: 11, whiteSpace: 'nowrap' }} hover={{ background: '#25262a', color: 'var(--fg,#ecebe6)' }}>GitHub <Arrow /></Hov>
            <Hov href="https://fr.linkedin.com/in/axel-frache" style={OUTLINE} hover={OUTLINE_HOVER}>LinkedIn <Arrow /></Hov>
            <Hov href="https://blog.axelfrache.com" style={OUTLINE} hover={OUTLINE_HOVER}>Blog <Arrow /></Hov>
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', padding: '28px 4px 8px', fontFamily: "'Geist Mono'", fontSize: 12, color: 'var(--faint,#6f6e69)' }}>
        <span>© 2026 Axel Frache</span>
        <span>Montpellier</span>
      </div>
    </section>
  );
});
