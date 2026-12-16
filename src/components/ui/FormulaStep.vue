<script setup>
import StyledUIComponent from "./StyledUIComponent.vue";
import NumberBadge from "./NumberBadge.vue";

/*
  FormulaStep: one numbered step in a FormulaCard ("1  Change one factor").
  A StyledUIComponent with step defaults (surface background, line border,
  soft shadow); takes every StyledUIComponent style prop (text, background,
  border, shadow, accent, padding, margin, tag).

    <FormulaCard>
      <FormulaStep :number="1" badge-color="bg--accent--alt">
        <strong>Change one factor</strong>
        <span>Choose the independent variable.</span>
      </FormulaStep>
    </FormulaCard>

  number:      the badge text
  badge-color: a colour token for the badge background (default: the badge's own)
  #badge slot: replaces the badge (e.g. to give it an id)

  The body takes <strong> (the step) and <span> (its detail), or a <strong>
  followed by a <ul> of points.
*/
defineProps({
  number: { type: [Number, String], default: null },
  badgeColor: { type: String, default: "" },
});
</script>

<template>
  <StyledUIComponent class="formula-step">
    <slot name="badge">
      <NumberBadge
        v-if="number != null"
        :background="badgeColor ? { color: badgeColor } : {}"
        >{{ number }}</NumberBadge
      >
    </slot>
    <div class="formula-step-body">
      <slot />
    </div>
  </StyledUIComponent>
</template>

<style scoped>
.formula-step {
  /* FormulaStep defaults (see StyledUIComponent for the full list). */
  --ui-bg: var(--bg--surface);
  --ui-radius: var(--radius--sm);
  --ui-shadow: var(--shadow--soft);
  --ui-padding: var(--padding--md);
  --ui-animation: none;
}

/* Real properties sit in :where() so a caller's class always overrides them. */
:where(.formula-step) {
  display: grid;
  grid-template-columns: 52px 1fr;
  align-items: center;
  gap: var(--space--md);
}

@media (max-width: 650px) {
  :where(.formula-step) {
    grid-template-columns: 44px 1fr;
  }
}

.formula-step-body :deep(strong) {
  display: block;
  margin-bottom: var(--space--xs);
  color: var(--text);
}

.formula-step-body :deep(span) {
  color: var(--text--muted);
  line-height: 1.45;
}

.formula-step-body :deep(ul) {
  margin: var(--space--xs) 0 0;
  padding-left: var(--padding--xl);
  color: var(--text--muted);
}

.formula-step-body :deep(li) {
  margin: var(--space--xs) 0;
  line-height: 1.4;
}
</style>
