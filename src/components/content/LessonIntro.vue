<script setup>
import Button from "@/components/ui/Button.vue";
import LessonCard from "./LessonCard.vue";
import Grid from "@/components/layout/Grid.vue";
/*
  Lesson introduction: label, title, summary, worksheet download and an
  optional objectives / "think like a scientist" grid.

    <LessonIntro label="Lesson 1" title="Questioning and Predicting"
                 :worksheet="asset('worksheets/l1-worksheet.pdf')"
                 :objective="objective" :criteria="criteria">
      Summary text (may contain <strong>HTML</strong>).

      <template #observation> ...contents of the right-hand card... </template>
    </LessonIntro>

  Slots: default = summary, title = rich title (when plain text isn't enough),
  actions = extra buttons beside the worksheet button, mission = block between
  the heading and the grid, observation = right-hand grid card.
*/
defineProps({
  label: { type: String, default: "" },
  title: { type: String, default: "" },
  // URL of the worksheet PDF; omit for no download button
  worksheet: { type: String, default: "" },
  // extra class on the header
  introClass: { type: String, default: "" },
  // learning objective (HTML) and success criteria (array of HTML strings)
  objective: { type: String, default: "" },
  criteria: { type: Array, default: () => [] },
});
</script>

<template>
  <header class="lesson-intro" :class="introClass">
    <div class="lesson-heading">
      <span class="lesson-label">{{ label }}</span>

      <!-- clicking the title five times opens the hidden teacher menu -->
      <h1 id="teacherTrigger" class="lesson-title" :title="title">
        <slot name="title">{{ title }}</slot>
      </h1>

      <p v-if="$slots.default" class="lesson-summary"><slot /></p>

      <div v-if="$slots.actions" class="intro-actions">
        <Button
          v-if="worksheet"
          class="worksheet-button"
          :href="worksheet"
          download
          symbol="📄"
        >
          Download worksheet
        </Button>
        <slot name="actions" />
      </div>
      <Button
        v-else-if="worksheet"
        class="worksheet-button"
        :href="worksheet"
        download
        symbol="📄"
      >
        Download worksheet
      </Button>
    </div>

    <slot name="mission" />

    <Grid v-if="objective || $slots.observation" :cols="2" gap="lg">
      <LessonCard v-if="objective" class="objectives-card">
        <template #eyebrow>
          <p>Learning objective</p>
        </template>
        <template #content>
          <p class="learning-objective-text" v-html="objective"></p>

          <p class="success-heading">Success criteria</p>
          <ol class="objective-list">
            <li v-for="(item, i) in criteria" :key="i" v-html="item"></li>
          </ol>
        </template>
      </LessonCard>

      <LessonCard v-if="$slots.observation" class="observation-card">
        <template #eyebrow>
          <p>Think like a scientist</p>
        </template>
        <template #content>
          <slot name="observation" />
        </template>
      </LessonCard>
    </Grid>
  </header>
</template>

<style scoped>
.lesson-title {
  user-select: none;
}

.intro-actions {
  display: inline-flex;
  flex-direction: column;
  gap: var(--space--sm);
  align-items: center;
}

/* ---------- Lesson introduction ---------- */

.lesson-intro {
  position: relative;

  padding-top: var(--padding--2xl);
}

.lesson-label {
  display: inline-block;

  margin-bottom: var(--margin--md);
  padding: var(--padding--sm) var(--padding--lg);

  background: var(--accent);
  color: var(--on-accent);

  border: var(--border--md);
  border-radius: var(--radius--pill);

  box-shadow: var(--box-shadow--sm);

  font-size: var(--font-size--sm);
  font-weight: 700;
  letter-spacing: var(--letter-spacing--sm);
  text-transform: uppercase;
}

.lesson-summary {
  max-width: 700px;
  margin: 0 auto;
  margin-bottom: var(--margin--md);

  color: var(--color--muted);

  font-size: var(--font-size--base);
  line-height: 1.7;
}

:deep(.objectives-card) {
  border-top: var(--border--bold--lg);
  border-top-color: var(--orange);
}

:deep(.observation-card) {
  border-top: var(--border--bold--lg);
  border-top-color: var(--purple);
}

:deep(.objective-list) {
  margin: var(--margin--lg) 0 0;
  padding: 0;

  list-style: none;

  counter-reset: objective;
}

:deep(.objective-list > li) {
  position: relative;
  display: block;
  min-height: 42px;
  margin-bottom: var(--margin--md);
  padding: 30px 12px 30px 50px;

  background: var(--surface);
  border: 2px solid var(--line);
  border-radius: 14px;

  box-shadow: 0 3px 0 var(--soft);

  color: var(--text);
  line-height: 1.45;

  counter-increment: objective;
}

:deep(.objective-list > li ul) {
  list-style: none;
  padding-left: var(--padding--md);
}

:deep(.objective-list > li li) {
  position: relative;
  padding-left: var(--padding--lg);
}

:deep(.objective-list > li li::before) {
  content: "";
  position: absolute;
  left: 0;
  top: 0.4rem;
  width: 0.5rem;
  height: 0.5rem;
  border: var(--border--md);
  border-radius: var(--radius--round);
  background: var(--marker);
}

:deep(.objective-list > li li:nth-child(2n)::before) {
  background: var(--soft-purple);
}

:deep(.objective-list > li li:nth-child(3n)::before) {
  background: var(--mint);
}

:deep(.objective-list > li:last-child) {
  margin-bottom: 0;
}

:deep(.objective-list > li::before) {
  content: counter(objective);

  position: absolute;
  left: 10px;

  display: flex;
  align-items: center;
  justify-content: center;

  width: 30px;
  height: 30px;

  background: var(--marker);
  border: var(--border--md);
  border-radius: var(--radius--round);

  color: var(--on-marker);
  font-weight: 700;
}

:deep(.learning-objective-text) {
  margin: var(--margin--md) 0 var(--margin--lg);
  padding: var(--padding--md) var(--padding--lg);

  background: var(--soft-yellow);
  border: var(--border--md);
  border-radius: var(--radius--sm);

  box-shadow: var(--box-shadow--sm);

  color: var(--text);
  font-weight: 600;
  line-height: 1.55;
}

:deep(.success-heading) {
  margin: 0 0 var(--margin--md);

  color: var(--text);

  font-size: var(--font-size--base);
  font-weight: 700;
}

:deep(.stw-explanation) {
  display: grid;
  gap: var(--space--sm);

  margin-top: var(--margin--lg);
}

:deep(.stw-explanation div) {
  display: grid;
  grid-template-columns: 76px 1fr;
  align-items: center;
  gap: var(--space--md);

  padding: var(--padding--md);

  background: var(--soft-yellow);
  border: var(--border--md);
  border-radius: var(--radius--md);
}

:deep(.stw-explanation strong) {
  color: var(--text);
}

:deep(.stw-explanation span) {
  color: var(--muted);
}

:deep(.stw-explanation div:nth-child(2)) {
  background: var(--soft-green);
}

:deep(.stw-explanation div:nth-child(3)) {
  background: var(--soft-purple);
}

.worksheet-button {
  display: inline-block;
  --background: var(--marker);
  --color: var(--on-marker);
  --padding: var(--padding--sm);
  --background-hover: var(--marker-2);
  --color-hover: var(--on-marker);

  z-index: inherit;
}

/* ---------- Smaller screens ---------- */
@media (max-width: 800px) {
  .lesson-intro {
    padding-top: 92px;
  }

  .worksheet-button {
    position: relative;
    margin: 0;
    padding: var(--padding--sm) var(--padding--md);
    font-size: var(--font-size--xs);
    white-space: nowrap;
  }
}
</style>
