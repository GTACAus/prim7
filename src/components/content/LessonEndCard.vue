<script setup>
/*
  "Well done!" card shown when a lesson's last activity is finished, with the
  Save my work and Home buttons.

    <LessonEndCard
      v-if="finished"
      :lesson-number="3"
      :practiced="['Observing and investigating yeast', ...]"
    />

  The parent decides when it shows (v-if / v-show).
*/
import Button from "@/components/ui/Button.vue";
import Card from "@/components/ui/Card.vue";
import { saveLessonPDF, savingPDF } from "@/composables/useSaveLessonPDF.js";

defineProps({
  lessonNumber: { type: [Number, String], required: true },
  // the skills listed under "In Lesson N, you practiced:"
  practiced: { type: Array, default: () => [] },
  // optional wording overrides (defaults are the standard text)
  title: { type: String, default: "" },
  practicedIntro: { type: String, default: "" },
  closing: { type: Array, default: null },
});
</script>

<template>
  <Card
    class="lesson-completion-card"
    role="status"
    aria-live="polite"
    :background="{ color: 'bg--card' }"
    :border="{ width: 'lg', radius: 'md' }"
    padding="0"
    margin="xl 0 0"
  >
    <header class="lesson-completion-banner">
      <h2>
        {{ title || `You have completed Lesson ${lessonNumber}` }}
      </h2>
      <h3 v-if="!title">Well Done!</h3>
    </header>
    <div class="lesson-completion-body">
      <p class="lesson-recap-intro">
        {{ practicedIntro || `In Lesson ${lessonNumber}, you practiced:` }}
      </p>
      <ol class="lesson-recap-list">
        <li v-for="item in practiced" :key="item">{{ item }}</li>
        <slot name="list" />
      </ol>
      <div class="lesson-completion-closing">
        <template v-if="closing">
          <p v-for="line in closing" :key="line">{{ line }}</p>
        </template>
        <template v-else>
          <p>You can save your work using the button below.</p>
          <p>
            Click the <strong>Home button</strong> to choose your next lesson.
          </p>
        </template>
      </div>
      <div class="lesson-completion-actions">
        <Button
          class="save-work-button"
          symbol="💾"
          :disabled="savingPDF"
          @click="saveLessonPDF"
        >
          {{ savingPDF ? "Saving…" : "Save my work" }}
        </Button>
        <Button class="home-button lesson-completion-home" to="/" symbol="🏠">
          Home
        </Button>
      </div>
    </div>
  </Card>
</template>

<style scoped>
.lesson-completion-card {
  overflow: hidden;

  text-align: center;

  --banner-bg: var(--bg--success);
  --pill-bg: var(--bg--accent);
  --pill-border: var(--line--accent);
  --heading-color: var(--text);
}

/* dark theme: the soft pastels would clash with white text */
:root[data-theme="dark"] .lesson-completion-card {
  --banner-bg: var(--bg--accent--strong);
  --pill-bg: var(--bg--surface);
  --heading-color: var(--text--accent);
}

.lesson-completion-banner {
  padding: var(--padding--xl) var(--padding--xl) var(--padding--lg);

  background: var(--banner-bg);
  border-bottom: var(--border--lg);
}

.lesson-completion-banner h2 {
  display: block;
  margin: 0 0 var(--space--xs);

  text-transform: capitalize;
  color: var(--heading-color);
  font-size: var(--font-size--xl);
}

.lesson-completion-banner h3 {
  display: block;
  margin: 0;

  color: var(--text--accent);
  font-size: var(--font-size--lg);
  text-transform: uppercase;
  font-weight: var(--font-weight--bold);
  letter-spacing: var(--letter-spacing--sm);
}

.lesson-completion-body {
  padding: var(--padding--xl);
}

.lesson-recap-intro {
  margin: 0;
  font-weight: var(--font-weight--bold);
  line-height: 1.5;
}

.lesson-recap-list {
  display: grid;
  width: fit-content;
  max-width: 100%;
  gap: var(--space--sm);
  margin: var(--margin--md) auto var(--margin--lg);
  padding: 0;

  text-align: left;
  line-height: 1.4;
  list-style: none;
  counter-reset: recap;
}

.lesson-recap-list :deep(li) {
  display: flex;
  align-items: center;
  gap: var(--space--md);

  margin: 0;
  padding: var(--padding--sm) var(--padding--lg) var(--padding--sm)
    var(--padding--sm);

  border: var(--border-width--md) solid var(--pill-border);
  color: var(--text);
  font-weight: var(--font-weight--bold);
  border-radius: var(--radius--pill);
  counter-increment: recap;
}

.lesson-recap-list :deep(li)::before {
  content: counter(recap);

  display: grid;
  flex: none;
  place-items: center;
  width: 1.7rem;
  height: 1.7rem;

  background: var(--bg--highlight);
  border: var(--border-width--md) solid var(--line--highlight);
  border-radius: var(--radius--round);

  color: var(--text--on-highlight);
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
}

.lesson-completion-closing {
  padding-top: var(--padding--lg);
  border-top: var(--border-width--md) dashed var(--line--success);
}

.lesson-completion-closing p {
  margin: 0;
  line-height: 1.5;
}

.lesson-completion-actions {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: var(--space--md);

  width: 240px;
  max-width: 100%;
  margin: var(--margin--lg) auto 0;
}

/* Both buttons fill the column; overrides the header's save button layout */
.lesson-completion-actions :deep(.save-work-button),
.lesson-completion-actions :deep(.home-button) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space--sm);

  width: 100%;
  margin: 0;
}

.lesson-completion-actions :deep(.home-button) {
  --background: var(--bg--card);
  --color: var(--text);
}

/* Same look as the header's buttons (PageHeader.vue). Kept light (no
   .lesson-completion-actions) so the colour theme's header-button rules still win. */
:deep(.home-button) {
  --background-hover: var(--bg--highlight);
  --background-active: var(--bg--highlight--strong);

  border-top: var(--border-width--lg--bold) solid var(--line--highlight);
}

:deep(.save-work-button) {
  background: var(--bg--accent--strong) !important;
  color: var(--text--on-accent) !important;
}

:deep(.save-work-button:hover) {
  transform: translateY(-2px);
  box-shadow: var(--shadow--md);
}

:deep(.save-work-button:active) {
  transform: translateY(3px);
  box-shadow: 0 var(--border-width--sm) 0 var(--line);
}

@media (max-width: 800px) {
  :deep(.save-work-button),
  :deep(.home-button) {
    padding: var(--padding--md) var(--padding--lg);
    font-size: var(--font-size--xs);
    white-space: nowrap;
  }
}
</style>
