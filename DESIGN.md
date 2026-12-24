---
version: alpha
name: doorsteproas-dev
description: The portfolio of Anshu Raj Bisoyi. A marigold opening with the name set huge in Shrikhand, five miniature worlds modelled in code standing under it, then one full-colour sheet per world with a control that works. Sheets stack as you scroll; each world is clipped to its own sheet. Depth comes from the 3D and from colour changing, never from shadows on interface parts.

colors:
  ink: "#2a1020"
  paper: "#fffdf9"
  marigold: "#ffbe2e"
  soft-on-marigold: "#55303a"
  on-ink: "#fff6e3"
  doorstep-ground: "#0c5a4c"
  doorstep-text: "#fffaf0"
  doorstep-soft: "#cfe6dc"
  water-ground: "#a4d8ee"
  water-soft: "#33414f"
  water-fill: "#0b63a8"
  ward-ground: "#17356f"
  ward-text: "#f7fbff"
  ward-soft: "#c3d5f2"
  ward-action: "#ff8a5c"
  call-ground: "#f79ab4"
  cricket-ground: "#c3e26a"
  cricket-soft: "#34470f"
  call-soft: "#55182f"
  shadow-tint: "#2b0f1c"

typography:
  name-display:
    fontFamily: "Shrikhand, Rockwell, serif"
    fontSize: "fit: (100vw - 2 × side) / 9.1, at most 25svh; phones: two lines, each filling the width"
    fontWeight: 400
    lineHeight: 1.04
  section-display:
    fontFamily: "Shrikhand, Rockwell, serif"
    fontSize: "clamp(2.125rem, 1rem + 4.6vw, 5rem)"
    fontWeight: 400
    lineHeight: 1.06
    letterSpacing: -0.01em
  lead:
    fontFamily: "Anek Latin, Avenir Next, system-ui, sans-serif"
    fontSize: "clamp(1.3rem, 1.75vw, 1.625rem)"
    fontWeight: 650
    lineHeight: 1.3
  title:
    fontFamily: "Anek Latin"
    fontSize: 24px
    fontWeight: 750
    lineHeight: 1.2
  body:
    fontFamily: "Anek Latin"
    fontSize: 18px
    fontWeight: 450
    lineHeight: 1.5
  small:
    fontFamily: "Anek Latin"
    fontSize: 16px
    fontWeight: 450
    lineHeight: 1.5
  reading-figure:
    fontFamily: "Shrikhand"
    fontSize: 52px
    lineHeight: 1.1
  button:
    fontFamily: "Anek Latin"
    fontSize: 17px
    fontWeight: 700
    lineHeight: 1.2

spacing:
  side: "clamp(20px, 5.2vw, 88px)"
  gap-column: "clamp(24px, 4vw, 72px)"
  section-plain: "clamp(72px, 9vw, 128px)"
  hold-desktop: 34svh
  hold-phone: 16svh

rounded:
  button: 10px
  switch: 12px
  sheet-desktop: 28px
  sheet-phone: 20px

components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-ink}"
    typography: "{typography.button}"
    rounded: "{rounded.button}"
    height: 50px
    padding: 4px 24px
  button-on-world:
    backgroundColor: "the world's action colour (marigold on doorstep, {colors.ward-action} on ward)"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    height: 50px
  text-link:
    textColor: "currentColor"
    decoration: "underline 1.5px, offset .26em; 3px on hover"
    minHeight: 44px
    minWidth: 44px
  sheet:
    backgroundColor: "the world's ground colour"
    rounded: "{rounded.sheet-desktop} on the top corners only"
    shadow: "0 -10px 36px rgb(42 16 32 / .18), cast upward onto the sheet below"
  fact-row:
    typography: "{typography.body}"
    border: "1.5px rule in ink at 22%"
    columns: "7.5rem term, then the value"
---

## Overview

A portfolio that shows work instead of describing it. The first screen is the name on marigold with five small worlds standing under it: a house front with parcels and a delivery tempo (Doorstep ROAS), a cricket lane with the score chalked on the wall (Gullycast), a hospital at night with two duty rooms above a token board (Triage Alert Line), a cut through farmland down to the water table (Jal-Sathi) and a room with a ringing telephone (Hang Up). Every world is modelled in code with Three.js. Nothing is a stock render or a third-party model.

Each world then gets a sheet of its own colour with real text and one control that changes the model: a switch, a slider, a button. The open-source sheet lists merged pull requests in plain words. The page closes on marigold again, with contact details, a short fact list and the five worlds once more.

**Key characteristics**
- Marigold opening and close, one saturated ground per world, paper for reading sections. The colour change is the divider: no rules or boxes between sections.
- Two typefaces with fixed jobs: Shrikhand for the name, section names and the one big figure; Anek Latin for everything else.
- One renderer and one canvas for the whole page. Each world is drawn in every slot of it that is on screen, clipped to the sheet the slot sits on.
- One orchestrated moment: when the Doorstep ROAS sheet settles, the switch flips by itself and the returned parcels fly back to the tempo (3.10x becomes 1.86x, labelled sample data).

## Colors

### Grounds
- **Marigold** (`{colors.marigold}`): opening and contact. The brand colour.
- **Doorstep green** (`{colors.doorstep-ground}`) with warm white text.
- **Water blue** (`{colors.water-ground}`) with ink text.
- **Cricket lime** (`{colors.cricket-ground}`) with ink text; the score is set in Shrikhand in ink, not marigold, which would vanish on lime.
- **Ward navy** (`{colors.ward-ground}`) with white text and a coral action colour.
- **Call pink** (`{colors.call-ground}`) with ink text.
- **Paper** (`{colors.paper}`): open source and more projects, where reading comes first.

### Text
- **Ink** (`{colors.ink}`): text on light grounds, primary buttons, focus rings on light grounds.
- **Soft** (per ground, for example `{colors.doorstep-soft}`): stack lines and notes. Must keep 4.5:1 against its ground.

### Shadow
- **Shadow tint** (`{colors.shadow-tint}`): the only shadow colour. Used for the 3D shadows on the page and, faintly, under the top edge of a sheet sliding over another.

## Typography

| Token | Use |
|---|---|
| `{typography.name-display}` | The name only. Fitted to the width so it never overflows; never wraps on desktop. |
| `{typography.section-display}` | Section names (h2). Balanced wrapping. Use a non-breaking hyphen in "open‑source". |
| `{typography.lead}` | The one sentence under each section name that says what the project is for. |
| `{typography.body}` | Everything else. |
| `{typography.reading-figure}` | The ROAS figure only. |

**Principles**
- Sentence case everywhere. No labels above headings, no numbering, no gradient text, no emoji.
- Copy is short, plain and specific. First person ("I"). No hype words.

## Layout

- Side padding `{spacing.side}`. World sheets: a two-column grid, model on one side and words on the other, alternating sides. Phones: model on top, words under it.
- Desktop page stays well under 12,000px tall. At 1440×810 it is about 10,300px.
- Reading sections (open source, more projects) use a left label column and a wide right column, not card grids.

## Scroll

The sheets stack. The opening, the five worlds and the open-source list each sit in `.stack`:

1. A sheet scrolls normally until its end is in view, then stays put. A sheet taller than the window (phones) first scrolls to its last line; the script sets `--pin` to `min(0, window height − sheet height)`.
2. A gap of `{spacing.hold-desktop}` (`{spacing.hold-phone}` on phones) lets you stay with a world before the next sheet arrives.
3. The next sheet slides up over it with rounded top corners and a faint upward shadow. The sheet being covered sinks back to 95% scale, showing a thin ink edge.
4. The renderer clips every world to the uncovered part of its own sheet, so models never spill onto a neighbouring colour or over the incoming sheet.

Rules:
- Scroll is always native. No smooth-scroll libraries, no scroll-jacking, no snapping, no long pins.
- No JavaScript: sections sit in plain order. Reduced motion: sheets still stack (that is position, not animation), but nothing scales, worlds don't turn with the page, and the line-up shows still pictures.
- One moment of animation per page, the parcels. Don't add text reveals, counters or parallax.

## Motion

These follow the animate skill in Motion's AI Kit (`npx motion-ai`), applied without adding the `motion` package, because CSS and one scroll listener already do the job:

- Animate only `transform`, `scale` and `opacity` for movement. Colours may fade with a CSS `transition`.
- Small controls take 150 to 200 ms with `--out`; nothing in the page UI runs longer than 300 ms. The worlds' own animations (parcels dropping, a ball bowled, a doctor coming down to the bed) can be longer, since they are the content.
- Every animation shows a change: a pressed button, a new ROAS mode, a sheet being covered. None is decoration.
- Per-frame code (the sheet scale, the renderer) uses plain `for` loops and allocates nothing it can avoid.
- `prefers-reduced-motion: reduce` cuts transitions to nothing, stops the sheet scale and shows still worlds.
- If a future change needs springs, interruptible gestures or layout animation, use `motion` (vanilla `animate`, `scroll`, `inView`), never `framer-motion`.

## Elevation & Depth

| Level | Treatment | Use |
|---|---|---|
| Flat | Ground colour | Every section |
| Model | Real-time shadow from one sun, plus a soft contact patch | The 3D worlds only |
| Sheet edge | `0 -10px 36px` at 18% ink | Top edge of a sheet sliding over another |

No shadows on buttons, cards or text. No glass, no blur.

## Components

- **`button-primary`**: ink fill, warm white text, 50px tall. Presses to 97% scale.
- **`button-on-world`**: the world's action colour, ink text.
- **Switch** (Doorstep ROAS): two buttons with `aria-pressed`, 44px tall, inside a 12px rounded track.
- **Slider** (Jal-Sathi): a 44px tall range input with an ink thumb and a fill that follows the value; `aria-valuetext` says what happens to the pump and the well.
- **`text-link`**: underlined, at least 44 × 44px hit area. A repeated label such as "Code" gets an `aria-label` naming its project.
- **Merged pull request row**: project name, one plain sentence, the number. The whole row is the link; it turns marigold on hover and focus.
- **`fact-row`**: a definition list at the close. Only facts that are already verified on this page.

## Do's and Don'ts

### Do
- Model new worlds in code from the shared kit in `src/worlds/kit.ts`, lit by the shared sun and environment.
- Render new still pictures with `node tools/render-stills.cjs` when a world changes.
- Label sample data as sample data.
- Keep the link to https://app.doorsteproas.dev in the first screen.

### Don't
- Don't invent metrics, clients, testimonials or outcomes.
- Don't put text over busy 3D.
- Don't use near-black with a neon accent, cream with serif and terracotta, purple gradients, glass cards or identical rounded card grids.
- Don't add a second canvas or a second renderer.

## Responsive Behavior

Checked at 1440×810, 1280×640, 768×1024, 844×390, 375×760 and 320×600: no sideways scrolling, nothing clipped, tap targets at least 44px.

- **Desktop**: the name on one line, five worlds in a row, sheets one screen tall.
- **Upright tablets and phones**: the name on two lines that each fill the width, Doorstep ROAS large and the other four in a row under it, sheets taller than the window.
- **Phones on their side**: the model stays beside the words and sticks while they scroll.

## Iteration Guide

1. Change one thing at a time and look at it in a browser at the six sizes above.
2. Use the tokens above. A new world gets a ground, a text colour, a soft colour and an action colour, all checked for contrast.
3. Keep the renderer's pixel ratio capped and drawing paused off screen and in hidden tabs.

## Known Gaps

- The 3D has only been checked in software rendering, not on a real phone or a laptop with a graphics card.
