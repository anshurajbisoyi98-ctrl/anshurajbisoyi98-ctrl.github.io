# Console preview

The first screen of a redesign: the portfolio as one machined aluminium console. It builds on its own and isn't part of the live site.

```bash
npx vite console
```

```bash
npx vite build console
```

- The console is a real 3D model, path-traced in Blender by `tools/console/render.py`. The text, faders, selector, keys and display on top of it are HTML, so they can be read aloud, focused and used without WebGL.
- `tools/console/layout.json` holds every position, in panel units. The renderer reads it, and `src/style.css` uses the same numbers with `--u` as one unit. Change both together.
- `tools/console/pack.py` turns the renders into `assets/`. It adds the fine grain on the metal and works out the second lamp position.
- `src/decide.ts` is Doorstep ROAS's own decision, ported from `code/memo/decide.py` in the `newproject` repository. The brand and its figures are invented.
- Without scripts, the same HTML is a plain résumé. `#resume` shows that view, and it prints on one A4 page.

To render again you need Python with `bpy`, `uharfbuzz`, `shapely`, `numpy` and Pillow, and a static cut of Archivo (weight 640, width 112) as `name.ttf`. For each of `wide` and `tall`, render `off` and `on`; for `wide`, also `lamp` (at `--scale 0.4`) and `cap`:

```bash
python tools/console/render.py wide off renders/r_wide_off.png --samples 56 --font name.ttf
```

```bash
python tools/console/pack.py renders console/assets
```
