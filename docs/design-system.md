# Design system

One light theme. CSS tokens live in `src/app/globals.css` (`@theme`); chart colours live in `src/lib/viz/palette.ts`.

## Type

| Role | Face | Setting |
|---|---|---|
| Display (title, dog name, list count) | Archivo, `wdth` axis | 800, `font-stretch` 75–85% |
| Body, UI, chart text | IBM Plex Sans | 400 / 700 |

Scale (px, line height): 12/16 · 14/20 · 16/24 · 20/28 · 28/32 · 44/44. Nothing else.
Numbers in columns and axes use `tabular-nums` (`.tabular`).

Atkinson Hyperlegible was tried first and dropped: its zero is slashed, and no OpenType feature turns that off.

## Colour

| Token | Hex | Use |
|---|---|---|
| surface | `#EEF0EB` | page |
| surface-2 | `#E3E6DF` | hover wash, selected row |
| ink | `#1B211F` | text (14.3:1 on surface) |
| muted | `#5A645F` | secondary text, axis text (5.4:1) |
| accent | `#E4571E` | map bubbles, active bar, focus ring (3.2:1, marks only, never text) |
| slate | `#4E6A7A` | bars, active country fill |
| land / indexed | `#D9DDD6` / `#B9C4BC` | map: countries not on the page / countries with a figure |
| hatch | surface at 85% | 45° stripes (1.6px every 4px) over a modeled country's fill, on the map and its bar |
| rule | ink at 12% | hairlines |

**Reason palette**, in stack order: born on the street `#257de0`, lost `#f2a600`, abandoned `#ec4647`, surrendered `#6a4ce2`, rescued `#008a17`, returned `#00b894`.
Checked with the dataviz skill's `validate_palette.js` against `#EEF0EB` on adjacent pairs: worst CVD ΔE 15.4, worst normal-vision ΔE 17.2. Lost and returned are below 3:1, so the legend always labels them and the dog list is the table view. Re-run the validator before you reorder or change a colour.

## Space, shape, lines

- 4px grid. Page max width 1280, padding 16 (mobile) / 32.
- Radius 2px on controls, 0 on panels. No cards, no shadows; hierarchy comes from whitespace and type.
- Hairlines are 1px rule colour. Gridlines are hairline and solid.
- Bars are at most 24px wide, with a 4px rounded data end and a square baseline.
- Modeled countries keep their normal fill, with the hatch drawn as a separate layer on top, so the colour transitions still run and "estimated" reads at a glance. The map legend names both fills; the tooltip names the indexed countries a modeled one is based on.

## States

- Hover: `surface-2` wash on rows; map countries step to `#A5B2A9`.
- Focus: 2px accent outline, 2px offset, everywhere (`:focus-visible`).
- Active country: slate fill on the map, ink ring on its bubble, accent bar; other bubbles drop to 30% opacity.
- Selected dog: ink ring on its timeline dot, bold row, card top rule in its reason colour.

## Layout

| Width | Layout |
|---|---|
| ≥1100 | timeline full width; map 7 cols + list 3; bars 7 + card 3 (10-col grid) |
| 700–1099 | map full width; list and card side by side; bars full width |
| <700 | stacked; timeline (min 880px) and bars (min 800px) scroll sideways |

The timeline is 240px tall, sized for about 30 dots in the busiest month. The bars are 300px. With 74 columns, the ISO codes stand vertical once a band is narrower than 14px, and sit at -60° below 30px.

## Motion

Data transitions take 2000ms `easeCubicInOut`, as in the original Nobel viz. Timeline dots rise from the axis with an 18ms stagger per stack level. UI transitions take 150ms. A redraw caused by a resize uses 0ms, and `prefers-reduced-motion` sets every transition to 0.

## Copy

One title and one live sentence. The sentence starts "An estimated" whenever any part of the number is modeled: a reason filter, a modeled country, or the all-countries total. The source line says plainly which numbers are real and which are modelled. No subtitles that restate a heading.
