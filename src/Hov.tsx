import { createElement, useState, type CSSProperties, type ReactNode } from 'react';
import { HOVER, useMedia } from './media.ts';

type Tag = 'a' | 'button' | 'div' | 'span';

type HovProps = {
  as?: Tag;
  style?: CSSProperties;
  /** Styles merged on top of `style` while the pointer is over the element. */
  hover: CSSProperties;
  children?: ReactNode;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  [attr: string]: unknown;
};

/**
 * Element with a hover style (equivalent of the design's `style-hover`).
 * Only on devices with a real hover: on touch screens a tap would otherwise leave the
 * hover state (and the hover callbacks) stuck until the next tap elsewhere.
 */
export function Hov({ as = 'a', style, hover, children, onMouseEnter, onMouseLeave, ...rest }: HovProps) {
  const [on, setOn] = useState(false);
  const canHover = useMedia(HOVER);
  return createElement(
    as,
    {
      ...rest,
      style: on && canHover ? { ...style, ...hover } : style,
      onMouseEnter: canHover ? () => { setOn(true); onMouseEnter?.(); } : undefined,
      onMouseLeave: canHover ? () => { setOn(false); onMouseLeave?.(); } : undefined,
    },
    children,
  );
}
