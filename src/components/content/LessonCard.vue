<script setup>
import Card from "@/components/ui/Card.vue";

// LessonCard's own look. Whatever the parent passes is spread on top, key by
// key, so :accent="{ color: 'orange' }" keeps top: 'lg' and only adds the colour.
const DEFAULTS = {
  background: { color: "paper" },
  accent: { top: "lg" },
  eyebrow: { color: "purple", size: "sm" },
};

const props = defineProps({
  background: { type: Object, default: () => ({}) },
  accent: { type: Object, default: () => ({}) },
  eyebrow: { type: Object, default: () => ({}) },
});
</script>

<template>
  <Card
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
  position: relative;
}

.intro-card::before {
  content: "";
  display: block;

  width: 54%;
  margin: 0 0 18px;

  border-top: 3px dashed var(--marker-2);
}

.intro-card h2 {
  margin: 0 0 9px;

  color: var(--text);

  font-size: 1.25rem;
  font-weight: 700;
}

.intro-eyebrow {
  margin: 0 0 7px;

  color: var(--accent-text);

  font-size: 0.76rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.intro-card p {
  color: var(--muted);
  line-height: 1.6;
}
</style>
