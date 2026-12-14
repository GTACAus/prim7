<script setup>
import StyledUIComponent from "./StyledUIComponent.vue";

/*
  NumberBadge: the round numbered marker beside a step, callout or card.
  A StyledUIComponent with badge defaults; takes every StyledUIComponent style
  prop (text, background, border, shadow, accent, padding, margin, tag).

    <NumberBadge>1</NumberBadge>
    <NumberBadge size="lg" :background="{ color: 'bg--accent' }">2</NumberBadge>

  size: sm (32px) | md (38px, default) | lg (42px)
*/
defineProps({
  size: {
    type: String,
    default: "md",
    validator: (value) => ["sm", "md", "lg"].includes(value),
  },
});
</script>

<template>
  <StyledUIComponent
    tag="span"
    :class="['number-badge', `number-badge--${size}`]"
  >
    <slot />
  </StyledUIComponent>
</template>

<style scoped>
.number-badge {
  /* NumberBadge defaults (see StyledUIComponent for the full list). */
  --ui-font-weight: var(--font-weight--bold);
  --ui-bg: var(--bg--highlight--strong);
  --ui-color: var(--text--on-highlight);
  --ui-radius: var(--radius--round);
  --ui-animation: none;

  --number-badge-size: 38px;
}

/* Real properties sit in :where() so a caller's class always overrides them. */
:where(.number-badge) {
  display: inline-grid;
  place-items: center;
  flex-shrink: 0;
  box-sizing: border-box;
  width: var(--number-badge-size);
  height: var(--number-badge-size);

  line-height: 1;
}

.number-badge--sm {
  --number-badge-size: 32px;
}

.number-badge--lg {
  --number-badge-size: 42px;
}
</style>
