import type { ReactNode } from 'react';
import { COL, EYEBROW, H2, HEAD_ROW, LEAD } from './styles.ts';
import { MOBILE, useMedia } from './media.ts';

export function SectionHead({ n, title, lead, mb, children }: { n: string; title: string; lead?: string; mb: number; children?: ReactNode }) {
  const mobile = useMedia(MOBILE);
  return (
    <div style={{ ...HEAD_ROW, marginBottom: mobile ? Math.min(mb, 24) : mb }}>
      <div style={COL(14)}>
        <span style={EYEBROW}>{n}</span>
        <h2 style={H2}>{title}</h2>
      </div>
      {lead && <p style={LEAD}>{lead}</p>}
      {children}
    </div>
  );
}
