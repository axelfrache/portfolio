import { createElement, useState, type CSSProperties, type ReactNode } from 'react';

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

/** Element with a hover style (equivalent of the design's `style-hover`). */
export function Hov({ as = 'a', style, hover, children, onMouseEnter, onMouseLeave, ...rest }: HovProps) {
  const [on, setOn] = useState(false);
  return createElement(
    as,
    {
      ...rest,
      style: on ? { ...style, ...hover } : style,
      onMouseEnter: () => { setOn(true); onMouseEnter?.(); },
      onMouseLeave: () => { setOn(false); onMouseLeave?.(); },
    },
    children,
  );
}
