/** Clean stroke arrow drawn in SVG; inherits the text color and scales with font size. */
export function Arrow({ dir = 'up-right', size = '1em' }: { dir?: 'up-right' | 'right'; size?: number | string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}>
      {dir === 'right' ? <path d="M2.5 8h11M9 3.5 13.5 8 9 12.5" /> : <path d="M4.5 11.5l7-7M5.5 4.5h6v6" />}
    </svg>
  );
}
