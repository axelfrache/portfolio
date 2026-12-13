import type { LabId, ProjectType, StageKey, TrackKey } from '../data.ts';

export type Locale = 'en' | 'fr';

export interface StageText {
  t: string;
  d: string;
  /** labels of the stage's tool groups, same order as STAGES[i].groups */
  groups: string[];
  proofs: [name: string, comment: string][];
  talk?: { ev: string; t: string };
}

/** Shape every dictionary must follow (TypeScript rejects a missing or extra key). */
export interface Messages {
  meta: { title: string; description: string };
  nav: {
    links: Record<'pipeline' | 'stack' | 'parcours' | 'homelab' | 'projets', string>;
    contact: string;
    language: string;
    theme: string;
  };
  hero: { location: string; intro: string; cta: string; caption: string; bubbles: [string, string, string] };
  pipeline: { eyebrow: string; title: string; lead: string; practiced: string; watch: string; stages: Record<StageKey, StageText> };
  stack: {
    eyebrow: string; title: string; leadHover: string; leadTouch: string;
    running: string; docked: string; pause: string; resume: string;
    crates: (n: number) => string;
    wagon: (k: string, stage: string) => string;
    ctx: Record<string, string>;
    studies: string;
    train: { station: string; choo: string; meow: string };
    /** screen-reader description of the train scene */
    sceneLabel: string;
  };
  parcours: {
    eyebrow: string; title: string; degree: string; current: string; present: string;
    percent: (p: number) => string;
    tracks: Record<TrackKey, { name: string; items: { t: string; org: string; d?: string }[] }>;
  };
  homelab: { eyebrow: string; title: string; lead: string; actionHover: string; actionTouch: string; tags: string[]; zones: Record<LabId, { t: string; d: string }> };
  projects: {
    eyebrow: string; title: string; search: string;
    filters: Record<'all' | ProjectType, string>;
    notFound: string; reset: string; article: string;
    rest: { title: string; text: string; cta: string };
    items: Record<string, { role: string; desc: string }>;
    /** display names of some tags (default: the tag itself) */
    tags: Record<string, string>;
  };
  contact: { eyebrow: string; title: string; text: string };
}
