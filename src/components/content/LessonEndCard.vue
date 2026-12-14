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
  <div class="lesson-completion-card" role="status" aria-live="polite">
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
  </div>
</template>

<style scoped>
.lesson-completion-card {
  margin-top: 28px;
  overflow: hidden;

  background: var(--paper);
  border: 3px solid var(--line);
  border-radius: 18px;
  box-shadow: var(--shadow--md);

  color: var(--text);
  text-align: center;

  --banner-bg: var(--green--soft);
  --pill-bg: var(--purple--soft);
  --pill-border: var(--purple);
  --heading-color: var(--text);

  animation: pop-fade-in 0.5s ease;
}

/* dark theme: the soft pastels would clash with white text */
:root[data-theme="dark"] .lesson-completion-card {
  --banner-bg: var(--bg--accent--strong);
  --pill-bg: var(--bg--surface);
  --heading-color: var(--text--accent);
}

.lesson-completion-banner {
  padding: 22px 20px 18px;

  background: var(--banner-bg);
  border-bottom: 3px solid var(--line);
}

.lesson-completion-banner h2 {
  display: block;
  margin: 0 0 4px;

  text-transform: capitalize;
  color: var(--heading-color);
  font-size: 2rem;
  letter-spacing: 0.01em;
}

.lesson-completion-banner h3 {
  display: block;
  margin: 0;

  color: var(--text--accent);
  font-size: 1.15rem;
  text-transform: uppercase;
  font-weight: 700;
  letter-spacing: 0.06em;
}

.lesson-completion-body {
  padding: 20px 24px 24px;
}

.lesson-recap-intro {
  margin: 0;
  color: var(--text);
  font-weight: 700;
  line-height: 1.5;
}

.lesson-recap-list {
  display: grid;
  width: fit-content;
  max-width: 100%;
  gap: 8px;
  margin: 12px auto 16px;
  padding: 0;

  color: var(--text);
  text-align: left;
  line-height: 1.4;
  list-style: none;
  counter-reset: recap;
}

.lesson-recap-list :deep(li) {
  display: flex;
  align-items: center;
  gap: 10px;

  margin: 0;
  padding: 8px 14px 8px 8px;

  border: 2px solid var(--pill-border);
  color: var(--text);
  font-weight: 700;
  border-radius: 999px;
  counter-increment: recap;
}

.lesson-recap-list :deep(li)::before {
  content: counter(recap);

  display: grid;
  flex: none;
  place-items: center;
  width: 1.7rem;
  height: 1.7rem;

  background: var(--yellow--soft);
  border: 2px solid var(--bg--highlight--strong);
  border-radius: 50%;

  color: var(--text--on-highlight, var(--text));
  font-size: 0.85rem;
  font-weight: 700;
}

.lesson-completion-closing {
  padding-top: 16px;
  border-top: 2px dashed var(--green);
}

.lesson-completion-closing p {
  margin: 0;
  color: var(--text);
  line-height: 1.5;
}

.lesson-completion-actions {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 10px;

  width: 240px;
  max-width: 100%;
  margin: 14px auto 0;
}

/* Both buttons fill the column; overrides the header's save button layout */
.lesson-completion-actions :deep(.save-work-button),
.lesson-completion-actions :deep(.home-button) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;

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
  --background-hover: var(--yellow--soft);
  --background-active: var(--yellow);

  border-top: 5px solid var(--bg--highlight--strong);
}

:deep(.save-work-button) {
  background: var(--purple) !important;
  color: var(--paper) !important;
}

:deep(.save-work-button:hover) {
  transform: translateY(-2px);
  box-shadow: 0 6px 0 var(--line);
}

:deep(.save-work-button:active) {
  transform: translateY(3px);
  box-shadow: 0 1px 0 var(--line);
}

@media (max-width: 800px) {
  :deep(.save-work-button),
  :deep(.home-button) {
    padding: 10px 14px;
    font-size: 0.7rem;
    white-space: nowrap;
  }
}
</style>
