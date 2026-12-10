# Vue Color Generator

Small single-page app built as a **Vue 3 + Quasar test assignment**: generate three random numbers every second, show them as decimal values and as a CSS hex color, and count updates live and with a three-second delay.

**Live demo:** https://svyatklimenko.github.io/vue-color-generator/

**Stack:** Vue 3 (`<script setup>`, Composition API), Quasar 2, TypeScript (strict), Vite, ESLint, Prettier.

## What it does

- **Start / Stop** generation of three numbers (0–255) once per second.
- The page background follows the current color. The numbers are shown as decimal values, as a hex value (`#RRGGBB`) and as R/G/B bars.
- A timeline keeps the last 12 colors.
- Two counters with a reset button: one live, and one that shows the same count three seconds behind.
- A select renders any of the three views on demand. A checkbox shows the same view three seconds behind.

## Run locally

Requirements: Node.js 18+.

```bash
npm install
npm run dev        # dev server with hot reload
npm run build      # production build into dist/spa
npm run lint       # ESLint
npm run typecheck  # vue-tsc
npm run deploy     # build, then publish dist/spa to the gh-pages branch
```

The build uses relative asset paths and hash routing, so `dist/spa` can be served from any folder: GitHub Pages, a sub-path on another site, or `npx serve dist/spa`.

## Structure

```
src/pages/IndexPage.vue          state, timers and the generation logic
src/components/CustomCard.vue    titled card wrapper
src/components/DecimalValueLayout.vue
src/components/HexValueLayout.vue
src/components/CounterLayout.vue counter value with a reset event
src/utils/color.ts               Rgb type and hex conversion
src/css/app.scss                 all styles
```

## Redesign (December 2026)

New interface based on a concept made with Nano Banana 3: the page background follows the generated color, RGB channels are shown as bars, and a timeline keeps the last 12 colors. All original features of the assignment are kept (Start/Stop, decimal and hex views, live and delayed counters with reset, a custom view with an optional delay). The Start/Stop pair is a real button group, the viewport no longer blocks zoom, and with `prefers-reduced-motion` the page background stays neutral.

After a code review the timing logic was rewritten: every color is stored with its timestamp, and the delayed values are read from the colors that are at least three seconds old. Before, quick Stop/Start clicks could leave an extra timer running, so the delayed counter counted twice as fast, and the custom view kept its own copy of the counter that drifted from the real one. Other fixes from the review: no screen-reader announcement every second, darker accent for contrast, readable timeline labels, `lang` and meta tags, a project favicon, a styled 404 page, and no unused Roboto and Material Icons fonts in the build.

## What was improved (December 2026)

- **Bug fix:** random numbers could never reach 255; the range is now inclusive.
- **Timers** are typed for the browser and cleared when the page unmounts.
- **Build** works from any sub-path (relative base + hash router) instead of a hard-coded `/ColorGeneratorApp/`.
- **Repository:** removed the committed `dist/` folder (the demo is deployed to the `gh-pages` branch), real package name and description, personal email removed from `package.json`.
- **Tooling:** TypeScript 5.9 (fixes type-check errors with current Vite typings), `typecheck` script, GitHub Actions CI for lint, type check and build.
