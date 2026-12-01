import { memo } from 'react';
import { TRACKS } from '../data.ts';
import { CARD, COL, PX_SQ, TAG, WRAP, sectionPad } from '../styles.ts';
import { SectionHead } from '../SectionHead.tsx';
import { MOBILE, useMedia } from '../media.ts';
import { useI18n } from '../i18n/context.ts';

function progress() {
  const start = +new Date('2024-09-01'), end = +new Date('2027-09-01');
  const p = Math.max(0, Math.min(1, (Date.now() - start) / (end - start)));
  const n = 30, on = Math.round(p * n);
  return {
    pct: Math.round(p * 100),
    bar: <div style={{ display: 'flex', gap: 3 }}>{Array.from({ length: n }, (_, j) => <span key={j} style={{ flex: 1, height: 12, background: j < on ? '#f5c518' : 'rgba(var(--ln,255,255,255),.08)' }} />)}</div>,
  };
}

/** 03 / parcours (static). */
export const Parcours = memo(function Parcours() {
  const prog = progress();
  const mobile = useMedia(MOBILE);
  const { t } = useI18n();
  return (
    <section id="parcours" style={{ ...WRAP, padding: sectionPad(mobile) }}>
      <SectionHead n={t.parcours.eyebrow} title={t.parcours.title} mb={40}>
        <div style={{ ...COL(8), minWidth: 260, flex: '0 1 360px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: "'Geist Mono'", fontSize: 12, color: 'var(--muted,#a3a29c)' }}><span>{t.parcours.degree}</span><span>{t.parcours.percent(prog.pct)}</span></div>
          {prog.bar}
        </div>
      </SectionHead>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,440px),1fr))', gap: 14 }}>
        {TRACKS.map(tr => {
          const txt = t.parcours.tracks[tr.key];
          return (
          <div key={tr.key} style={{ ...CARD, padding: '24px 24px 8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 22 }}>
              <span style={{ width: 10, height: 10, background: tr.color, ...PX_SQ }} />
              <span style={{ fontFamily: "'Silkscreen'", fontSize: 14 }}>{txt.name}</span>
            </div>
            {tr.items.map((it, j) => {
              const tx = txt.items[j];
              const date = it.to ? `${it.from} - ${it.to === 'now' ? t.parcours.present : it.to}` : String(it.from);
              return (
              <div key={j} style={{ display: 'grid', gridTemplateColumns: '20px minmax(0,1fr)', gap: 16 }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <span style={{ width: 12, height: 12, marginTop: 4, flex: 'none', background: it.now ? tr.color : 'transparent', border: '2px solid ' + tr.color, boxSizing: 'border-box' }} />
                  <span style={{ flex: 1, width: 2, background: j === tr.items.length - 1 ? 'transparent' : 'rgba(var(--ln,255,255,255),.1)', margin: '4px 0' }} />
                </div>
                <div style={{ ...COL(6), paddingBottom: 24 }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span style={{ fontFamily: "'Geist Mono'", fontSize: 12, color: 'var(--muted,#a3a29c)' }}>{date}</span>
                    {it.now && <span style={{ fontFamily: "'Silkscreen'", fontSize: 10, padding: '2px 6px', background: '#5fd068', color: '#0d0e10', whiteSpace: 'nowrap' }}>{t.parcours.current}</span>}
                  </div>
                  <span style={{ fontSize: 19, fontWeight: 600, letterSpacing: '-.02em', lineHeight: 1.25 }}>{tx.t}</span>
                  <span style={{ fontSize: 14, color: 'var(--sub,#c9c8c2)' }}>{tx.org}</span>
                  {tx.d && <span style={{ fontSize: 15, lineHeight: 1.55, color: 'var(--muted,#a3a29c)', textWrap: 'pretty', marginTop: 2 }}>{tx.d}</span>}
                  {it.tags && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                      {it.tags.map(tg => <span key={tg} style={TAG}>{tg}</span>)}
                    </div>
                  )}
                </div>
              </div>
              );
            })}
          </div>
          );
        })}
      </div>
    </section>
  );
});
