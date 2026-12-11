# Vue Color Generator

Small single-page app built as a **Vue 3 + Quasar test assignment**: generate three random numbers every second, show them as decimal values and as a CSS hex color, and count updates live and with a three-second delay.

**Live demo:** https://demo.sviatdev.com/color-generator/ (mirror: https://svyatklimenko.github.io/vue-color-generator/)

**Stack:** Vue 3 (`<script setup>`, Composition API), Quasar 2, TypeScript (strict), Three.js, Vite, ESLint, Prettier, Docker + nginx for the demo server.

## What it does

- **3D studio:** eight glTF models (sofa, chairs, pouf, sneaker, toy car, teacup, bottle). Each new color repaints the model, and the accent parts take the previous color. Drag to rotate, scroll or pinch to zoom.
- **Start / Stop** generation of three numbers (0–255) once per second.
- The current color shows in the 3D scene, a swatch and the timeline; the page itself stays neutral. The numbers are shown as decimal values, as a hex value (`#RRGGBB`) and as R/G/B bars.
- A timeline keeps the last 12 colors; click one to copy it.
- Color details: HEX, RGB, HSL, WCAG contrast with white and black text, and five color harmonies.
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

### Docker

```bash
cp .env.example .env    # APP_PORT=8080, or 127.0.0.1:9104 behind a reverse proxy
./scripts/setup.sh      # builds the app and serves it with nginx
```

The build uses relative asset paths and hash routing, so `dist/spa` can be served from any folder: GitHub Pages, a sub-path on another site, or `npx serve dist/spa`.

## Structure

```
src/pages/IndexPage.vue          state, timers and the generation logic
src/components/CustomCard.vue    titled card wrapper
src/components/DecimalValueLayout.vue
src/components/HexValueLayout.vue
src/components/CounterLayout.vue counter value with a reset event
src/components/ModelStudio.vue   Three.js scene: loading, framing and repainting the models
src/utils/models.ts              model list, paintable materials and credits
public/models/                   optimized .glb files
src/utils/color.ts               Rgb type and hex conversion
src/css/app.scss                 all styles
```

## Color details and small touches (December 2026)

- **Color details** for the current color: HEX, RGB and HSL with copy buttons, WCAG contrast against white and black text (ratio plus AAA / AA / AA large / Fail badge, computed with the WCAG 2 luminance formula) and five harmonies (complement, two analogous, two triadic) that can be copied too.
- **Timeline**: new colors pop in, every chip copies its HEX on click, and a hint explains what to do before the first color.
- The space bar starts and stops the generator (not while a form control has focus). A small toast confirms each copy and is announced to screen readers.
- Footer with the stack and links to the source and other projects. Motion is turned off with reduced motion.

## Redesign (December 2026)

New interface based on a concept made with Nano Banana 3: the page background follows the generated color, RGB channels are shown as bars, and a timeline keeps the last 12 colors. All original features of the assignment are kept (Start/Stop, decimal and hex views, live and delayed counters with reset, a custom view with an optional delay). The Start/Stop pair is a real button group, the viewport no longer blocks zoom, and with `prefers-reduced-motion` the page background stays neutral.

After a code review the timing logic was rewritten: every color is stored with its timestamp, and the delayed values are read from the colors that are at least three seconds old. Before, quick Stop/Start clicks could leave an extra timer running, so the delayed counter counted twice as fast, and the custom view kept its own copy of the counter that drifted from the real one. Other fixes from the review: no screen-reader announcement every second, darker accent for contrast, readable timeline labels, `lang` and meta tags, a project favicon, a styled 404 page, and no unused Roboto and Material Icons fonts in the build.

## What was improved (December 2026)

- **Bug fix:** random numbers could never reach 255; the range is now inclusive.
- **Timers** are typed for the browser and cleared when the page unmounts.
- **Build** works from any sub-path (relative base + hash router) instead of a hard-coded `/ColorGeneratorApp/`.
- **Repository:** removed the committed `dist/` folder (the demo is deployed to the `gh-pages` branch), real package name and description, personal email removed from `package.json`.
- **Tooling:** TypeScript 5.9 (fixes type-check errors with current Vite typings), `typecheck` script, GitHub Actions CI for lint, type check and build.

## 3D studio (December 2026)

The scene uses Three.js with a room environment for lighting, orbit controls and a soft floor shadow. The painted materials keep their texture detail but lose their own hue (the texture is turned to grayscale once on load), so the model shows the generated color and not a mix. Colors blend over about a third of a second. The renderer pauses when the studio is off screen or the tab is hidden, auto-rotation is off with `prefers-reduced-motion`, and everything is disposed when the page unmounts. Without WebGL the studio shows a short note and the rest of the app works as before.

Models are loaded only when picked. They were re-encoded with [glTF-Transform](https://gltf-transform.dev/) (WebP textures at 1024 px, meshopt geometry): 4.2 MB for all eight instead of 40 MB.

### Model credits

All models come from the [Khronos glTF Sample Assets](https://github.com/KhronosGroup/glTF-Sample-Assets) and are used under their licenses.

| Model           | Original                  | Author                        | License   |
| --------------- | ------------------------- | ----------------------------- | --------- |
| Velvet sofa     | GlamVelvetSofa            | Eric Chadwick                 | CC BY 4.0 |
| Lounge chair    | SheenChair                | Eric Chadwick                 | CC0 1.0   |
| Silk pouf       | SpecularSilkPouf          | Eric Chadwick                 | CC BY 4.0 |
| Damask armchair | ChairDamaskPurplegold     | Eric Chadwick                 | CC BY 4.0 |
| Sneaker         | MaterialsVariantsShoe     | Shopify                       | CC BY 4.0 |
| Toy car         | ToyCar                    | Guido Odendahl, Eric Chadwick | CC0 1.0   |
| Teacup          | DiffuseTransmissionTeacup | Poly Haven, Eric Chadwick     | CC0 1.0   |
| Water bottle    | WaterBottle               | Microsoft                     | CC0 1.0   |

Changes made to the models: textures resized and converted to WebP, geometry compressed with meshopt. In the app the painted parts are recolored.
