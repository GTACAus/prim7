<script setup>
import StyledUIComponent from "./StyledUIComponent.vue";

/*
  Pill: a small rounded label (status chips, badges, section titles...).
  A StyledUIComponent with pill defaults; takes every StyledUIComponent style
  prop (text, background, border, shadow, accent, padding, margin, tag).

    <Pill>Lesson 5</Pill>
    <Pill :background="{ color: 'soft-orange' }" :text="{ color: 'text' }">
      Critically endangered
    </Pill>
    <Pill tag="h2">Part A</Pill>
*/
</script>

<template>
  <StyledUIComponent tag="span" class="pill">
    <slot />
  </StyledUIComponent>
</template>

<style scoped>
.pill {
  /* Pill defaults (see StyledUIComponent for the full list). */
  --ui-color: var(--text--on-accent);
  --ui-font-size: var(--font-size--sm);
  --ui-font-weight: var(--font-weight--bold);
  --ui-bg: var(--bg--accent--strong);
  --ui-radius: var(--radius--pill);
  --ui-shadow: var(--shadow--sm);
  --ui-padding: var(--space--sm) var(--space--lg);
}

/* Real properties sit in :where() so a caller's class always overrides them. */
:where(.pill) {
  display: inline-block;

  letter-spacing: var(--letter-spacing--sm);
  text-transform: uppercase;
}
</style>
