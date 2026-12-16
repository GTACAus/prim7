<script setup>
import Button from "@/components/ui/Button.vue";
import LessonCard from "./LessonCard.vue";
import Grid from "@/components/layout/Grid.vue";
import Pill from "../ui/Pill.vue";
import NumberBadge from "@/components/ui/NumberBadge.vue";
import Card from "@/components/ui/Card.vue";
import Callout from "@/components/ui/Callout.vue";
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
      <Pill margin="md">
        {{ label }}
      </Pill>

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
      <LessonCard v-if="objective" :accent="{ color: 'line--accent--alt--2' }">
        <template #eyebrow>
          <p>Learning objective</p>
        </template>
        <template #content>
          <Callout
            tag="p"
            class="learning-objective-text"
            :shadow="{ size: 'sm' }"
            margin="md 0 lg"
          >
            <span v-html="objective"></span>
          </Callout>

          <p class="success-heading">Success criteria</p>
          <ol class="objective-list">
            <Card
              v-for="(item, i) in criteria"
              :key="i"
              tag="li"
              class="objective-item"
              :border="{ radius: 'sm' }"
              :shadow="{ size: 'soft', color: 'line--soft' }"
              margin="0 0 md"
            >
              <NumberBadge size="sm" class="objective-number">
                {{ i + 1 }}
              </NumberBadge>
              <div v-html="item"></div>
            </Card>
          </ol>
        </template>
      </LessonCard>

      <LessonCard v-if="$slots.observation" :accent="{ color: 'line--accent' }">
        <template #eyebrow>
          <p>Think like a scientist</p>
        </template>
        <template #content>
          <slot name="observation" />
          <!-- See / Think / Wonder steps: styled by .stw-explanation below -->
          <div v-if="$slots.stw" class="stw-explanation">
            <slot name="stw" />
          </div>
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

  padding-top: var(--padding--xl);
}

.lesson-summary {
  max-width: 700px;
  margin: 0 auto;
  margin-bottom: var(--margin--md);

  color: var(--text--muted);

  font-size: var(--font-size--base);
  line-height: 1.7;
}

:deep(.objective-list) {
  margin: var(--margin--lg) 0 0;
  padding: 0;

  list-style: none;
}

:deep(.objective-list > li) {
  position: relative;
  display: block;
  min-height: 42px;
  /* the left padding leaves room for the NumberBadge */
  padding: var(--padding--xl) var(--padding--md) var(--padding--xl) 50px;

  line-height: 1.45;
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
  background: var(--bg--highlight--strong);
}

:deep(.objective-list > li li:nth-child(2n)::before) {
  background: var(--bg--accent);
}

:deep(.objective-list > li li:nth-child(3n)::before) {
  background: var(--bg--highlight--alt);
}

:deep(.objective-list > li:last-child) {
  margin-bottom: 0;
}

/* The NumberBadge at the start of each criterion (also used by Lesson 4's own
   list in the #mission slot). */
:deep(.objective-list .objective-number) {
  position: absolute;
  top: var(--padding--xl);
  left: var(--space--md);
}

:deep(.learning-objective-text) {
  --ui-bg: var(--bg--soft, var(--bg--highlight));
  font-weight: var(--font-weight--semibold);
  line-height: 1.55;
}

:deep(.success-heading) {
  margin: 0 0 var(--margin--md);

  color: var(--text);

  font-size: var(--font-size--base);
  font-weight: var(--font-weight--bold);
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

  background: var(--bg--highlight);
  border: var(--border--md);
  border-radius: var(--radius--md);
}

:deep(.stw-explanation strong) {
  color: var(--text);
}

:deep(.stw-explanation span) {
  color: var(--text--muted);
}

:deep(.stw-explanation div:nth-child(2)) {
  background: var(--bg--success);
}

:deep(.stw-explanation div:nth-child(3)) {
  background: var(--bg--accent);
}

.worksheet-button {
  display: inline-block;
  --ui-bg: var(--bg--highlight--strong);
  --ui-color: var(--text--on-highlight);
  --ui-padding: var(--padding--sm);
  --button-bg-hover: var(--bg--bright, var(--bg--highlight--alt));
  --button-color-hover: var(--text--on-bright, var(--text--on-highlight));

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
