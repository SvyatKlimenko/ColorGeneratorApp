# Vue Color Generator

Small single-page app built as a **Vue 3 + Quasar test assignment**: generate three random numbers every second, show them as decimal values and as a CSS hex color, and count updates live and with a three-second delay.

**Live demo:** https://svyatklimenko.github.io/vue-color-generator/

**Stack:** Vue 3 (`<script setup>`, Composition API), Quasar 2, TypeScript (strict), Vite, ESLint, Prettier.

## What it does

- **Start / Stop** generation of three numbers (0–255) once per second.
- Shows the numbers as decimal values and as a colored hex value (`#rrggbb`).
- Two counters with a reset button: one live, one that starts and stops three seconds later.
- A select renders any of the three views on demand; a checkbox shows the same view with a three-second delay.

## Run locally

Requirements: Node.js 18+.

```bash
npm install
npm run dev        # dev server with hot reload
npm run build      # production build into dist/spa
npm run lint       # ESLint
npm run typecheck  # vue-tsc
```

The build uses relative asset paths and hash routing, so `dist/spa` can be served from any folder: GitHub Pages, a sub-path on another site, or `npx serve dist/spa`.

## Structure

```
src/pages/IndexPage.vue          state, timers and the generation logic
src/components/CustomCard.vue    titled card wrapper
src/components/DecimalValueLayout.vue
src/components/HexValueLayout.vue
src/components/CounterLayout.vue counter with v-model and reset
```

## Redesign (December 2026)

New interface based on a concept made with Nano Banana 3: the page background follows the generated color, RGB channels are shown as bars, and a timeline keeps the last 12 colors. All original features of the assignment are kept (Start/Stop, decimal and hex views, live and delayed counters with reset, a custom view with an optional delay). The Start/Stop pair is a real button group, the viewport no longer blocks zoom, and motion respects `prefers-reduced-motion`.

## What was improved (December 2026)

- **Bug fix:** random numbers could never reach 255; the range is now inclusive.
- **Timers** are typed for the browser and all of them are cleared when the page unmounts, so nothing keeps running in the background.
- **Build** works from any sub-path (relative base + hash router) instead of a hard-coded `/ColorGeneratorApp/`.
- **Repository:** removed the committed `dist/` folder (the demo is deployed to the `gh-pages` branch), real package name and description, personal email removed from `package.json`.
- **Tooling:** TypeScript 5.9 (fixes type-check errors with current Vite typings), `typecheck` script, GitHub Actions CI for lint, type check and build.
