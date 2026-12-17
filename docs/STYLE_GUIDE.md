# Style guide

How styling works in this project: layers, tokens, themes and the shared
components. The token values live in `src/styles/base.css` (light) and
`src/styles/themes.css` (dark). The reasoning and history of the theme work is
in `THEME_TOKEN_MAP.md`.

## Cascade layers

`@layer reset, tokens, base, components, pages, utilities;` is declared in
`index.html` (before any stylesheet loads) and again in `base.css`. A rule in a
later layer beats one in an earlier layer whatever its specificity, so no
`#id` or `:root:is()` tricks are needed.

| Layer        | What goes there                                              |
| ------------ | ------------------------------------------------------------ |
| `reset`      | element defaults (box-sizing, font inheritance on controls)  |
| `tokens`     | custom properties only                                       |
| `base`       | shared global classes                                        |
| `components` | every component's `<style>`, `themes.css`, `data-tables.css`, `graphs.css` |
| `pages`      | views' `<style>` and `src/styles/pages/*.css`                |
| `utilities`  | one-job overrides (`pdf.css`)                                |

`vueStyleLayers()` in `vite.config.js` puts every SFC style into `pages` (files
in `views/`) or `components` (everything else), so a component never needs its
own `@layer`. CSS outside any layer beats all of them: keep every stylesheet in
a layer.

## Tokens

Components use **role tokens**, never palette colours (`--purple`, `--yellow`...).
Palette colours are only the raw values the roles point at.

- Naming: `--<part>--<role>[--strong|--soft|--alt]`, where part is `bg`, `line`
  or `text`. Roles: `accent` (purple), `success` (green), `danger` (orange),
  `highlight` (yellow), `info` (blue).
- Surfaces: `--bg--card`, `--bg--surface` (inset card on a card),
  `--bg--card--alt`, `--bg--panel`, `--bg--overlay`, `--bg--tint`,
  `--bg--inverse` with `--text--inverse`.
- Text and lines: `--text`, `--text--muted`, `--line`, `--line--soft`.
- Experiment categories: `--variable--independent|dependent|controlled`
  (and `--soft`). Chart series: `--series--1` to `--series--7`.
- Scales: `--space--xs..2xl` (4/8/12/16/24/32), `--padding--*` and `--margin--*`
  (same steps), `--radius--sm|md|lg|pill|round`, `--shadow--sm|md|soft|lift`,
  `--border-width--sm|md|lg|xl` (1/2/3/4px) and `--border--*` shorthands,
  `--font-size--2xs..2xl`, `--font-weight--*`, `--letter-spacing--*`.
- A value that is not on a scale snaps to the nearest token. Only add a token
  when the value is far from every option, and ask first.
- One-off decoration stays local: `.card { --card-stripe: var(--blue) }`.

## Themes

A theme is a set of token values on an element with `data-theme`:

- `data-theme="light"` (the default, declared on `:where(:root)`).
- `data-theme="dark"` (`themes.css`). A route picks it with
  `meta: { theme: "dark" }` in `src/main.js`, which sets it on `<html>`.
  The page background, dot grid and scrollbars apply only when it is on `<html>`.

Any element can set a theme, so **a light box inside a dark page carries
`data-theme="light"`** (a white card, a yellow prompt...). Everything inside it
uses the light roles. Dynamic cases bind it: `:data-theme="x ? 'light' : null"`.
When a component passes the attribute through to a child, it must forward it
(see `SelectItems`' `item-theme` prop).

To recolour the site, change a role token, not the components. A dark theme must
set every role. Theme hooks (`--bg--soft`, `--bg--strong`, `--text--on-strong`,
`--bg--bright`, `--text--on-bright`, `--line--bright`, `--text--heading`) are
`initial` in light and set only by a theme. A component reads
`var(--hook, var(--its-own-role))`. Do not pass a hook through a
`Card`/`StyledUIComponent` prop: `resolveToken` treats `initial` as missing.

## Components

All build on `StyledUIComponent` (`src/components/ui/`). Defaults are set only by
re-pointing `--ui-*` variables on the component's class, inside `:where()`, so a
caller's class always wins.

| Component        | Use for                                                          |
| ---------------- | ---------------------------------------------------------------- |
| `Card`           | any rounded, backgrounded box that holds content (props `eyebrow`, `background`, `accent`; nested cards turn white) |
| `Callout`        | a highlighted note, optionally with a `number` or `#badge` slot  |
| `Feedback`       | right / try-again / info result boxes (`variant`, `title`, `show`) |
| `Pill`           | small labels and tags                                            |
| `NumberBadge`    | numbered circles (`size` sm/md/lg, `radius`)                     |
| `FloatingTitleBox` | a Card with a Pill title (`color="info|success"`)              |
| `FormulaCard` / `FormulaStep` | the numbered worked-formula layout (lessons 2-6)    |
| `Button`         | all buttons (`--button-*` state variables)                       |

Colour props take role names: `:background="{ color: 'bg--highlight' }"`,
`:accent="{ color: 'line--accent', top: 'xl' }"`.

## Rules of thumb

- Convert a box-like class (rounded, background, holds content) to a `Card`
  rather than restyling it.
- Check for ancestor rules such as `.step-sections > *` that strip a new
  Card's background or border; they beat its `:where()` defaults.
- Fixed pixel widths such as `calc(50% - 5px)` assume the old gap; recheck them
  after snapping gaps to tokens.
- Illustration SVG fills and categorical palettes (animals, chart series) may
  stay literal colours.

## Checking a change

- `npm run style:audit` lists remaining hard-coded values per file.
- `npm run style:snapshot` and `npm run style:compare` capture and compare
  computed styles and screenshots (`--routes`, `--widths`, `--verbose`).
  Snapshots use the production build, so also check the dev server for layer
  order and the dark theme. Lesson 7 snapshots are unstable between captures:
  compare against a fresh capture.
