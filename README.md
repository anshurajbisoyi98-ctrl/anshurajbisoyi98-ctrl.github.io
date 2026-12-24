# doorsteproas.dev

The portfolio of Anshu Raj Bisoyi, live at https://doorsteproas.dev.

Five of my projects stand under my name as small worlds modelled in code: a house front where returned parcels are carried back to the delivery tempo (Doorstep ROAS), a lane where you bowl an over and the score is chalked on the wall (Gullycast), a hospital at night where the alert moves to the next doctor's phone (Triage Alert Line), a cut through farmland with a water table you can move (Jal-Sathi) and a ringing telephone (Hang Up). Each world has its own section with a control that works. After them come my merged open-source pull requests, more projects and how to reach me.

The link to the deployed Doorstep ROAS app, https://app.doorsteproas.dev, sits at the top of the page.

## How it is built

- Vite and TypeScript, with Three.js as the only runtime dependency.
- One WebGL canvas for the whole page. Every element with `data-world` in `index.html` is a slot, and each world is drawn into every one of its slots that is on screen, so the layout stays in CSS.
- The sections from the opening to the open-source list are sheets that stack: each stays put once its end is in view, and the next slides up over it. The renderer clips each world to the uncovered part of its own sheet. Scrolling stays native.
- The worlds are in `src/worlds/`. They are made from primitives, extrusions and instanced meshes in code; there are no imported models. `src/worlds/kit.ts` holds the shared materials and helpers.
- The pixel ratio is capped, drawing stops when no world is on screen or the tab is hidden, and the resolution drops on a slow machine.
- Without WebGL or JavaScript, still pictures of the same worlds (`public/worlds/*.webp`) stay in place and all text and links work. With reduced motion turned on, the worlds don't animate or move with the page.

## Design

`DESIGN.md` describes the colours, type, spacing, components and scroll rules in the DESIGN.md format, so changes, by hand or by an AI agent, stay consistent with the rest of the site.

## Run it

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

After changing a world, redraw its still picture and the share image (`public/og.jpg`): start `npm run dev`, then run `node tools/render-stills.cjs`, which needs Playwright and Python with Pillow.

The production build lands in `dist/`. Every push to `main` builds it and deploys it to GitHub Pages.

## Credits

- Type: Shrikhand and Anek Latin, both under the SIL Open Font License, served from this site.
