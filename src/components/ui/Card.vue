<script setup>
import { reactive } from "vue";

const props = defineProps({
  tag: { type: String, default: "div" },
  accent: { type: Object },
  background: { type: Object },
  shadow: { type: Object },
  border: { type: Object },
  eyebrow: { type: Object },
});

function isDefinedCSSVariable(variable) {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(`--${variable}`)
    .trim();

  return value !== "";
}

function createValidStyle(style) {
  const validStyles = Object.fromEntries(
    Object.entries(style).filter(([prop, value]) =>
      isDefinedCSSVariable(value),
    ),
  );
}

const background = ref("");

background.value = isDefinedCSSVariable(props.background.color)
  ? `--${props.background.color}`
  : props.background.color;

const shadow = ref("");

shadow.value = isDefinedCSSVariable(props.shadow.color)
  ? COLORS[props.background.color]
  : props.background.color;
</script>

<template>
  <component
    :is="tag"
    class="card"
    :style="{ '--background': background, '--shadow': }"
  >
    <div v-if="$slots.eyebrow || props.eyebrow" class="eyebrow">
      <slot name="eyebrow">{{ eyebrow }}</slot>
    </div>
    <slot />
  </component>
</template>

<style scoped>
.card {
  border-radius: var(--radius--lg);
  color: var(--muted);
  display: block;
  padding: 20px;
  margin-bottom: 20px;
  background: white;
  border: var(--border--md);
  box-shadow: var(--box-shadow--md);

  animation: pop-fade-in 0.5s ease;
}
.eyebrow {
  margin: 0 0 7px;

  color: var(--accent-text);

  font-size: 0.76rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
</style>
