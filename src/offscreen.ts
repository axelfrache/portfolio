import { useCallback, useEffect, useRef } from 'react';

/*
 * Offscreen handling. While an observed element is out of view it gets a
 * `data-offscreen` attribute: index.css pauses every CSS animation inside it and,
 * for 3D scenes (`data-scene`), skips rendering the scene entirely
 * (content-visibility). The callback lets JS-driven animations stop as well.
 */
const callbacks = new Map<Element, (visible: boolean) => void>();
let io: IntersectionObserver | null = null;

function observer() {
  io ??= new IntersectionObserver(entries => entries.forEach(e => {
    const visible = e.isIntersecting;
    (e.target as HTMLElement).toggleAttribute('data-offscreen', !visible);
    callbacks.get(e.target)?.(visible);
  }), { rootMargin: '150px 0px' });
  return io;
}

export function watchOffscreen(el: Element, onChange?: (visible: boolean) => void) {
  callbacks.set(el, onChange ?? (() => {}));
  observer().observe(el);
  return () => { callbacks.delete(el); io?.unobserve(el); };
}

/** Ref callback that pauses the CSS animations of an element while it is offscreen. */
export function usePauseOffscreen<T extends HTMLElement>() {
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  return useCallback((el: T | null) => {
    stop.current?.();
    stop.current = el ? watchOffscreen(el) : null;
  }, []);
}
