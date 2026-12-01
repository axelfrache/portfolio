# Portfolio

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![three.js](https://img.shields.io/badge/three.js-r180-000000?logo=threedotjs&logoColor=white)](https://threejs.org)

Personal portfolio of Axel Frache, software engineer / DevOps apprentice. Built with React, TypeScript and Vite, with a pixel-art, isometric look.

- **Animated isometric scenes**: a construction site in the hero and the Firelink homelab, built in CSS 3D.
- **Stack train** rendered with three.js (WebGL), lazy-loaded once the page is idle.
- **Interactive sections**: delivery pipeline tour, project search and filters, light/dark theme.
- **Performance**: offscreen scenes stop rendering and their animations pause.

## Development

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev     # dev server on http://localhost:5173
npm run build   # type-check and production build in dist/
npm run lint    # oxlint
```

All content (skills, experience, projects) lives in `src/data.ts`.
