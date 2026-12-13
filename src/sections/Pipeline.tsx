import { memo, useEffect, useState } from 'react';
import { Hov } from '../Hov.tsx';
import { Arrow } from '../Arrow.tsx';
import { STAGES, TPAL, TRUCK, iconUrl } from '../data.ts';
import { COL, LINE, UNSET, WRAP, icon } from '../styles.ts';
import { SectionHead } from '../SectionHead.tsx';
import { usePauseOffscreen } from '../offscreen.ts';
import { MOBILE, useMedia } from '../media.ts';
import { useI18n } from '../i18n/context.ts';

/** Pixel truck: static cells, built once. */
const TRUCK_CELLS = TRUCK.flatMap((row, r) => [...row].map((ch, c) => <div key={r + '-' + c} style={{ background: TPAL[ch] || 'transparent' }} />));

const Truck = memo(function Truck({ stage, motion }: { stage: number; motion: boolean }) {
  return (
    <div style={{ position: 'absolute', bottom: 10, left: `${stage * 25}%`, transform: 'translateX(-50%)', transition: 'left 1.1s cubic-bezier(.6,0,.3,1)' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(18,4px)', gridAutoRows: '4px', animation: motion ? 'rumble .3s steps(2) infinite' : 'none' }}>{TRUCK_CELLS}</div>
    </div>
  );
});

/** 01 / pipeline. Owns the stage state so the auto-tour only re-renders this section. */
export const Pipeline = memo(function Pipeline({ ink, motion, autoTour }: { ink: string; motion: boolean; autoTour: boolean }) {
  const [stage, setStage] = useState(0);
  const [manual, setManual] = useState(false);
  const pauseRef = usePauseOffscreen<HTMLDivElement>();
  const mobile = useMedia(MOBILE);
  const { t } = useI18n();
  useEffect(() => {
    if (manual || !autoTour) return;
    const timer = setInterval(() => setStage(s => (s + 1) % STAGES.length), 3400);
    return () => clearInterval(timer);
  }, [manual, autoTour]);
  const cur = STAGES[stage], txt = t.pipeline.stages[cur.k];

  return (
    <section id="pipeline" style={{ ...WRAP, padding: mobile ? '56px 24px 48px' : '96px 24px 72px' }}>
      <SectionHead n={t.pipeline.eyebrow} title={t.pipeline.title} mb={36} lead={t.pipeline.lead} />
      <div style={{ borderRadius: 20, border: LINE(.08), background: 'linear-gradient(180deg,var(--card,#16171a),var(--card2,#111215))', overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,minmax(0,1fr))', borderBottom: LINE(.08) }}>
          {STAGES.map((s, idx) => {
            const on = idx === stage;
            return (
              <button key={s.id} onClick={() => { setStage(idx); setManual(true); }} style={{ ...UNSET, display: 'flex', flexDirection: 'column', gap: 8, padding: mobile ? '16px 2px 14px' : '18px 18px 16px', alignItems: mobile ? 'center' : undefined, minWidth: 0, borderRight: LINE(.06), background: on ? 'rgba(245,197,24,.06)' : 'transparent', position: 'relative' }}>
                {!mobile && <span style={{ fontFamily: "'Geist Mono'", fontSize: 12, color: 'var(--faint,#6f6e69)' }}>{s.id}</span>}
                <span style={{ fontFamily: "'Silkscreen'", fontSize: mobile ? 10 : 'clamp(11px,1.5vw,17px)', maxWidth: '100%', color: on ? 'var(--acc,#f5c518)' : 'var(--fg,#ecebe6)', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.k}</span>
                <span style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, background: on ? s.c : 'transparent' }} />
              </button>
            );
          })}
        </div>
        <div ref={pauseRef} aria-hidden="true" style={{ position: 'relative', height: 92, margin: '0 10%', borderBottom: '2px dashed rgba(var(--ln,255,255,255),.12)' }}>
          <Truck stage={stage} motion={motion} />
        </div>
        <div style={{ padding: mobile ? 20 : 28, ...COL(mobile ? 24 : 28) }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,340px),1fr))', gap: '28px 40px', alignItems: 'start' }}>
            <div style={COL(18)}>
              <div style={COL(10)}>
                <h3 style={{ margin: 0, fontSize: 30, fontWeight: 600, letterSpacing: '-.03em' }}>{txt.t}</h3>
                <p style={{ margin: 0, fontSize: 16, lineHeight: 1.6, maxWidth: 500, color: 'var(--muted,#a3a29c)', textWrap: 'pretty' }}>{txt.d}</p>
              </div>
              {txt.talk && cur.talkUrl && (
                <Hov href={cur.talkUrl} target="_blank" rel="noopener" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 14px 12px 12px', borderRadius: 12, background: 'rgba(245,197,24,.07)', border: '1px solid rgba(245,197,24,.35)', color: 'var(--fg,#ecebe6)', maxWidth: 500 }} hover={{ background: 'rgba(245,197,24,.14)', color: 'var(--fg,#ecebe6)' }}>
                  <span style={{ flex: 'none', width: 44, height: 44, borderRadius: 8, background: '#f5c518', display: 'grid', placeItems: 'center' }}>
                    <span style={{ width: 0, height: 0, borderLeft: '13px solid #0d0e10', borderTop: '8px solid transparent', borderBottom: '8px solid transparent', marginLeft: 3 }} />
                  </span>
                  <span style={{ ...COL(3), minWidth: 0 }}>
                    <span style={{ fontFamily: "'Silkscreen'", fontSize: 11, color: 'var(--acc,#f5c518)' }}>{txt.talk.ev}</span>
                    <span style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.3 }}>{txt.talk.t}</span>
                  </span>
                  <span style={{ marginLeft: 'auto', fontFamily: "'Geist Mono'", fontSize: 13, color: 'var(--muted,#a3a29c)', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 6 }}>{t.pipeline.watch} <Arrow /></span>
                </Hov>
              )}
            </div>
            <div style={COL(16)}>
              {cur.groups.map((items, gi) => (
                <div key={gi} style={COL(8)}>
                  <span style={{ fontFamily: "'Geist Mono'", fontSize: 12, color: 'var(--faint,#6f6e69)', textTransform: 'uppercase', letterSpacing: '.06em' }}>{txt.groups[gi]}</span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {items.map(([n, slug]) => (
                      <span key={n} style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: "'Geist Mono'", fontSize: 13, padding: '7px 12px 7px 10px', borderRadius: 8, background: 'rgba(var(--ln,255,255,255),.05)', border: LINE(.1) }}>
                        <span style={icon('url(' + iconUrl(slug, ink) + ')', 15)} />{n}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div style={{ ...COL(12), paddingTop: 24, borderTop: LINE(.08) }}>
            <span style={{ fontFamily: "'Silkscreen'", fontSize: 12, color: 'var(--faint,#6f6e69)' }}>{t.pipeline.practiced}</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,220px),1fr))', gap: 10 }}>
              {txt.proofs.map(([n, c]) => (
                <div key={n} style={{ ...COL(6), padding: '14px 16px', borderRadius: 12, background: 'var(--card2,#111215)', border: LINE(.08) }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 600 }}><span style={{ width: 7, height: 7, background: cur.c, flex: 'none' }} />{n}</span>
                  <span style={{ fontSize: 14, lineHeight: 1.5, color: 'var(--muted,#a3a29c)', textWrap: 'pretty' }}>{c}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
