import { memo, useState } from 'react';
import { Hov } from '../Hov.tsx';
import { PMAX, PROJECTS, PTECH, PTYPES, type Project, type ProjectType } from '../data.ts';
import { hash, rng, shade } from '../util.ts';
import { CARD, COL, HOVER_BG, LINE, TAG, UNSET, WRAP, icon, sectionPad, tapTarget } from '../styles.ts';
import { MOBILE, TOUCH, useMedia } from '../media.ts';
import { SectionHead } from '../SectionHead.tsx';
import { useI18n } from '../i18n/context.ts';

function pixelArt(p: Project) {
  const r = rng(hash(p.name)), cols = 34, rows = 12, cells = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const t = (x / cols) * 0.9 + r() * 0.5 - (y / rows) * 0.15;
    const v = r();
    let bg = 'transparent';
    if (t > 0.55 && v > 0.25) bg = p.color;
    else if (t > 0.38 && v > 0.55) bg = shade(p.color, 0.55);
    else if (v > 0.93) bg = 'rgba(var(--ln,255,255,255),.08)';
    cells.push(<div key={x + '-' + y} style={{ background: bg }} />);
  }
  return <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: `repeat(${cols},1fr)`, gridTemplateRows: `repeat(${rows},1fr)`, gap: 2, padding: 2 }}>{cells}</div>;
}
/** Deterministic covers, built once. */
const ART = Object.fromEntries(PROJECTS.map(p => [p.name, pixelArt(p)]));

/** 05 / projets. Owns the search/filter state so typing only re-renders this section. */
export const Projects = memo(function Projects() {
  const [filter, setFilter] = useState<'all' | ProjectType>('all');
  const [tech, setTech] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const mobile = useMedia(MOBILE), touch = useMedia(TOUCH);
  const { t } = useI18n();
  const tag = (tg: string) => t.projects.tags[tg] ?? tg;
  const q = query.trim().toLowerCase();
  // search runs on the displayed language
  const matched = PROJECTS.filter(p => {
    const txt = t.projects.items[p.name];
    return (filter === 'all' || p.type === filter) && (!tech || p.tags.includes(tech))
      && (!q || [p.name, txt.desc, txt.role, ...p.tags.map(tag)].join(' ').toLowerCase().includes(q));
  });

  return (
    <section id="projets" style={{ ...WRAP, padding: sectionPad(mobile) }}>
      <SectionHead n={t.projects.eyebrow} title={t.projects.title} mb={24}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, flex: '0 1 340px', minWidth: 240, padding: '0 14px', height: 44, borderRadius: 12, background: 'var(--card,#141518)', border: LINE(.12), cursor: 'text' }}>
          <span style={{ position: 'relative', width: 14, height: 14, flex: 'none' }}>
            <span style={{ position: 'absolute', left: 0, top: 0, width: 8, height: 8, border: '2px solid var(--faint,#6f6e69)' }} />
            <span style={{ position: 'absolute', right: 0, bottom: 0, width: 5, height: 2, background: 'var(--faint,#6f6e69)', transform: 'rotate(45deg)', transformOrigin: 'right' }} />
          </span>
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder={t.projects.search} aria-label={t.projects.search} style={{ all: 'unset', flex: 1, minWidth: 0, fontSize: 15, color: 'var(--fg,#ecebe6)' }} />
        </label>
      </SectionHead>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', padding: 4, borderRadius: 12, background: 'var(--card,#141518)', border: LINE(.08) }}>
          {PTYPES.map(f => (
            <button key={f} onClick={() => setFilter(f)} style={tapTarget(touch, { ...UNSET, fontSize: 14, fontWeight: 500, padding: '7px 12px', borderRadius: 8, background: f === filter ? 'var(--fg,#ecebe6)' : 'transparent', color: f === filter ? 'var(--bg,#0d0e10)' : 'var(--muted,#a3a29c)' })}>{t.projects.filters[f]}</button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {PTECH.map(tk => {
            const on = tk === tech;
            return (
              <Hov as="button" key={tk} onClick={() => setTech(on ? null : tk)} style={tapTarget(touch, { ...UNSET, fontFamily: "'Geist Mono'", fontSize: 13, padding: '6px 11px', borderRadius: 8, border: '1px solid ' + (on ? '#f5c518' : 'rgba(var(--ln,255,255,255),.12)'), background: on ? 'rgba(245,197,24,.14)' : 'transparent', color: on ? 'var(--acc,#f5c518)' : 'var(--muted,#a3a29c)' })} hover={{ borderColor: 'rgba(245,197,24,.6)' }}>{tk}</Hov>
            );
          })}
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,340px),1fr))', gap: 14 }}>
        {matched.slice(0, PMAX).map(p => (
          <Hov as="div" key={p.name} style={{ display: 'flex', flexDirection: 'column', ...CARD, overflow: 'hidden', color: 'var(--fg,#ecebe6)', transition: 'border-color .2s,transform .2s' }} hover={{ borderColor: 'rgba(245,197,24,.5)', transform: 'translateY(-3px)' }}>
            <div style={{ position: 'relative', height: 150, background: 'var(--bg,#0d0e10)', overflow: 'hidden' }}>
              {ART[p.name]}
              <span style={{ position: 'absolute', left: 14, top: 14, fontFamily: "'Geist Mono'", fontSize: 11, padding: '4px 8px', borderRadius: 6, background: 'rgba(var(--ov,13,14,16),.75)', backdropFilter: 'blur(6px)', color: 'var(--fg,#ecebe6)' }}>{t.projects.items[p.name].role}</span>
            </div>
            <div style={{ padding: '20px 22px 22px', ...COL(10), flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <Hov href={p.url} target="_blank" rel="noopener" style={tapTarget(touch, { fontSize: 22, fontWeight: 600, letterSpacing: '-.03em', color: 'var(--fg,#ecebe6)', justifyContent: 'flex-start' })} hover={{ color: 'var(--acc,#f5c518)' }}>{p.name}</Hov>
              </div>
              <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: 'var(--muted,#a3a29c)', textWrap: 'pretty', flex: 1 }}>{t.projects.items[p.name].desc}</p>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                {p.tags.map(tg => <span key={tg} style={TAG}>{tag(tg)}</span>)}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8, paddingTop: 14, borderTop: LINE(.07) }}>
                <Hov href={p.url} target="_blank" rel="noopener" style={tapTarget(touch, { display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 500, padding: '7px 12px', borderRadius: 9, border: LINE(.14), color: 'var(--fg,#ecebe6)' })} hover={{ ...HOVER_BG, color: 'var(--fg,#ecebe6)' }}>
                  {p.url.includes('github.com') ? 'GitHub' : t.projects.article} <span style={{ fontFamily: "'Silkscreen'", fontSize: 12 }}>↗</span>
                </Hov>
                {p.live && (
                  <Hov href={p.live} target="_blank" rel="noopener" style={tapTarget(touch, { display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 600, padding: '7px 12px', borderRadius: 9, background: '#f5c518', color: '#0d0e10', boxShadow: 'inset 0 -2px 0 #c99a00' })} hover={{ background: '#ffd83d', color: '#0d0e10' }}>
                    <span style={{ width: 7, height: 7, background: '#0d0e10' }} />{p.liveLabel} <span style={{ fontFamily: "'Silkscreen'", fontSize: 12 }}>↗</span>
                  </Hov>
                )}
              </div>
            </div>
          </Hov>
        ))}
      </div>
      {matched.length === 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: '48px 24px', borderRadius: 20, border: '1px dashed rgba(var(--ln,255,255,255),.14)', textAlign: 'center' }}>
          <span style={{ fontFamily: "'Silkscreen'", fontSize: 14, color: 'var(--muted,#a3a29c)' }}>{t.projects.notFound}</span>
          <Hov as="button" onClick={() => { setFilter('all'); setTech(null); setQuery(''); }} style={tapTarget(touch, { ...UNSET, fontSize: 14, fontWeight: 500, padding: '8px 14px', borderRadius: 9, border: LINE(.14) })} hover={HOVER_BG}>{t.projects.reset}</Hov>
        </div>
      )}
      <Hov href="https://github.com/axelfrache?tab=repositories" target="_blank" rel="noopener" style={{ position: 'relative', overflow: 'hidden', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20, flexWrap: 'wrap', marginTop: 20, padding: '28px 28px 28px 32px', borderRadius: 20, background: 'var(--card,#141518)', border: LINE(.1), color: 'var(--fg,#ecebe6)' }} hover={{ borderColor: 'rgba(245,197,24,.6)', color: 'var(--fg,#ecebe6)' }}>
        <span style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '40%', backgroundImage: 'radial-gradient(rgba(245,197,24,.5) 1.5px,transparent 1.8px)', backgroundSize: '14px 14px', opacity: .25, pointerEvents: 'none', maskImage: 'linear-gradient(90deg,transparent,#000)' }} />
        <span style={{ position: 'relative', ...COL(6) }}>
          <span style={{ fontSize: 'clamp(22px,2.6vw,30px)', fontWeight: 600, letterSpacing: '-.03em', lineHeight: 1.1 }}>{t.projects.rest.title}</span>
          <span style={{ fontSize: 15, color: 'var(--muted,#a3a29c)' }}>{t.projects.rest.text}</span>
        </span>
        <span style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 10, fontSize: 15, fontWeight: 600, padding: '13px 18px', borderRadius: 11, background: '#f5c518', color: '#0d0e10', boxShadow: 'inset 0 -3px 0 #c99a00', whiteSpace: 'nowrap' }}>
          <span style={icon('url(https://cdn.simpleicons.org/github/0d0e10)', 16)} />{t.projects.rest.cta} <span style={{ fontFamily: "'Silkscreen'" }}>↗</span>
        </span>
      </Hov>
    </section>
  );
});
