<script setup>
import { computed } from "vue";
import { resolveToken, tokenExists, SIZE_ALIASES } from "@/utils/cssTokens.js";

/*
  StyledUIComponent - the shared base for styled boxes: Card, Pill,
  NumberBadge, callouts... It only knows HOW to apply style props; what a
  component looks like by default belongs to that component (see "Building on
  this" below).

  Every prop is optional. Values can be token names ("orange", "small", "lg")
  or raw CSS ("3px", "#fff"); a value that is neither is dropped with a dev
  warning, so the default applies.

    <StyledUIComponent
      tag="section"
      :text="{ color: 'text--accent', size: 'sm', weight: '700' }"
      :background="{ color: 'bg--highlight' }"
      :border="{ color: 'line--danger', width: 'small', style: 'dashed', radius: 'md' }"
      :shadow="{ size: 'sm', color: 'line--danger' }"
      :accent="{ color: 'line--accent', top: 'xl' }"
      padding="md lg"
      margin="0 0 lg"
    />

  text:       { color, size, weight }      size -> --font-size--*
  background: { color }
  border:     { color, width, style, radius }  width -> --border-width--*, radius -> --radius--*
  shadow:     { size, color }              size -> --shadow--size--*; size "none" removes it
  accent:     { color, top, right, bottom, left }
              Thickens and colours chosen sides. A side takes a size ("lg" ->
              --border-width--xl--bold), true (the bold version of this
              component's border width) or raw CSS ("8px").
  padding / margin: CSS shorthand, each part a --space--* size or raw CSS
              ("md", "sm lg", "0 0 lg", "auto").

  BUILDING ON THIS (Card.vue, Pill.vue)
    Wrap it, and set your component's defaults by re-pointing the --ui-*
    variables on your own class - never the real properties:

      <StyledUIComponent class="pill"><slot /></StyledUIComponent>
      .pill { --ui-radius: var(--radius--pill); --ui-bg: var(--bg--accent--strong); }

    The base's defaults sit inside :where(), so your class always wins over
    them whatever order the CSS loads in, and the props (inline styles) always
    win over your class. Don't redeclare the style props in the wrapper: they
    fall through to this component on their own.
*/
const props = defineProps({
  tag: { type: [String, Object], default: "div" }, // an element name or a component (e.g. RouterLink)
  text: { type: Object, default: () => ({}) },
  background: { type: Object, default: () => ({}) },
  border: { type: Object, default: () => ({}) },
  shadow: { type: Object, default: () => ({}) },
  accent: { type: Object, default: () => ({}) },
  padding: { type: String, default: "" },
  margin: { type: String, default: "" },
});

const BORDER_STYLES = [
  "none",
  "hidden",
  "dotted",
  "dashed",
  "solid",
  "double",
  "groove",
  "ridge",
  "inset",
  "outset",
];

function borderStyle(style) {
  if (!style) return undefined;
  if (BORDER_STYLES.includes(style)) return style;
  if (import.meta.env.DEV) {
    console.warn(`[StyledUIComponent] "${style}" is not a border style.`);
  }
  return undefined;
}

function boxShadow({ size, color }) {
  if (!size && !color) return undefined;
  if (size === "none") return "none";
  const s =
    resolveToken(size, { prefix: "shadow--size", property: "width" }) ??
    "var(--shadow--size--md)";
  const c = resolveToken(color, { property: "color" }) ?? "var(--line)";
  return `0 ${s} 0 ${c}`;
}

// "sm lg" -> "var(--space--sm) var(--space--lg)". Dropped if any part is invalid.
function spacing(value, property) {
  if (!value) return undefined;
  const parts = String(value)
    .trim()
    .split(/\s+/)
    .map((part) => resolveToken(part, { prefix: "space", property }));
  return parts.includes(undefined) ? undefined : parts.join(" ");
}

const SIDES = ["top", "right", "bottom", "left"];

// Width for one accented side: the --bold token for its size, or raw CSS.
function accentWidth(value) {
  if (!value) return undefined;
  const size = value === true ? props.border.width || "md" : value;
  const key = SIZE_ALIASES[String(size).toLowerCase()] ?? String(size);
  if (tokenExists(`border-width--${key}--bold`)) {
    return `var(--border-width--${key}--bold)`;
  }
  const width = resolveToken(size, {
    prefix: "border-width",
    property: "border-width",
  });
  // true with a raw border width: still make it bold.
  return value === true && width ? `calc(${width} * 2)` : width;
}

// Per-side width and colour for each side named in accent.
function accentStyle(accent) {
  const color = resolveToken(accent.color, { property: "color" });
  const style = {};
  for (const side of SIDES) {
    const width = accentWidth(accent[side]);
    if (!width) continue;
    style[`--ui-border-${side}-width`] = width;
    if (color) style[`--ui-border-${side}-color`] = color;
  }
  return style;
}

// Only the props that were passed are set; the rest fall back to the defaults below.
const uiStyle = computed(() => {
  const style = {
    "--ui-color": resolveToken(props.text.color, { property: "color" }),
    "--ui-font-size": resolveToken(props.text.size, {
      prefix: "font-size",
      property: "font-size",
    }),
    "--ui-font-weight": resolveToken(props.text.weight, {
      prefix: "font-weight",
      property: "font-weight",
    }),
    "--ui-bg": resolveToken(props.background.color, { property: "color" }),
    "--ui-border-color": resolveToken(props.border.color, {
      property: "color",
    }),
    "--ui-border-width": resolveToken(props.border.width, {
      prefix: "border-width",
      property: "border-width",
    }),
    "--ui-border-style": borderStyle(props.border.style),
    "--ui-radius": resolveToken(props.border.radius, {
      prefix: "radius",
      property: "border-radius",
    }),
    "--ui-shadow": boxShadow(props.shadow),
    "--ui-padding": spacing(props.padding, "padding"),
    "--ui-margin": spacing(props.margin, "margin"),
    ...accentStyle(props.accent),
  };
  return Object.fromEntries(
    Object.entries(style).filter(([, value]) => value !== undefined),
  );
});
</script>

<template>
  <component :is="tag" class="ui-component" :style="uiStyle">
    <slot />
  </component>
</template>

<style scoped>
/* :where() keeps these defaults at the lowest specificity, so a wrapper's
   class (.card, .pill) always overrides them. Declared on every instance so a
   nested component never inherits its parent's values. */
:where(.ui-component) {
  --ui-color: var(--text);
  /* initial = unset, so the var() fallback below applies. ("inherit" here
     would copy the parent component's --ui-* value, not its font size.) */
  --ui-font-size: initial;
  --ui-font-weight: initial;
  --ui-bg: transparent;
  --ui-border-color: var(--line);
  --ui-border-width: var(--border-width--md);
  --ui-border-style: solid;
  --ui-radius: var(--radius--md);
  --ui-shadow: none;
  --ui-padding: 0;
  --ui-margin: 0;
  --ui-animation: var(--animation--pop-in);

  /* Per side, so accent can thicken and colour individual sides. */
  --ui-border-top-width: var(--ui-border-width);
  --ui-border-right-width: var(--ui-border-width);
  --ui-border-bottom-width: var(--ui-border-width);
  --ui-border-left-width: var(--ui-border-width);
  --ui-border-top-color: var(--ui-border-color);
  --ui-border-right-color: var(--ui-border-color);
  --ui-border-bottom-color: var(--ui-border-color);
  --ui-border-left-color: var(--ui-border-color);

  color: var(--ui-color);
  font-size: var(--ui-font-size, inherit);
  font-weight: var(--ui-font-weight, inherit);
  background: var(--ui-bg);
  border-style: var(--ui-border-style);
  border-width: var(--ui-border-top-width) var(--ui-border-right-width)
    var(--ui-border-bottom-width) var(--ui-border-left-width);
  border-color: var(--ui-border-top-color) var(--ui-border-right-color)
    var(--ui-border-bottom-color) var(--ui-border-left-color);
  border-radius: var(--ui-radius);
  box-shadow: var(--ui-shadow);
  padding: var(--ui-padding);
  margin: var(--ui-margin);

  animation: var(--ui-animation);
}
</style>
