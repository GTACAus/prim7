<script setup>
import { computed } from "vue";
import Callout from "./Callout.vue";
import { feedbackRole } from "@/utils/feedbackRole.js";

/*
  Feedback: the result box shown after a check or an answer.
  A Callout coloured by its variant (see src/utils/feedbackRole.js):
    success   -> green (bg--success, line--success)
    try-again -> orange (bg--danger, line--danger)
    anything else, or none -> blue (bg--info, line--info)

    <Feedback v-if="feedback" :variant="feedback.variant" :title="feedback.title">
      {{ feedback.text }}
    </Feedback>

  variant: "success", "try-again" (or "feedback-success" / "feedback-try-again").
  title:   optional bold first line (or the #title slot).
  show:    false hides the box but keeps it in the page, so a screen reader
           still announces it when it appears (it is a polite live region).
           Use v-if instead when that does not matter.
  Takes every StyledUIComponent style prop (margin, padding, tag...).
*/
const props = defineProps({
  variant: { type: String, default: "" },
  title: { type: String, default: "" },
  show: { type: Boolean, default: true },
});

const role = computed(() => feedbackRole(props.variant));
</script>

<template>
  <Callout
    class="feedback"
    :class="[`feedback--${role}`, { 'feedback--hidden': !show }]"
    :background="{ color: `bg--${role}` }"
    :accent="{ color: `line--${role}`, left: 'xl' }"
    role="status"
    aria-live="polite"
  >
    <strong v-if="title || $slots.title" class="feedback-title">
      <slot name="title">{{ title }}</slot>
    </strong>
    <slot />
  </Callout>
</template>

<style scoped>
.feedback {
  --ui-margin: var(--margin--lg) 0 0;
  --ui-padding: var(--padding--md) var(--padding--lg);
}

/* Real properties sit in :where() so a caller's class always overrides them. */
:where(.feedback) {
  color: var(--text);
  line-height: 1.45;
  animation: var(--animation--pop-in);
}

.feedback.feedback--hidden {
  display: none;
}

.feedback-title {
  display: block;
  margin-bottom: var(--space--xs);
  font-weight: var(--font-weight--bold);
}
</style>
