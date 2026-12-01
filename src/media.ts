import { useSyncExternalStore } from 'react';

/** Phone-sized layout. */
export const MOBILE = '(max-width: 640px)';
/** Finger input: tap targets get at least 40px. */
export const TOUCH = '(pointer: coarse)';
/** A real hover (mouse, trackpad): hover styles and hover-driven behaviour only apply there. */
export const HOVER = '(hover: hover)';
/** The visitor asked the OS for less motion. */
export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

export function useMedia(query: string) {
  return useSyncExternalStore(
    onChange => {
      const m = window.matchMedia(query);
      m.addEventListener('change', onChange);
      return () => m.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
