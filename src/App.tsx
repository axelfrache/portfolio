import Portfolio from './Portfolio.tsx';
import { HOVER, MOBILE, TOUCH, useMedia } from './media.ts';

/** Feeds the media flags to the (class-based) page. */
export default function App() {
  const mobile = useMedia(MOBILE), touch = useMedia(TOUCH), canHover = useMedia(HOVER);
  return <Portfolio mobile={mobile} touch={touch} canHover={canHover} />;
}
