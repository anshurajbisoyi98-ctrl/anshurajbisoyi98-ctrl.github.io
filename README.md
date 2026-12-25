# doorsteproas.dev

The portfolio of Anshu Raj Bisoyi, live at https://doorsteproas.dev.

The page is one flight in a big grey cargo plane, flown by scrolling. It takes off at sunset, passes Everest (Doorstep ROAS), a floodlit cricket stadium (Gullycast), two control towers (Triage Alert Line) and polar ice (Aurora), follows a line of approach lights down to a runway (merged open-source pull requests), taxis past a row of hangars (more work) and stops at sunrise with the door open (contact).

The link to the deployed Doorstep ROAS app, https://app.doorsteproas.dev, sits at the top of the page.

## How it is built

- Vite and TypeScript, with no runtime dependencies. All text is ordinary HTML in `index.html`.
- The pictures are a film rendered in Blender, one shot per place, in `public/film/`. Scrolling sets the moment of the film (`src/main.ts`), through a damped spring so separate wheel clicks become one glide.
- `src/film.ts` loads the frames, coarse ones first, and shows them. Each gap between two frames comes with a small map of how the picture moves, and a WebGL shader uses it to draw the exact moment between them, with motion blur at speed. Where WebGL is missing or slow, it shows the nearest frame.
- When scrolling stops, the plane settles on a moment that also has a full-HD picture in `public/film/hd/`, loaded only then. Data-saver visits keep to the film frames.
- `src/cloud.ts` draws the clouds that hide every change of place.
- On a phone the crop follows the plane. With reduced motion turned on, each place is one still picture. Without JavaScript the page is a plain readable list.

`DESIGN.md` describes the colours, type, cards and scroll rules.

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

The production build lands in `dist/`. Every push to `main` builds it and deploys it to GitHub Pages.

## Change the film

The scenes are Python scripts for Blender's `bpy` module in `tools/film/scenes/`. `scn.py` renders frames of one place and `c17.py` models the plane. The textures, skies and height maps they load aren't in this repository; the names in the scripts match the sources below. `tools/film/pack.py` turns finished frames into the files the site loads.

## Credits

- Type: Archivo, under the SIL Open Font License, served from this site.
- Textures and skies: [Poly Haven](https://polyhaven.com), CC0.
- Mountain shapes: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) on AWS, from Mapzen and its [data sources](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
