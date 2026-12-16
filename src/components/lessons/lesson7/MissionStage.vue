<script setup>
import WindowHeader from "./WindowHeader.vue";

/*
  One stage of an expedition mission: the terminal-window frame around it,
  the "Mission 02 · Stage 3 of 8" row and the stage's feedback box (filled
  by CHECK).

    <MissionStage id="m2-symbol-match" bar="Mission 2"
                  label="Mission 02" chip="Stage 3 of 8"
                  prompt="Match all four parts, then press CHECK."
                  :feedback="feedback">
      ...stage content...
    </MissionStage>

  The title bar reads "Expedition Log // <bar>". prompt (HTML) is the
  yellow instruction box under the content.
  feedback: { variant: "success" | "try-again", title, text } or null.
  Only the current stage is shown (active, set by <Expedition>). It swipes
  in from the left when it becomes active and out to the right when another
  stage takes over; <Expedition> stacks all stages in one grid cell so the
  two overlap while they swap.
*/
defineProps({
  id: { type: String, required: true },
  bar: { type: String, required: true },
  label: { type: String, default: "" },
  chip: { type: String, default: "" },
  dots: { type: Boolean, default: true },
  active: { type: Boolean, default: false },
  feedback: { type: Object, default: null },
  prompt: { type: String, default: "" },
});
</script>

<template>
  <Transition name="stage-swipe" appear>
    <div
      v-show="active"
      class="mission-stage"
      :class="{ active }"
      :data-stage-id="id"
    >
      <div class="mission-window">
        <WindowHeader :dots="dots">Expedition Log // {{ bar }}</WindowHeader>
        <div class="mission-window-body">
          <!-- The title bar already shows the mission, so only show stage progress. -->
          <div v-if="chip" class="stage-progress-row">
            <span class="stage-progress-chip surface--light">{{ chip }}</span>
          </div>

          <slot />

          <div
            class="variable-feedback stage-feedback surface--light"
            :class="feedback ? 'feedback-' + feedback.variant : null"
            role="status"
            aria-live="polite"
          >
            <template v-if="feedback">
              <strong class="ball-pair-feedback-title">{{
                feedback.title
              }}</strong>
              <span class="ball-pair-feedback-text">{{ feedback.text }}</span>
            </template>
          </div>
          <p v-if="prompt" class="activity-prompt surface--light" v-html="prompt"></p>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
/* Lesson 7 (Expedition Log). Colours come from the "dark" theme in
   src/styles/themes.css (--exp-* variables). */

.mission-window {
  --border-colour: var(--mission-border);

  width: 100%;
  margin: 0 auto;
  overflow: hidden;
  border: var(--border-width--lg) solid var(--mission-border);
  border-radius: var(--radius--md);
  background: var(--mission-bg);
  color: var(--mission-text);
  box-shadow: 0 8px 0 rgba(0, 0, 0, 0.3);
  animation: border-pulse 3s ease-in-out infinite;
}

.mission-window-body {
  padding: var(--padding--xl);
}

.mission-window :deep(h3) {
  margin: 0 0 var(--margin--sm);
  font-family: "Press Start 2P", sans-serif;
  font-weight: var(--font-weight--bold);
  color: var(--mission-text);
  font-size: clamp(1.55rem, 3vw, 2.3rem);
}

.mission-window :deep(h3)::after {
  content: "";
  margin-left: var(--space--xs);
  display: inline-block;
  width: 2px;
  height: clamp(1.55rem, 3vw, 2.3rem);
  background: currentColor;
  animation: cursor-pulse 1.5s ease-in-out 0s infinite;
}

@keyframes cursor-pulse {
  0%,
  10% {
    opacity: 0;
  }
  20%,
  80% {
    opacity: 1;
  }
  90%,
  100% {
    opacity: 0;
  }
}

.variable-feedback {
  display: none;
  gap: var(--space--xs);
  margin-top: var(--margin--lg);
  padding: var(--padding--lg);
  border: var(--border--lg);
  border-radius: var(--radius--sm);
  line-height: 1.45;
  animation: pop-fade-in 0.5s ease;
}

.variable-feedback {
  color: var(--text);
}

/* Only show feedback after CHECK has given it a result */
.variable-feedback.feedback-success,
.variable-feedback.feedback-try-again {
  display: grid;
}

.feedback-success {
  background: var(--bg--success);
  border-left: var(--border-width--xl--bold) solid var(--line--success);
}

.feedback-try-again {
  background: var(--bg--danger);
  border-left: var(--border-width--xl--bold) solid var(--line--danger);
}

.ball-pair-feedback-title {
  font-weight: var(--font-weight--extrabold);
}

.ball-pair-feedback-text {
  color: var(--text);
}

/* v-show hides inactive stages. Every stage sits in the same grid cell of
   its mission section (see .expedition-mission in Expedition.vue), so the
   stage swiping out and the one swiping in overlap instead of stacking. */
.mission-stage {
  grid-area: 1 / 1;
  min-width: 0;
}

/* swipe in from the left, swipe out to the right */
.stage-swipe-enter-active,
.stage-swipe-leave-active {
  transition:
    transform 0.4s ease,
    opacity 0.4s ease;
}

.stage-swipe-enter-from {
  transform: translateX(-100%);
  opacity: 0;
}

.stage-swipe-leave-to {
  transform: translateX(100%);
  opacity: 0;
}

/* the leaving stage must not catch clicks meant for the new one */
.stage-swipe-leave-active {
  pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
  .stage-swipe-enter-active,
  .stage-swipe-leave-active {
    transition: none;
  }
}

/* The yellow instruction box: the prompt prop, and the few stages that
   place their own box in the slot (so :slotted as well). */
.activity-prompt,
:slotted(.activity-prompt) {
  margin-top: var(--margin--lg);
  padding: var(--padding--lg);
  border: var(--border--md);
  border-left: var(--border-width--xl--bold) solid var(--line--highlight);
  border-radius: var(--radius--sm);
  background: var(--bg--highlight);
  color: var(--text);
  line-height: 1.5;
  font-weight: var(--font-weight--semibold);
}

.stage-progress-row {
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  /* justify-content: space-between; */
  gap: var(--space--md);
  margin-bottom: var(--margin--lg);
}

@media (max-width: 520px) {
  .mission-window-body {
    padding: var(--padding--lg);
  }
}
</style>
