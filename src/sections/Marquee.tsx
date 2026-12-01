import { memo } from 'react';
import { MARQUEE } from '../data.ts';
import { LINE } from '../styles.ts';
import { usePauseOffscreen } from '../offscreen.ts';

export const Marquee = memo(function Marquee({ motion }: { motion: boolean }) {
  const pauseRef = usePauseOffscreen<HTMLDivElement>();
  return (
    <div ref={pauseRef} aria-hidden="true" style={{ borderTop: LINE(.08), borderBottom: LINE(.08), padding: '16px 0', overflow: 'hidden' }}>
      <div style={{ display: 'flex', gap: 28, width: 'max-content', animation: motion ? 'marquee 40s linear infinite' : 'none' }}>
        {[...MARQUEE, ...MARQUEE].map((t, j) => (
          <span key={j} style={{ display: 'flex', alignItems: 'center', gap: 28, whiteSpace: 'nowrap' }}>
            <span style={{ fontFamily: "'Silkscreen'", fontSize: 18, color: j % 3 === 0 ? 'var(--acc,#f5c518)' : 'var(--fg,#ecebe6)' }}>{t}</span>
            <span style={{ width: 6, height: 6, background: '#3a3d45' }} />
          </span>
        ))}
      </div>
    </div>
  );
});
