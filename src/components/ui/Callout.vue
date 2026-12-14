<script setup>
import StyledUIComponent from "./StyledUIComponent.vue";
import NumberBadge from "./NumberBadge.vue";

/*
  Callout: a short highlighted note inside a section ("Now it's time to...",
  a rule to remember, a numbered instruction).
  A StyledUIComponent with callout defaults (soft highlight background, small
  radius, small shadow); takes every StyledUIComponent style prop (text,
  background, border, shadow, accent, padding, margin, tag).

    <Callout>Make sure you are in an area without distractions.</Callout>
    <Callout :number="1">Put the independent variable in the first column.</Callout>
    <Callout :background="{ color: 'bg--surface' }" :accent="{ color: 'yellow', top: 'xl' }">
      <template #badge><NumberBadge size="sm" :background="{ color: 'bg--accent--alt' }">2</NumberBadge></template>
      ...
    </Callout>

  number: shows a small NumberBadge before the content. The #badge slot
          replaces that badge (e.g. to colour it).
*/
defineProps({
  number: { type: [Number, String], default: null },
});
</script>

<template>
  <StyledUIComponent
    class="callout"
    :class="{ 'callout--badged': $slots.badge || number != null }"
  >
    <slot name="badge">
      <NumberBadge v-if="number != null" size="sm">{{ number }}</NumberBadge>
    </slot>
    <div v-if="$slots.badge || number != null" class="callout-body">
      <slot />
    </div>
    <slot v-else />
  </StyledUIComponent>
</template>

<style scoped>
.callout {
  /* Callout defaults (see StyledUIComponent for the full list). */
  --ui-bg: var(--bg--highlight);
  --ui-radius: var(--radius--sm);
  --ui-shadow: none;
  --ui-padding: var(--padding--md) var(--padding--lg);
  --ui-margin: 0 0 var(--margin--lg);
  --ui-animation: none;
}

/* Real properties sit in :where() so a caller's class always overrides them. */
:where(.callout) {
  display: block;
}

:where(.callout--badged) {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: var(--space--md);
}

.callout-body > :deep(:first-child) {
  margin-top: 0;
}

.callout-body > :deep(:last-child) {
  margin-bottom: 0;
}
</style>
