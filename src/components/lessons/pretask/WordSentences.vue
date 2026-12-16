<script setup>
// "Plant Science" fill-in-the-blank sentences with a shared word bank (pre-task, diagram section).
import DragDrop from "@/components/activities/DragDrop.vue";
import DropSlot from "@/components/activities/DropSlot.vue";
import DragItem from "@/components/activities/DragItem.vue";
import Button from "@/components/ui/Button.vue";
</script>

<template>
  <DragDrop
    id="wordSentencesActivity"
    class="word-sentences-activity dd-activity"
    strict
    v-slot="{ done, reset }"
  >
    <header class="wd-header">
      <h3 class="wd-title">Plant Science</h3>
      <p class="wd-subtitle">
        Drag the correct words into the blanks to complete each
        sentence.
      </p>
    </header>

    <div class="">
      <div class="sentence-card">
        Plants make sugar to get energy to grow. This occurs in the
        leaves using
        <DropSlot
          tag="span"
          class="drop-zone"
          name="s0-a"
          answer="sunlight carbon-dioxide water"
        />,
        <DropSlot
          tag="span"
          class="drop-zone"
          name="s0-b"
          answer="sunlight carbon-dioxide water"
        />, and
        <DropSlot
          tag="span"
          class="drop-zone"
          name="s0-c"
          answer="sunlight carbon-dioxide water"
        />.
      </div>
      <div class="sentence-card">
        Roots grow through
        <DropSlot
          tag="span"
          class="drop-zone"
          name="s1-a"
          answer="soil"
        />
        and this helps to keep the plant anchored.
      </div>
      <div class="sentence-card">
        <DropSlot
          tag="span"
          class="drop-zone"
          name="s2-a"
          answer="water"
        />
        moves from soil to roots, travels up the stem, and evaporates
        from the leaves. This helps the plant stay upright.
      </div>
      <div class="sentence-card">
        <DropSlot
          tag="span"
          class="drop-zone"
          name="s3-a"
          answer="nutrients"
        />
        in the soil are dissolved in water and enter the roots to
        travel around the plant.
      </div>
      <div class="sentence-card">
        <DropSlot
          tag="span"
          class="drop-zone"
          name="s4-a"
          answer="oxygen"
        />
        is found in pores in the soil and is needed to keep roots
        healthy. If plants are over-watered, they don't get enough
        oxygen.
      </div>
    </div>

    <div class="wd-word-bank">
      <p class="wd-word-bank-label">Word Bank</p>
      <div data-dd-tray class="word-tray">
        <DragItem
          tag="span"
          class="word-chip"
          name="sunlight"
          reusable
          >sunlight</DragItem
        >
        <DragItem
          tag="span"
          class="word-chip"
          name="carbon-dioxide"
          reusable
          >carbon dioxide</DragItem
        >
        <DragItem tag="span" class="word-chip" name="water" reusable
          >water</DragItem
        >
        <DragItem tag="span" class="word-chip" name="soil" reusable
          >soil</DragItem
        >
        <DragItem
          tag="span"
          class="word-chip"
          name="nutrients"
          reusable
          >nutrients</DragItem
        >
        <DragItem tag="span" class="word-chip" name="oxygen" reusable
          >oxygen</DragItem
        >
      </div>
    </div>

    <div class="wd-actions">
      <Button :is-reset="true" @click="reset" />
    </div>

    <div id="wordSentencesCelebration" class="word-sentences-celebration" v-if="done">Well done!</div>
  </DragDrop>
</template>

<style scoped>

.word-sentences-activity {
  --dd-accent: var(--line--success);
  --dd-slot-hover-bg: var(--bg--success);
  --dd-slot-hover-scale: 1.05;
  --dd-reject: var(--line--danger);
}

.word-sentences-activity .wd-header {
  margin-bottom: var(--margin--lg);
  text-align: center;
}

.word-sentences-activity .wd-word-bank {
  margin-bottom: var(--margin--xl);
}

.word-sentences-activity .wd-actions {
  display: flex;
  justify-content: center;
  gap: var(--space--md);
}

.word-sentences-activity .wd-title {
  margin-bottom: var(--margin--sm);
  line-height: 2.25rem;
  color: var(--text);
  font-size: var(--font-size--xl);
  font-weight: var(--font-weight--bold);
  font-style: normal;
}

.word-sentences-activity .wd-subtitle {
  color: var(--text);
  font-size: var(--font-size--base);
  font-weight: var(--font-weight--regular);
  font-style: normal;
}

.word-sentences-activity .wd-word-bank-label {
  margin-bottom: var(--margin--md);
  color: var(--text);
  font-size: var(--font-size--lg);
  font-weight: var(--font-weight--bold);
  font-style: normal;
}

.word-sentences-activity .sentence-card {
  line-height: 2.2;
  width: 100%;
  max-width: 800px;
  box-sizing: border-box;
  margin: 0 auto;
  text-align: left;
}

/* ---------- blanks (data-dd-slot) ---------- */

.word-sentences-activity :deep([data-dd-slot]) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 120px;
  height: 36px;
  border: var(--border-width--md) dashed var(--line--success);
  border-radius: var(--radius--sm);
  margin: 0 var(--space--xs);
  vertical-align: middle;
  background: rgba(255, 255, 255, 0.6);
}

.word-sentences-activity :deep([data-dd-slot].dd-filled) {
  border: var(--border-width--md) solid var(--line--success);
  background: transparent;
}

/* The blank rule above outranks the base hover state, so restate it here
   to let --dd-accent and --dd-slot-hover-bg apply. */
.word-sentences-activity :deep([data-dd-slot].dd-hover),
.word-sentences-activity.dd-has-selection :deep([data-dd-slot]:not(.dd-filled):hover) {
  border-color: var(--dd-accent);
  background: var(--dd-slot-hover-bg);
}

/* strictSlots: brief red flash when a dropped word doesn't belong here. */
.word-sentences-activity :deep([data-dd-slot].dd-rejected) {
  border-color: var(--dd-reject);
  background: var(--bg--danger);
}

/* ---------- word bank (data-dd-tray / data-dd-item) ---------- */

.word-sentences-activity :deep([data-dd-tray]) {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space--xs);
  width: 100%;
  max-width: 800px;
  box-sizing: border-box;
  margin: 0 auto;
  justify-content: center;
}

.word-sentences-activity :deep([data-dd-item]),



:global([data-page="pretask"] .word-chip.dd-ghost),



:global([data-page="pretask"] [data-dd-item].dd-ghost) {
  --background: var(--bg--surface);
  --border: var(--border--md);
  --border-radius: var(--radius--sm);
  --padding: var(--padding--sm) var(--padding--lg);
  display: inline-block;
  width: auto;
  height: auto;
  padding: var(--padding);
  background: var(--background);
  border: var(--border);
  color: var(--text);
  border-radius: var(--border-radius);
  font-weight: var(--font-weight--medium);
  transition: transform 0.15s, opacity 0.15s, background 0.15s;
}

.word-sentences-activity :deep([data-dd-item]:not(.dd-placed):active) {
  transform: scale(0.95);
}

.word-sentences-activity :deep([data-dd-item]:not(.dd-placed):hover) {
  background: var(--bg--success);
  transform: scale(1.05);
}

/* A word sitting in a blank reads like filled-in text, not a loose chip. */
.word-sentences-activity :deep([data-dd-item].dd-placed) {
  background: transparent;
  color: var(--text);
  border: none;
  font-size: var(--font-size--sm);
  box-shadow: none;
}

/* The drag ghost is a copy of the item on <body>, outside this component, so
   it can't be scoped to it: it is matched on the pre-task page instead. */
:global([data-page="pretask"] .word-chip.dd-ghost) {
  background: var(--bg--success);
}

@keyframes bounce-once {
  0% { transform: translateY(0); }
  50% { transform: translateY(-20px); }
  100% { transform: translateY(0); }
}

.word-sentences-celebration {
  margin-top: var(--margin--xl);
  text-align: center;
  font-size: var(--font-size--2xl);
  line-height: 1.1;
}

.word-sentences-celebration:not([hidden]) {
  animation: bounce-once 0.6s ease-in-out;
}

/* From the old pretask.css, which loaded after the rules above. */
.drop-zone {
  transition:
    transform 0.2s,
    opacity 0.2s;
}
</style>
