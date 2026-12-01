# Portfolio — Axel Frache

Portage React + TypeScript + Vite du design « Portfolio Chantier v2 » (Claude Design).

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # sortie dans dist/
```

## Structure

- `src/data.ts` — tout le contenu (étapes du pipeline, stack, parcours, homelab, projets, thèmes)
- `src/Portfolio.tsx` — nav, hero et les scènes isométriques : chantier et homelab en CSS 3D, pilotées en impératif
- `src/train/` — le train de la stack, rendu en WebGL (three.js, chargé à la demande) :
  `build.ts` décrit la scène (mêmes boîtes et fonds CSS qu'avant), `paint.ts` peint ces fonds CSS dans des textures,
  `anim.ts` réémule les timings CSS/WAAPI, `TrainScene.ts` fait le rendu, les animations et le survol/clic
- `src/sections/` — sections mémoïsées qui gèrent leur propre état (pipeline, projets) ou sont statiques
- `src/offscreen.ts` — met en pause les animations (CSS et boucle JS) des éléments hors écran
- `src/Hov.tsx`, `src/SectionHead.tsx`, `src/styles.ts`, `src/util.ts` — composants et helpers partagés

## Notes de performance

- Le train était trop lourd en CSS 3D (~800 plans triés par le navigateur à chaque frame, même au scroll) :
  il est rendu en WebGL avec exactement la même projection (`rotateX(60deg) rotateZ(30deg)` orthographique)
  et un depth buffer. Les bulles (« tchou tchou », « miaou », étiquette) restent en HTML.

- Chaque face des boîtes 3D est orientée vers l'extérieur (`scaleZ(-1)` sur les faces sud/est/dessous,
  invisible à l'écran) et a `backface-visibility: hidden` : le compositeur ignore les faces de dos,
  soit environ la moitié des plans à trier/dessiner.
- Hors écran, une scène n'est plus rendue (`content-visibility: hidden`), ses animations CSS sont en
  pause, et la boucle `requestAnimationFrame` s'arrête quand aucune scène animée n'est visible.
- Les styles écrits à chaque frame passent par `set()`, qui n'écrit que si la valeur change.
