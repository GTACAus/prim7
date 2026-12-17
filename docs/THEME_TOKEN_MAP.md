# Theme token map (implemented 2026-12-17; see STYLE_GUIDE.md)

Goal: a theme is only a set of values for the **role tokens**. Change one role
token (for example `--bg--surface`) and everything using that role changes.
No selector in `themes.css` should be needed to recolour a component.

## 1. Three tiers

| Tier | Examples | Themed? | Who reads it |
|---|---|---|---|
| Palette | `--purple`, `--yellow--soft`, `--charcoal` | never | role tokens only |
| Role | `--bg--card`, `--line--success`, `--text--muted` | yes, this is what a theme sets | components |
| Component | `--ui-bg`, `--button-bg-hover`, `--pill-bg` | no (set from roles) | one component |

Rule: **a component never uses a palette token or a hex/rgba colour.** Today
about 200 palette uses are still in components (`--charcoal` 33, `--yellow` 31,
`--yellow--soft` 22, `--mint` 19, `--purple` 17, `--green` 16, `--orange` 14,
`--paper` 11, `--blue` 10). Those do not respond to a theme and need to move
to roles (section 5).

## 2. Scope: where a theme applies

Today: `:root[data-theme="dark"]`, so only a whole page. Proposed: plain
`[data-theme="dark"]`, so any element can be themed.

- The route sets `data-theme` on `<html>` as now.
- `.surface--light` becomes `data-theme="light"` on the box. It needs no special
  rule: the light values are `:root, [data-theme="light"]`.
- Theme blocks only contain tokens. Decoration (page gradient, dot grid,
  scrollbars, `color-scheme`) stays in a short "theme decoration" block.

The `simple` theme (Plant Experiment) is not a colour theme, it is a layout
variant (left-aligned heading, hidden next button). It should stop being called
a theme: a `data-layout="simple"` attribute or a prop on the page. Its colours
already come from the light roles. (Separate small job, see section 6.)

## 3. Dark role values

Rule: every role has one base colour. Soft tints are derived, not typed:
`--bg--X` = `color-mix(in srgb, BASE 18%, var(--bg--card))`. Change a base and
its tint, strong, line and text follow. Contrast was calculated for each pair
(text `#f8fdff` on the tint, navy on the strong colour).

| Role | Light value | Dark base | `--bg--X` (tint) | text on tint | `--bg--X--strong` | text on strong | `--line--X` / `--text--X` on card |
|---|---|---|---|---|---|---|---|
| accent | purple | cyan `#39d3ff` | cyan 18% = `#0f3a54` | 11.7 | cyan | navy 10.1 | 10.1 |
| accent--alt | lavender | lavender `#c0adff` | lavender 18% = `#273354` | 12.1 | lavender | navy 9.1 | 9.1 |
| success | green | green `#00c77a` | 18% = `#05383c` | 12.5 | green | navy 8.0 | 8.0 |
| danger | orange | orange `#ff6d3a` | 18% = `#332730` | 13.9 | orange | navy 6.4 | 6.4 |
| highlight | yellow | yellow `#ffcd1d` | 18% = `#33392b` | 11.6 | yellow | navy 11.9 | 11.9 |
| highlight--alt | mint | mint `#67e5c1` | | | mint | navy 11.5 | 11.5 |
| info | blue | blue `#75dde8` | 18% = `#1a3b4f` | 11.5 | blue | navy 11.3 | 11.3 |

All pass 4.5:1 (lowest is `--text--muted` `#aac6d8` on the cyan tint, 6.7).
One catch: purple as a dark-mode base fails (2.5:1 on the card, white on it
7.0), so dark accent uses cyan, as the current theme already does.

Surfaces and text:

| Token | Light | Dark (today) | Dark (proposed) |
|---|---|---|---|
| `--bg--card` | paper | `--exp-navy` `#06182e` | same |
| `--bg--surface` | white | `rgba(255,255,255,.05)` | same |
| `--text` | charcoal | `--exp-white` | same |
| `--text--muted` | `#62655f` | `--exp-muted` `#aac6d8` | same |
| `--line` | charcoal | cyan | same |
| `--line--soft` | charcoal 16% | `rgba(0,0,0,.3)` | decision A below |
| `--text--on-accent` | white | `--exp-cyan-soft` | navy (on cyan) |
| `--text--on-highlight` | `--text` | navy | navy |

Decision A: `--mission-shadow` is `rgba(255,255,255,.16)` while `--line--soft`
is black 30% in dark, so soft shadows on dark are nearly invisible. Pick one
value for dark `--line--soft` and drop the other (recommended: the white 16%).

## 4. Role tokens the dark theme needs that do not exist yet

| New token | Replaces | Light | Dark |
|---|---|---|---|
| `--bg--panel` | `--exp-panel` `#0d3157` | `--bg--accent` | `#0d3157` |
| `--bg--card--alt` | `--mission-bg-alt` `#091a2c`, `--mission-bg` `#0a1f38` | `--bg--surface` | `#091a2c` (merge the two) |
| `--bg--overlay` | `--exp-navy-dark`, `--paper` used as an overlay (11 uses) | paper | `rgba(3,16,30,.95)` |
| `--bg--tint` | `--exp-teal` | `--bg--surface` | cyan 12% |
| `--line--highlight--glow` / `--shadow--lift` | `--exp-shadow`, `--exp-sea` shadows | `--shadow--md` | `0 8px 0 rgba(0,0,0,.32)` |
| `--button--*` set (bg, text, bg-hover, text-hover, line) | the header and close button overrides in `themes.css` | green / purple | navy / cyan-soft |

Dropped without replacement: `--exp-cyan` (use `--line`, `--text--accent` or
`--bg--accent--strong` by use), `--exp-white` (`--text`), `--exp-muted`
(`--text--muted`), `--exp-navy` (`--bg--card`), `--mission-text`,
`--mission-muted`, `--mission-border` (`#6ee2ff` is 1 step from `--line`, snap),
`--mission-nav-bg`. Current use counts: `--exp-cyan` 39, `--mission-border` 28,
`--mission-shadow` 12, `--mission-bg-alt` 12, `--exp-white` 12, `--mission-text`
10, `--exp-navy` 9, `--exp-muted` 9, `--exp-shadow` 8, `--exp-cyan-soft` 8,
`--exp-panel` 6, `--exp-navy-dark` 6, `--mission-muted` 5, `--mission-bg` 3,
`--exp-teal` 2, `--exp-sea` 2.

## 5. The `themes.css` selector rules (about 36) and what happens to each

| Rule group | Becomes |
|---|---|
| `:root` / `body` background, `body::before` dot grid, scrollbars, `color-scheme` | stays: "theme decoration" block, tokens where possible (`--bg--page`) |
| Header buttons (`.home-button`, `.glossary-button`), `.close-button`, `.teacher-*` buttons, `.pdf-modal-actions .ui-button` | `--button--*` role tokens (section 4), rules deleted |
| `.intro-card` background/border/shadow | Card already reads `--bg--card`, `--shadow--*`: rule deleted |
| `.lesson-label`, `.worksheet-button` shadow | read `--shadow--lift` token: rules deleted |
| `.learning-objective-text`, `.formula-step` | `--bg--tint`; `.formula-step` is already dead (class is on the component now) |
| `.modal-content` shadow, `.vocab-card` border width and heading colour | `--shadow--lift`, `--text--accent`; rules deleted |
| `.teacher-section-list button:hover` | `--bg--tint` |
| `LessonEndCard.vue` dark-theme block | its `--banner-bg`/`--pill-bg` read roles, block deleted |
| `[data-theme="simple"]` (about 18 rules) | layout variant, not colours (section 2) |

## 6. Order of work

1. Add the missing role tokens (section 4) and dark values for all roles
   (section 3), keep the old `--exp-*` / `--mission-*` as aliases to them.
   No visual change expected; snapshot-compare Lesson 7.
2. Replace `--exp-*` / `--mission-*` uses in components with roles; delete the
   aliases.
3. Delete `themes.css` selector rules one group at a time (section 5).
4. Move the ~200 remaining palette uses in components to roles.
5. Switch the scope selector to `[data-theme]`; `.surface--light` becomes
   `data-theme="light"`.
6. Lesson 7 draft: its files are the old copies, so repeat steps 2 and 4 there
   (about 450 hard-coded colours).
7. `simple` becomes a layout attribute.
8. W6 docs.

## Decisions (user, 2026-12-17)

- A: dark `--line--soft` = white 16%; `--mission-shadow` is dropped.
- B: dark accent base = cyan.
- C: Lesson 7's one-off decorative colours become roles.
- D: any page should be able to use the dark theme (only Lesson 7 does now),
  so the dark token set must be complete.
- E (after step 1): where section 3 differs from today's dark theme, keep
  today's values: `--bg--accent--strong` = `--bg--panel` (`#0d3157`, not
  cyan), `--text--on-accent` = cyan-soft (not navy; every Button reads it),
  `--bg--highlight--strong` and `--bg--highlight--alt` = cyan (not yellow /
  mint).

## Progress

- Step 1 done 2026-12-17: roles from section 4 added, the dark block sets
  every role, old names are aliases. Visible changes: dark `--line--accent`
  purple → cyan, soft shadows → white 16%.
- Step 2 done 2026-12-17 (Lesson 7 and the draft): every `--exp-*` /
  `--mission-*` use is a role (`--exp-cyan` by property: borders `--line`,
  text `--text--accent`, fills `--bg--highlight--strong`). Aliases deleted
  except `--exp-cyan-soft`, `--exp-sea` (read by the `themes.css` rules step 3
  deletes) and dark `--paper` (step 4). Visible changes: `--mission-border`
  snapped to cyan, `--mission-bg` merged into `--bg--card--alt`; the frames
  of the light boxes `.damage-option`, `.diagram-label-board` (and its slots)
  and `.frogfish-image-stage` use `--line--info` to stay cyan-ish, and their
  outer shadows are now the light `--line--soft`; `.sonar-ping-button` (in a
  light box) uses `--bg--info--strong` so it does not turn yellow.
- Step 3 done 2026-12-17: every `themes.css` selector rule except the page
  decoration (background, dot grid, scrollbars) and `simple` is gone; the
  `LessonEndCard` dark block too. Decision F (user): keep the cyan look, so
  instead of the `--button--*` set in section 4 there are **theme hooks**,
  declared `initial` in base.css and set only by a theme. A component reads
  `var(--hook, var(--its-own-role))`, so in light each keeps its own role and
  in dark they share one colour: `--bg--soft` (objective, teacher list hover,
  teacher button hover, end-card pill), `--bg--strong` / `--text--on-strong`
  (close button, teacher buttons, end-card banner), `--bg--bright` /
  `--text--on-bright` (header and worksheet hover, close hover, PDF download
  button), `--line--bright` (header button borders), `--text--heading`
  (glossary and end-card headings). `LessonCard` and `Modal` use
  `--shadow--lift`. Dark changes: header top borders white → cyan-soft,
  worksheet shadow sea → cyan, close hover is now cyan-soft, teacher button
  text white → cyan-soft, end-card pill white 5% → cyan 12%, glossary cards
  2px borders (were 1px), intro cards now get the light layout (8px orange /
  purple top stripe, 2px sides) instead of a 3px cyan frame. Light change:
  glossary headings `#3f463f` → `--text`.
- Step 4 started 2026-12-17. 151 palette references were left outside
  base.css/themes.css. Shared area done: Page return-to-top button
  (`--bg--card`, hover `--bg--success`), StopAndCheck answer title
  (`title-color="text--inverse"`, new role `--text--inverse` = `--bg--card`),
  DevPDFPreviewButton (`--bg--danger`), L5 species portrait cream →
  `--bg--card`, pretask `.part:hover` shadow → `--line`, and the doc-comment
  examples in Card/Callout/StyledUIComponent/FloatingTitleBox/LessonCard.
  Only visible change: the L5 portrait (cream → paper). Left on purpose:
  HomeView/HoverCard (another chat's files), L5 `barGraph.js` and
  SpotlightSurvey animal colours (categorical palette).
  Rest of step 4 done 2026-12-17: no palette reference is left in
  components except HomeView/HoverCard (another chat's files) and the
  cssTokens.js doc comment. New tokens: `--series--1..7` (chart series /
  animal colours, L5 `barGraph.js` and SpotlightSurvey), `--bg--inverse`
  (dark fill, L8 play button, with `--text--inverse`). PlantPlanner's
  Change / Measure / Keep use `--variable--*` (Measure is now blue, the
  dependent-variable colour). L6 hex fallbacks dropped. Lesson 7 and the
  draft: colours that must stay the same in the dark theme use the role
  whose dark value matches (yellow `--line--highlight`, mint
  `--line--highlight--alt`, window dots `--line--danger/highlight/success`,
  depth gradient middle `--bg--accent--alt`, lavender instead of purple);
  `--dd-ink` / `--im-ink` removed (rules read `--line` / `--text` so light
  boxes get dark ink); the rust-symbol windows and notebook (white) carry
  `.surface--light`, as do the draft's progress chips and frogfish stages.
  The label tray is a dark panel (`#12304a`), so its tokens use
  `--line--highlight--alt` to stay mint. Visible dark changes: the depth
  gauge's middle colour purple → lavender, Expedition's drawing-upload
  button purple → the dark panel colour (`--bg--accent--strong`), start
  eyebrow / active substage text soft yellow → yellow, rust-symbol photo
  window border back to purple (light box). Light changes: L8 play button
  text white → paper. A contrast sweep of both Lesson 7 pages (all sections
  shown) found no text under 3:1.

- Step 5 done 2026-12-17: the dark tokens are scoped `[data-theme="dark"]`
  (any element can set a theme; page decoration stays on `:root`), and the
  light defaults are `:where(:root), [data-theme="light"]`. Every
  `.surface--light` is now `data-theme="light"` (Lesson 7 and the draft); the
  dynamic ones are `:data-theme` bindings (`choiceTheme()`, the mission
  buttons, WindowHeader) and `SelectItems` has an `item-theme` prop. Snapshot
  compare of both Lesson 7 pages at 1280 and 390: no differences.

- Step 6 done 2026-12-17: the draft-only files (DraftCameraInspection,
  DraftDiagramDecisions, DraftDrawingExplore, DraftRustResults,
  DraftScientificLabelExample, and the extra rules in DraftExpedition,
  DraftMissionStage, DraftUnknownSpecies, DraftMissionPanel) use roles; light
  boxes carry `data-theme="light"`. The page-local `--soft-yellow/-green/
  -orange/-blue` are gone (-> `--bg--highlight/success/danger/info`). SVG
  illustration fills stay hex. Visible changes: inks snap to `--text`, whites
  to paper, pale blues to `--bg--info`; no size or layout changes at 1280 or
  390.

- Step 7 skipped: the user removed the `simple` theme (its route meta and the
  empty `themes.css` stub are gone). Step 8 done: `docs/STYLE_GUIDE.md`,
  linked from the README.

## Original questions

- A: dark `--line--soft` value (section 3).
- B: dark accent base: cyan (as today) or lavender (softer; 9.1:1).
- C: is Lesson 7's decorative colour (`#d64545`, `#1d7a45`, `#16476a` ...,
  about 40 one-off values) turned into roles, or kept local as component
  variables?
- D: do you want a second dark-capable theme in future (so tokens must stay
  complete), or only Lesson 7?
