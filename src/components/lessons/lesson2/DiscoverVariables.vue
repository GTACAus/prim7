<script setup>
/*
  Lesson 2 "discover possible variables": type the variables you can spot on a
  mind-map image (a box laid over each spot), then list them again in a grid.

    <DiscoverVariables :image="l2StwImg" image-alt="...">
      <template #intro> instructions above the image </template>
      <template #between> instructions between the image and the grid </template>
    </DiscoverVariables>

  Every box is a <StudentEntry> that takes one answer. Nothing has to be
  filled in, so the activity is always complete. The answers are saved
  through <Activity :state>.
*/
import { ref } from "vue";
import Activity from "@/components/activities/Activity.vue";
import StudentEntry from "@/components/ui/StudentEntry.vue";
import Card from "@/components/ui/Card.vue";

const props = defineProps({
  image: { type: String, required: true },
  imageAlt: { type: String, default: "" },
  overlays: { type: Number, default: 9 },
  cards: { type: Number, default: 9 },
});

const emptyLists = (n) => Array.from({ length: n }, () => []);

// Saved progress: one answer list per box
const overlayAnswers = ref(emptyLists(props.overlays));
const cardAnswers = ref(emptyLists(props.cards));
const state = { overlayAnswers, cardAnswers }; // the refs themselves, so <Activity> can restore them

function reset() {
  overlayAnswers.value = emptyLists(props.overlays);
  cardAnswers.value = emptyLists(props.cards);
}

defineExpose({ reset });
</script>

<template>
  <Activity :complete="true" :state="state" @reset="reset">
    <slot name="intro" />

    <div class="hook-image-box variable-image-box">
      <div class="variable-image-stage">
        <img
          :src="image"
          :alt="imageAlt"
          class="hook-image variable-background-image"
        />

        <div
          v-for="(answers, i) in overlayAnswers"
          :key="i"
          class="variable-overlay-entry"
          :class="'variable-overlay-' + (i + 1)"
        >
          <StudentEntry
            v-model:answers="overlayAnswers[i]"
            :multiple-inputs="false"
            :max="1"
            :maxlength="24"
            :input-id="'imageVariable' + (i + 1)"
            placeholder="Type here"
            :aria-label="'Add image variable ' + (i + 1)"
            row-class="variable-entry-input-row"
            list-class="variable-entry-answer"
            :list-id="'imageVariable' + (i + 1) + 'Answer'"
          />
        </div>
      </div>
    </div>

    <slot name="between" />

    <div class="variable-grid">
      <Card
        v-for="(answers, i) in cardAnswers"
        :key="i"
        class="variable-entry-card"
        :background="{ color: 'bg--success' }"
        :border="{ radius: 'md' }"
        :shadow="{ size: 'soft', color: 'line--soft' }"
        padding="lg"
        margin="0"
      >
        <label :for="'variable' + (i + 1)">Variable {{ i + 1 }}</label>
        <StudentEntry
          v-model:answers="cardAnswers[i]"
          :multiple-inputs="false"
          :max="1"
          :input-id="'variable' + (i + 1)"
          placeholder="Type here"
          row-class="variable-entry-input-row"
          list-class="variable-entry-answer"
          :list-id="'variable' + (i + 1) + 'Answer'"
        />
      </Card>
    </div>
  </Activity>
</template>

<style scoped>
/* The :deep() rules also style the inputs and answers that <StudentEntry>
   renders inside each box. */
.hook-image-box {
  min-height: 500px;
  padding: var(--padding--lg);
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg--info);
  border: var(--border-width--md) dashed var(--line);
  border-radius: var(--radius--md);
  color: var(--text--muted);
  text-align: center;
}

.variable-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space--lg);
  margin-top: var(--margin--lg);
}

.variable-entry-card {
  min-height: 120px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: var(--space--md);
}

.variable-entry-card :deep(label) {
  font-weight: var(--font-weight--bold);
  color: var(--text);
}

/* ==================================================
   ENTRIES (box and saved answer)
   No look of their own here: they just fill their spot, and a saved
   answer puts its × on the right.
      ================================================== */

/* the answer can sit in the list (cards) or in place of the box (image) */
:deep(.variable-entry-input-row),
:deep(.variable-entry-input-row input),
:deep(.variable-entry-answer),
:is(.variable-overlay-entry, .variable-entry-card) :deep(.ir-answer) {
  box-sizing: border-box;
  width: 100%;
  max-width: none;
}

:is(.variable-overlay-entry, .variable-entry-card) :deep(.ir-answer) {
  display: flex;
  align-items: center;
  gap: var(--space--sm);
}

:is(.variable-overlay-entry, .variable-entry-card) :deep(.ir-answer>span) {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.variable-entry-card :deep(.ir-answer) {
  --background: var(--bg--surface);
}
/* ==================================================
   DISCOVER VARIABLES — IMAGE OVERLAY INPUTS
   ================================================== */

.variable-image-box {
  padding: var(--space--xs);
  margin-bottom: var(--margin--xl);
}

.variable-image-stage {
  position: relative;

  width: min(100%, 1450px);
  aspect-ratio: 1648 / 928;

  margin: 0 auto;
}

.variable-background-image {
  display: block;

  width: 100%;
  height: 100%;
  max-height: none;

  object-fit: contain;
}

.variable-overlay-entry {
  position: absolute;
  z-index: 2;

  width: 18.6%;
  height: 6.8%;
}

.variable-overlay-entry > :deep(*) {
  position: absolute;
}

/* on the image, the box and the answer fill the whole overlay spot */
.variable-overlay-entry :deep(.variable-entry-input-row),
.variable-overlay-entry :deep(input),
.variable-overlay-entry :deep(.variable-entry-answer),
.variable-overlay-entry :deep(.ir-answer) {
  height: 100%;
}

.variable-overlay-1 {
  top: 9.9%;
  left: 77.8%;
}

.variable-overlay-2 {
  top: 17.8%;
  left: 77.8%;
}

.variable-overlay-3 {
  top: 25.6%;
  left: 78%;
}

.variable-overlay-4 {
  top: 33.5%;
  left: 77.8%;
}

.variable-overlay-5 {
  top: 41.1%;
  left: 77.8%;
}

.variable-overlay-6 {
  top: 48.8%;
  left: 77.8%;
}

.variable-overlay-7 {
  top: 56.5%;
  left: 77.8%;
}

/*
  Skip the two Drop Height boxes.
  They already contain 1.5m and 1.0m.
*/

.variable-overlay-8 {
  top: 80.4%;
  left: 77.8%;
}

.variable-overlay-9 {
  top: 88.3%;
  left: 77.8%;
}

.hook-image {
  display: block;
  width: 100%;
  max-width: 100%;
  height: auto;
  max-height: 650px;
  object-fit: contain;
}

@media (max-width: 900px) {
  .variable-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 650px) {
  .variable-grid {
    grid-template-columns: 1fr;
  }
}
</style>
