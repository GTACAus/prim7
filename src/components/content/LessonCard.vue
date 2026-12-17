<script setup>
import Card from "@/components/ui/Card.vue";

// LessonCard's own look. Whatever the parent passes is spread on top, key by
// key, so :accent="{ color: 'line--accent' }" keeps top: 'xl' and only adds the colour.
const DEFAULTS = {
  background: { color: "bg--card" },
  accent: { top: "xl" },
  // no eyebrow colour: Card's default (--text--accent) follows the theme
  eyebrow: { size: "sm" },
};

const props = defineProps({
  background: { type: Object, default: () => ({}) },
  accent: { type: Object, default: () => ({}) },
  eyebrow: { type: Object, default: () => ({}) },
});
</script>

<template>
  <Card
    class="intro-card"
    :background="{ ...DEFAULTS.background, ...props.background }"
    :accent="{ ...DEFAULTS.accent, ...props.accent }"
    :eyebrow="{ ...DEFAULTS.eyebrow, ...props.eyebrow }"
  >
    <!-- Pass the eyebrow on to Card's #eyebrow slot (only when one was given,
         so Card doesn't draw an empty eyebrow). -->
    <template v-if="$slots.eyebrow" #eyebrow>
      <slot name="eyebrow" />
    </template>
    <slot name="content" />
  </Card>
</template>

<style scoped>
.intro-card {
  --ui-shadow: var(--shadow--lift);
}

.intro-card::before {
  content: "";
  display: block;

  width: 54%;
  margin: 0 0 var(--margin--lg);

  border-top: var(--border-width--lg) dashed var(--bg--highlight--alt);
}
</style>
