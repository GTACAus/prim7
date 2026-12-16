<script setup>
import Card from "@/components/ui/Card.vue";
/*
  Mission 2: match each highlighted part of the rust experiment to its
  scientific symbol. Each round has its own options; the right one flashes
  green, adds its piece to the diagram and moves on to the next round. A
  wrong one shakes and emits "incorrect".

    <RustSymbolMatch v-model:index="state.selections.rustSymbolMatchTest.index"
                     @incorrect="..." />

  index = how many rounds have been matched (saved by the page).
*/
import { computed, onBeforeUnmount, ref } from "vue";
import { RUST_SYMBOL_ROUNDS } from "./draftExpedition.js";
import RustDiagram from "./DraftRustDiagram.vue";
import WindowHeader from "./DraftWindowHeader.vue";

const ADVANCE_DELAY = 450; // ms the correct flash shows before the next round
const INCORRECT_FLASH = 600;

const props = defineProps({
  index: { type: Number, default: 0 },
});
const emit = defineEmits(["update:index", "incorrect"]);

const rounds = RUST_SYMBOL_ROUNDS;
const complete = computed(() => props.index >= rounds.length);
const round = computed(() => rounds[props.index]);

const correctId = ref(null);
const wrongId = ref(null);
let timer = null;

function choose(option) {
  if (complete.value || correctId.value) return;
  if (option.correct) {
    correctId.value = option.id;
    timer = setTimeout(() => {
      correctId.value = null;
      emit("update:index", props.index + 1);
    }, ADVANCE_DELAY);
    return;
  }
  wrongId.value = null;
  requestAnimationFrame(() => (wrongId.value = option.id)); // restart the shake
  clearTimeout(timer);
  timer = setTimeout(() => (wrongId.value = null), INCORRECT_FLASH);
  emit("incorrect", option.id);
}

onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <div class="item-match-activity">
    <div class="item-match-row">
      <!-- the part of the experiment to match -->
      <section class="im-window im-photo-window" aria-live="polite">
        <WindowHeader light center>
          {{
            complete
              ? "All parts matched"
              : `${index + 1} of ${rounds.length} - ${round.label}`
          }}
        </WindowHeader>
        <div class="im-window-body im-photo">
          <div
            v-if="!complete"
            class="im-photo-art"
            v-html="round.promptHtml"
          ></div>
          <p v-else class="im-done">Diagram complete!</p>
        </div>
      </section>

      <!-- this round's symbol choices -->
      <section class="im-window">
        <WindowHeader light center>Symbols</WindowHeader>
        <div
          class="im-window-body im-options"
          role="group"
          aria-label="Scientific symbol choices"
        >
          <template v-if="!complete">
            <button
              v-for="(option, i) in round.options"
              :key="round.id + option.id"
              type="button"
              class="im-option"
              :class="{
                correct: correctId === option.id,
                incorrect: wrongId === option.id,
              }"
              :disabled="Boolean(correctId)"
              :aria-label="'Choice ' + (i + 1) + ': ' + option.label"
              @click="choose(option)"
              v-html="option.html"
            ></button>
          </template>
          <p v-else class="im-done">✓</p>
        </div>
      </section>
    </div>

    <!-- the notebook page: the diagram fills in with each matched symbol -->
    <Card class="im-notebook">
      <div class="im-rings" aria-hidden="true">
        <span v-for="n in 28" :key="n"></span>
      </div>
      <p class="im-notebook-title">
        <u>Title</u>: How different liquids affect rusting
      </p>
      <RustDiagram
        class="im-diagram"
        view-box="0 0 240 220"
        :pieces="index"
        aria-label="Rust experiment diagram, built up as parts are matched"
      />
      <p v-if="index === 0" class="im-placeholder">
        Pick a symbol to start your diagram.
      </p>
    </Card>
  </div>
</template>

<style scoped>
.item-match-activity {
  --im-ink: var(--charcoal, #30332f);
  margin-top: var(--margin--lg);
}

.item-match-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--space--lg);
}

/* ---------- the two little windows ---------- */

.im-window {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: var(--border-width--lg) solid var(--im-ink);
  border-radius: var(--radius--sm);
  background: white;
  box-shadow: 0 var(--shadow--size--sm) 0 rgba(0, 0, 0, 0.35);
}

/* the photo window is outlined in purple, like the mock-up */
.im-photo-window {
  border-color: var(--line--accent);
  box-shadow:
    0 0 0 2px var(--im-ink),
    0 var(--shadow--size--sm) 0 rgba(0, 0, 0, 0.35);
}

.im-window-body {
  flex: 1 1 auto;
  min-height: 190px;
  padding: var(--padding--lg);
}

.im-photo {
  display: grid;
  place-items: center;
}

.im-photo-art {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
}

.im-photo-art :deep(img) {
  display: block;
  max-width: 100%;
  max-height: 200px;
  object-fit: contain;
}

/* ---------- round symbol buttons ---------- */

.im-options {
  display: flex;
  flex-wrap: wrap;
  align-content: center;
  justify-content: center;
  gap: var(--space--lg);
}

.im-option {
  display: grid;
  place-items: center;
  width: clamp(96px, 7vw, 140px);
  height: clamp(96px, 7vw, 140px);
  padding: var(--padding--lg);
  overflow: hidden;
  border: var(--border-width--lg) solid transparent;
  border-radius: var(--radius--round);
  background: #d8eefc;
  color: var(--im-ink);
  font: inherit;
  font-size: var(--font-size--base);
  font-weight: var(--font-weight--extrabold);
  cursor: pointer;
  transition:
    transform 0.12s ease,
    background 0.15s ease,
    border-color 0.15s ease;
}

.im-option :deep(svg),
.im-option :deep(img) {
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
  object-fit: contain;
}

.im-option :deep(img) {
  border-radius: var(--radius--sm);
  mix-blend-mode: multiply; /* white photo backgrounds sit on the blue */
}

.im-option:hover:not(:disabled) {
  transform: scale(1.08);
  border-color: var(--line--accent);
  background: #c3e4fb;
}

.im-option:focus-visible {
  outline: 3px solid var(--line--accent);
  outline-offset: 3px;
}

/* the picked symbol changes colour: green if right, red if not */
.im-option.correct {
  border-color: #2fae66;
  background: #c9f2d9;
  color: #1d7a45;
}

.im-option.incorrect {
  border-color: #d64545;
  background: #ffd9d3;
  color: #b23232;
  animation: im-wobble 0.4s ease;
}

.im-option:disabled:not(.correct) {
  cursor: default;
  opacity: 0.5;
}

.im-done {
  margin: 0;
  color: var(--im-ink);
  font-size: var(--font-size--lg);
  font-weight: var(--font-weight--extrabold);
}

/* ---------- spiral notebook ---------- */

.im-notebook {
  --ui-bg: white;
  --ui-border-color: var(--im-ink);
  --ui-border-width: var(--border-width--lg);
  --ui-radius: var(--radius--md);
  --ui-shadow: 0 var(--shadow--size--sm) 0 rgba(0, 0, 0, 0.35);
  --ui-padding: var(--padding--xl) var(--padding--xl) var(--padding--lg);
  --ui-margin: var(--margin--xl) 0 0;
  position: relative;
}

/* the wire rings hang over the top edge, each through a punched hole */
.im-rings {
  position: absolute;
  top: -16px;
  left: 14px;
  right: 14px;
  display: flex;
  justify-content: space-between;
  overflow: hidden;
  height: 34px;
  pointer-events: none;
}

.im-rings span {
  position: relative;
  flex: 0 0 auto;
  width: 10px;
  height: 24px;
  border: var(--border-width--lg) solid var(--im-ink);
  border-bottom: 0;
  border-radius: 6px 6px 0 0;
}

.im-rings span::after {
  content: "";
  position: absolute;
  left: 50%;
  bottom: -9px;
  width: 11px;
  height: 11px;
  translate: -50% 0;
  border-radius: var(--radius--round);
  background: var(--im-ink);
}

.im-notebook-title {
  margin: 0 0 var(--margin--sm);
  color: var(--im-ink);
  font-family: "Share Tech Mono", "Courier New", monospace;
  font-size: var(--font-size--sm);
}

.im-diagram {
  display: block;
  width: 100%;
  height: 240px;
  color: var(--im-ink); /* the pieces draw in currentColor */
}

.im-placeholder {
  position: absolute;
  inset: 60px 20px 20px;
  display: grid;
  place-items: center;
  margin: 0;
  color: var(--im-ink);
  font-weight: var(--font-weight--semibold);
  opacity: 0.55;
  text-align: center;
  pointer-events: none;
}

@media (max-width: 640px) {
  .item-match-row {
    grid-template-columns: 1fr;
  }
  .im-option {
    width: 78px;
    height: 78px;
  }
}

@keyframes im-wobble {
  0%,
  100% {
    rotate: 0deg;
  }
  25% {
    rotate: -6deg;
  }
  75% {
    rotate: 6deg;
  }
}
</style>
