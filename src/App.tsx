import Portfolio from './Portfolio.tsx';
import { HOVER, MOBILE, REDUCED_MOTION, TOUCH, useMedia } from './media.ts';
import { useI18n } from './i18n/context.ts';

/** Feeds the media flags and the language to the (class-based) page. */
export default function App() {
  const mobile = useMedia(MOBILE), touch = useMedia(TOUCH), canHover = useMedia(HOVER), reduced = useMedia(REDUCED_MOTION);
  const { t, locale, setLocale } = useI18n();
  // reduced motion: still scenes, no pipeline auto-tour
  return <Portfolio motion={!reduced} autoTour={!reduced} mobile={mobile} touch={touch} canHover={canHover} t={t} locale={locale} setLocale={setLocale} />;
}
