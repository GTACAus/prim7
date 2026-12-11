<script setup>
import { computed } from "vue";
import { resolveToken, tokenExists, SIZE_ALIASES } from "@/utils/cssTokens.js";

/*
  General card: lesson cards, content boxes, feedback boxes...
  Every style prop is optional; anything left out keeps the default look below.
  Values can be token names ("orange", "small", "lg") or raw CSS ("3px", "#fff").

    <Card
      :eyebrow="{ content: 'Change' }"
      :background="{ color: 'soft-yellow' }"
      :border="{ color: 'orange', width: 'small', style: 'dashed', radius: 'md' }"
      :shadow="{ size: 'sm', color: 'orange' }"
      :accent="{ 'border-color': 'purple', 'border-top': 'lg' }"
    >

  accent: thickens and colours chosen sides of the border.
    Each side takes a size: "lg" -> var(--border-width--lg--bold),
    true -> the bold version of the card's own border width, or raw CSS ("8px").
    border-color defaults to the card's border colour.
*/
const props = defineProps({
  tag: { type: String, default: "div" },
  eyebrow: { type: Object, default: () => ({}) }, // { content, color, size }
  background: { type: Object, default: () => ({}) }, // { color }
  border: { type: Object, default: () => ({}) }, // { color, width, style, radius, bold }
  shadow: { type: Object, default: () => ({}) }, // { color, size } - size "none" removes it

  // { border-color, border-top, border-right, border-bottom, border-left }
  accent: { type: Object, default: () => ({}) },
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
  if (import.meta.env.DEV && !BORDER_STYLES.includes(style)) {
    console.warn(`[Card] "${style}" is not a border style.`);
  }
  return style;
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
  // true on a card with a raw border width: still make it bold.
  return value === true && width ? `calc(${width} * 2)` : width;
}

// Per-side width and colour for each side named in accent.
function accentStyle(accent) {
  const color = resolveToken(accent["color"], { property: "color" });
  const style = {};
  for (const side of SIDES) {
    const width = accentWidth(accent[`${side}`]);
    if (!width) continue;
    style[`--card-border-${side}-width`] = width;
    if (color) style[`--card-border-${side}-color`] = color;
  }
  return style;
}

// Only the props that were passed are set; the rest fall back to the defaults in <style>.
const cardStyle = computed(() => {
  const style = {
    "--card-bg": resolveToken(props.background.color, { property: "color" }),
    "--card-border-color": resolveToken(props.border.color, {
      property: "color",
    }),
    "--card-border-width": resolveToken(props.border.width, {
      prefix: "border-width",
      property: "border-width",
    }),
    "--card-border-style": borderStyle(props.border.style),
    "--card-radius": resolveToken(props.border.radius, {
      prefix: "radius",
      property: "border-radius",
    }),
    "--card-shadow": boxShadow(props.shadow),
    "--eyebrow-color": resolveToken(props.eyebrow.color, {
      property: "color",
    }),
    "--eyebrow-size": resolveToken(props.eyebrow.size, {
      prefix: "font-size",
      property: "font-size",
    }),
    ...accentStyle(props.accent),
  };
  return Object.fromEntries(
    Object.entries(style).filter(([, value]) => value !== undefined),
  );
});
</script>

<template>
  <component :is="tag" class="card" :style="cardStyle">
    <div v-if="$slots.eyebrow || eyebrow.content" class="eyebrow">
      <slot name="eyebrow">{{ eyebrow.content }}</slot>
    </div>
    <slot />
  </component>
</template>

<style scoped>
.card {
  /* Defaults, declared on every card so a nested Card never inherits its parent's. */
  --card-bg: white;
  --card-border-color: var(--line);
  --card-border-width: var(--border-width--md);
  --card-border-style: solid;
  --card-radius: var(--radius--lg);
  --card-shadow: var(--shadow--md);

  /* Per side, so accent can thicken and colour individual sides. */
  --card-border-top-width: var(--card-border-width);
  --card-border-right-width: var(--card-border-width);
  --card-border-bottom-width: var(--card-border-width);
  --card-border-left-width: var(--card-border-width);
  --card-border-top-color: var(--card-border-color);
  --card-border-right-color: var(--card-border-color);
  --card-border-bottom-color: var(--card-border-color);
  --card-border-left-color: var(--card-border-color);

  --eyebrow-color: var(--accent-text);
  --eyebrow-size: var(--font-size--sm);

  display: block;
  padding: 20px;
  margin-bottom: 20px;

  color: var(--muted);
  background: var(--card-bg);
  border-style: var(--card-border-style);
  border-width: var(--card-border-top-width) var(--card-border-right-width)
    var(--card-border-bottom-width) var(--card-border-left-width);
  border-color: var(--card-border-top-color) var(--card-border-right-color)
    var(--card-border-bottom-color) var(--card-border-left-color);
  border-radius: var(--card-radius);
  box-shadow: var(--card-shadow);

  animation: var(--animation-pop-in);
}

.card .eyebrow :deep(*),
.card .eyebrow {
  margin: 0 0 7px;

  color: var(--eyebrow-color);

  font-size: var(--eyebrow-size);
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
</style>
