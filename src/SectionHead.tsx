import type { ReactNode } from 'react';
import { COL, EYEBROW, H2, HEAD_ROW, LEAD } from './styles.ts';

export function SectionHead({ n, title, lead, mb, children }: { n: string; title: string; lead?: string; mb: number; children?: ReactNode }) {
  return (
    <div style={{ ...HEAD_ROW, marginBottom: mb }}>
      <div style={COL(14)}>
        <span style={EYEBROW}>{n}</span>
        <h2 style={H2}>{title}</h2>
      </div>
      {lead && <p style={LEAD}>{lead}</p>}
      {children}
    </div>
  );
}
