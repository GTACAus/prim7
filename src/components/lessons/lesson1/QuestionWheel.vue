<script setup>
/*
  Lesson 1 question wheel: spin for a question starter (What / How / Does / If),
  fill in the two blanks (what is changed, what is measured), tick the
  testable-question checklist and save the question.

    <QuestionWheel />

  Completion is reactive once two different starters have been saved.
*/

import { computed, nextTick, onBeforeUnmount, reactive, ref } from "vue";
import Activity from "@/components/activities/Activity.vue";
import Button from "@/components/ui/Button.vue";
import Card from "@/components/ui/Card.vue";
import StudentEntry from "@/components/ui/StudentEntry.vue";

/* One entry per segment of the wheel. destination = the wheel angle (deg) that
   brings that segment under the pointer. */
const structures = [
  {
    word: "What",
    cls: "what",
    before: "will changing",
    between: "do to",
    destination: 0,
  },
  {
    word: "How",
    cls: "how",
    before: "does changing",
    between: "affect",
    destination: 90,
  },
  {
    word: "Does",
    cls: "does",
    before: "changing",
    between: "affect",
    destination: 270,
  },
  {
    word: "If",
    cls: "if",
    before: "we change",
    between: ", how does it affect",
    destination: 180,
  },
];

const SPIN_MS = 3250;
const START_TEXT = "Your question structures will appear here.";
const RESET_TEXT = "Spin the wheel to generate a question starter.";
const WHEEL_IS_SPINNING_TEXT = "The wheel is spinning...";
const WHEEL_START_TEXT =
  "Spin the wheel to receive a <strong>question</strong> structure.";

const rotation = ref(0);
const spinning = ref(false);
const instant = ref(false); // switch the wheel's transition off while it jumps back to 0
const result = ref(WHEEL_START_TEXT);
const resultColor = ref("");
const placeholder = ref(START_TEXT);
const cards = ref([]);
const usedWords = ref([]);
let spinTimer = null;
let nextCardId = 1;

const isComplete = computed(() => usedWords.value.length >= 2);
const cardInputs = new Map();
function setCardInput(id, part, el) {
  const key = `${id}:${part}`;
  if (el) cardInputs.set(key, el);
  else cardInputs.delete(key);
}

const allUsed = computed(() => usedWords.value.length === structures.length);
const spinDisabled = computed(() => spinning.value || allUsed.value);

// Saved by <Activity> and restored when the page loads.
const state = { result, resultColor, placeholder, cards, usedWords };

const wheelStyle = computed(() => ({
  transform: `rotate(${rotation.value}deg)`,
  transition: instant.value ? "none" : undefined,
}));
const labelStyle = computed(() => ({
  transform: `translate(-50%, -50%) rotate(${-rotation.value}deg)`,
  transition: instant.value ? "none" : undefined,
}));

// Saved refs are already restored
function onRestore() {
  if (result.value === WHEEL_IS_SPINNING_TEXT) {
    result.value = WHEEL_START_TEXT;
    resultColor.value = "";
  }
  spinning.value = false;
  rotation.value = 0;
}
/* ---------- cards ---------- */

/* Each blank is a single-answer <StudentEntry>; answers[0] is the saved text. */
function newPart() {
  return { answers: [] };
}

function partText(part) {
  return part.answers[0] ?? "";
}

function hasContent(card) {
  return Object.values(card.parts).some((part) => part.answers.length > 0);
}

function clearMessage(card) {
  card.message.visible = false;
  card.message.success = false;
  card.message.text = "";
}

function addCard(structure) {
  const card = reactive({
    id: nextCardId++,
    number: cards.value.length + 1,
    structure,
    parts: { changed: newPart(), measured: newPart() },
    checks: { changed: false, measured: false },
    message: { text: "", visible: false, success: false },
    saved: false,
  });
  cards.value.push(card);

  nextTick(() => {
    cardInputs.get(`${card.id}:changed`)?.focus();
  });
}

function canSave(card) {
  return Object.values(card.parts).every((part) => part.answers.length > 0);
}

function showMessage(card, text) {
  card.message.success = false;
  card.message.text = text;
  card.message.visible = true;
}

function saveCard(card) {
  if (!canSave(card)) {
    showMessage(card, "Press Enter after completing both sentence blanks.");
    return;
  }

  if (!card.checks.changed || !card.checks.measured) {
    showMessage(card, "Check both boxes before saving your question.");
    return;
  }

  card.saved = true;
  card.message.text = "Question saved.";
  card.message.success = true;
  card.message.visible = true;

  if (!usedWords.value.includes(card.structure.word))
    usedWords.value.push(card.structure.word);

  if (allUsed.value) result.value = "You have used all four question starters!";
}

/* ---------- wheel ---------- */

function spin() {
  resultColor.value = "var(--bg--accent)";
  if (spinning.value) return;

  spinning.value = true;
  result.value = WHEEL_IS_SPINNING_TEXT;

  const chosen = structures[Math.floor(Math.random() * structures.length)];

  const position = ((rotation.value % 360) + 360) % 360;
  const toDestination = (chosen.destination - position + 360) % 360;
  rotation.value += 5 * 360 + toDestination;

  spinTimer = window.setTimeout(() => finishSpin(chosen), SPIN_MS);
}

function finishSpin(chosen) {
  spinTimer = null;
  const unsaved = cards.value.filter((card) => !card.saved);

  const alreadySaved = usedWords.value.includes(chosen.word);
  const alreadyBeingWritten = unsaved.some(
    (card) => card.structure.word === chosen.word && hasContent(card),
  );

  if (alreadySaved || alreadyBeingWritten) {
    result.value = `<strong>${chosen.word}</strong> has already been used.<br>Spin again to choose a different question starter.`;
    resultColor.value = "var(--bg--danger--strong)";
    spinning.value = false;
    return;
  }

  result.value = `You landed on <strong>${chosen.word}</strong>.`;

  // a different starter: drop the earlier question the student never started
  cards.value = cards.value.filter((card) => card.saved || hasContent(card));

  addCard(chosen);
  spinning.value = false;
}

function reset() {
  window.clearTimeout(spinTimer);
  spinTimer = null;
  spinning.value = false;
  usedWords.value = [];
  cards.value = [];

  // jump back to 0 without spinning backwards
  instant.value = true;
  rotation.value = 0;
  nextTick(() => {
    requestAnimationFrame(() => {
      instant.value = false;
    });
  });

  placeholder.value = RESET_TEXT;
  result.value = "Spin the wheel to receive a question structure.";
  resultColor.value = "";
}

onBeforeUnmount(() => window.clearTimeout(spinTimer));

defineExpose({ reset });
</script>

<template>
  <Card
    class="testable-question-card"
    :background="{ color: 'bg--highlight' }"
    :border="{ radius: 'md' }"
    :eyebrow="{ content: 'Your turn', size: 'xs' }"
  >
    <Activity
      class="testable-question-activity"
      :complete="isComplete"
      :state="state"
      @restore="onRestore"
      @reset="reset"
    >
      <div class="activity-heading">
        <h3>
          Create two or more testable questions for the cars rolling down ramps
          experiment
        </h3>
        <p class="pdf-exclude">Spin the wheel to start the question.</p>
      </div>

      <div class="question-wheel-layout">
        <!-- Wheel side -->
        <Card
          class="wheel-panel pdf-exclude"
          :background="{ color: 'bg--card' }"
          :border="{ radius: 'md' }"
          :shadow="{ size: 'sm' }"
          margin="0"
        >
          <div class="question-wheel-wrapper">
            <div
              class="question-wheel"
              aria-label="Question starter wheel"
              :style="wheelStyle"
            >
              <span
                v-for="structure in structures"
                :key="structure.word"
                class="wheel-label"
                :class="'wheel-label-' + structure.cls"
                :style="labelStyle"
                >{{ structure.word }}</span
              >
            </div>
            <div class="wheel-pointer" aria-hidden="true"></div>
          </div>

          <Button
            class="spin-wheel-button"
            :disabled="spinDisabled"
            @click="spin"
          >
            Spin the wheel
          </Button>

          <p
            class="wheel-result"
            aria-live="polite"
            :style="{ backgroundColor: resultColor }"
            v-html="result"
          ></p>
        </Card>

        <!-- Question-writing side -->
        <Card
          class="question-builder-panel"
          :background="{ color: 'bg--card' }"
          :border="{ radius: 'md' }"
          :shadow="{ size: 'sm' }"
          margin="0"
        >
          <Card
            class="selected-question-template"
            :background="{ color: 'bg--success' }"
            :border="{ color: 'line--success', style: 'dashed', radius: 'md' }"
            :shadow="{ size: 'none' }"
            padding="lg"
            margin="0"
            aria-live="polite"
          >
            <p v-if="!cards.length" class="template-placeholder">
              {{ placeholder }}
            </p>

            <Card
              v-for="card in cards"
              :key="card.id"
              class="wheel-question-card"
              :class="{ saved: card.saved }"
              :background="{ color: 'bg--card' }"
              :border="{ radius: 'md' }"
              :shadow="{ size: 'soft', color: 'line--soft' }"
              padding="lg"
              margin="0"
            >
              <div class="wheel-question-card-header">
                <span class="wheel-question-number"
                  >Question {{ card.number }}</span
                >
              </div>

              <!-- saved: the finished sentence -->
              <div v-if="card.saved" class="question-template-sentence">
                <span
                  class="sentence-starter"
                  :class="'starter-' + card.structure.cls"
                  >{{ card.structure.word }}</span
                >
                <span>
                  {{ card.structure.before }}
                  <span class="submitted-variable">{{
                    partText(card.parts.changed)
                  }}</span
                  >{{ card.structure.between.startsWith(",") ? "" : " "
                  }}{{ card.structure.between }}
                  <span class="submitted-variable">{{
                    partText(card.parts.measured)
                  }}</span
                  >?
                </span>
              </div>

              <!-- editing: the sentence with its two blanks -->
              <div v-else class="question-template-sentence">
                <span
                  class="sentence-starter"
                  :class="'starter-' + card.structure.cls"
                  >{{ card.structure.word }}</span
                >
                <span>{{ card.structure.before }}</span>

                <StudentEntry
                  :ref="(el) => setCardInput(card.id, 'changed', el)"
                  v-model:answers="card.parts.changed.answers"
                  :multiple-inputs="false"
                  input-class="question-template-input"
                  placeholder="what you will change"
                  @update:answers="clearMessage(card)"
                />

                <span>{{ card.structure.between }}</span>

                <StudentEntry
                  :ref="(el) => setCardInput(card.id, 'measured', el)"
                  v-model:answers="card.parts.measured.answers"
                  :multiple-inputs="false"
                  input-class="question-template-input"
                  placeholder="what you will measure"
                  @update:answers="clearMessage(card)"
                />

                <span>?</span>
              </div>

              <div v-if="!card.saved" class="wheel-question-checklist">
                <h5>Check whether your question is testable</h5>

                <label class="check-item">
                  <input v-model="card.checks.changed" type="checkbox" />
                  <span>
                    <strong>Is something being changed?</strong>
                    <small>What are you changing?</small>
                  </span>
                </label>

                <label class="check-item">
                  <input v-model="card.checks.measured" type="checkbox" />
                  <span>
                    <strong>Can the effect be measured?</strong>
                    <small>What will you observe or measure?</small>
                  </span>
                </label>
              </div>

              <p
                class="wheel-question-message"
                :class="{
                  visible: card.message.visible,
                  success: card.message.success,
                  'pdf-exclude': card.saved,
                }"
                aria-live="polite"
              >
                {{ card.message.text }}
              </p>

              <Button
                v-if="!card.saved"
                class="wheel-save-button"
                :disabled="!canSave(card)"
                @click="saveCard(card)"
              >
                Save my question
              </Button>
            </Card>
          </Card>
        </Card>
      </div>

      <div class="reset-button-container">
        <Button :is-reset="true" @click="reset">Reset</Button>
      </div>
    </Activity>
  </Card>
</template>

<style scoped>
.activity-heading {
  margin-bottom: var(--margin--xl);
}

.activity-heading :deep(h3) {
  margin: 0 0 var(--margin--sm);

  color: var(--text);

  font-size: var(--font-size--xl);
}

.activity-heading :deep(p:last-child) {
  margin: 0;

  color: var(--text--muted);
  line-height: 1.6;
}

.question-wheel-layout {
  display: grid;
  grid-template-columns: minmax(280px, 0.8fr) minmax(320px, 1.2fr);
  align-items: start;
  gap: var(--space--xl);
}

.wheel-panel {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.question-builder-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space--xl);
}

.question-builder-panel :deep(h4) {
  margin: 0 0 var(--margin--lg);

  color: var(--text--accent);

  font-size: var(--font-size--base);
}

.question-wheel-wrapper {
  position: relative;

  width: min(280px, 78vw);
  aspect-ratio: 1;

  margin: var(--space--xs) auto var(--margin--xl);
}

.question-wheel {
  position: relative;

  width: 100%;
  height: 100%;

  overflow: hidden;

  background: conic-gradient(
    from -45deg,
    var(--bg--highlight--strong) 0deg 90deg,
    var(--bg--accent--alt) 90deg 180deg,
    var(--bg--danger--strong) 180deg 270deg,
    var(--bg--highlight--alt) 270deg 360deg
  );

  border: var(--border-width--lg--bold) solid var(--line);
  border-radius: var(--radius--round);

  transition: transform 3.2s cubic-bezier(0.15, 0.7, 0.1, 1);
}

.question-wheel-wrapper::after {
  content: "";

  position: absolute;
  top: 50%;
  left: 50%;
  z-index: 4;

  width: 44px;
  height: 44px;

  background: var(--bg--card);
  border: var(--border--xl);
  border-radius: var(--radius--round);

  transform: translate(-50%, -50%);

  box-shadow: var(--shadow--sm);
}

.wheel-pointer {
  position: absolute;
  top: -14px;
  left: 50%;
  z-index: 5;

  width: 0;
  height: 0;

  border-left: 17px solid transparent;
  border-right: 17px solid transparent;
  border-top: 32px solid var(--line--accent);

  transform: translateX(-50%);

  filter: drop-shadow(0 3px 0 var(--line));
}

.wheel-label {
  position: absolute;
  z-index: 3;

  padding: var(--space--xs) var(--padding--md);

  background: rgba(255, 253, 244, 0.88);
  color: var(--text);

  border: var(--border--md);
  border-radius: var(--radius--pill);

  box-shadow: var(--shadow--soft);

  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
  text-align: center;
  white-space: nowrap;

  transform: translate(-50%, -50%);

  transition: transform 3.2s cubic-bezier(0.15, 0.7, 0.1, 1);
}

.wheel-label-what {
  top: 22%;
  left: 50%;
}

.wheel-label-does {
  top: 50%;
  left: 78%;
}

.wheel-label-if {
  top: 78%;
  left: 50%;
}

.wheel-label-how {
  top: 50%;
  left: 22%;
}

.wheel-result {
  min-height: 48px;
  margin: var(--margin--lg) 0 0;
  padding: var(--padding--md);

  background: var(--bg--accent);
  border: var(--border--md);
  border-radius: var(--radius--sm);

  color: var(--text);

  text-align: center;
  font-weight: var(--font-weight--semibold);
}

.selected-question-template {
  display: grid;
  gap: var(--space--lg);

  min-height: 170px;
}

.template-placeholder {
  margin: 0;

  color: var(--text--muted);
  line-height: 1.5;
}

.wheel-question-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space--md);

  margin-bottom: var(--margin--lg);
}

.wheel-question-number {
  color: var(--text--accent);

  font-size: var(--font-size--xs);
  font-weight: var(--font-weight--bold);
  letter-spacing: var(--letter-spacing--sm);
  text-transform: uppercase;
}

.question-template-sentence {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space--sm);

  margin: 0;

  color: var(--text);

  font-size: var(--font-size--base);
  font-weight: var(--font-weight--semibold);
  line-height: 1.8;
}

:deep(.question-template-input) {
  margin: 0;
  --padding: var(--padding--sm) var(--padding--md);

  --border: var(--border--md);
  --border-radius: var(--radius--sm);

  --color: var(--text);

  --entry-font-size: var(--font-size--base);
}

:deep(.question-template-input:focus) {
  outline: 3px solid rgba(78, 50, 232, 0.18);
  border-color: var(--line--accent);
}

.sentence-starter {
  display: inline-flex;
  align-items: center;
  justify-content: center;

  padding: var(--padding--sm) var(--padding--md);

  border: var(--border--md);
  border-radius: var(--radius--sm);

  color: var(--text);
  font-weight: var(--font-weight--bold);

  box-shadow: var(--shadow--sm);
}

.starter-what {
  background: var(--bg--highlight--strong);
}

.starter-how {
  background: var(--bg--highlight--alt);
}

.starter-does {
  background: var(--bg--accent--alt);
}

.starter-if {
  background: var(--bg--danger);
}

.submitted-variable {
  display: inline-block;

  margin: 2px var(--space--xs);
  padding: var(--space--xs) var(--padding--sm);

  background: var(--bg--info);
  border: var(--border--md);
  border-radius: var(--radius--sm);

  color: var(--text);
  font-weight: var(--font-weight--bold);
}

.wheel-question-checklist {
  margin-top: var(--margin--lg);
  padding-top: var(--padding--lg);

  border-top: var(--border-width--md) dashed rgba(48, 51, 47, 0.35);
}

.wheel-question-checklist :deep(h5) {
  margin: 0 0 var(--margin--md);

  color: var(--text--accent);

  font-size: var(--font-size--base);
}

.wheel-save-button {
  margin-top: var(--margin--lg);
}

.wheel-question-message {
  display: none;

  margin: var(--margin--md) 0 0;

  color: var(--text--danger);

  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
}

.wheel-question-message.success {
  color: var(--text--success);
}

/* ---------- Mobile ---------- */
@media (max-width: 1024px) {
  .question-wheel-wrapper {
    width: 25vw;
  }
}

@media (max-width: 800px) {
  .question-wheel-wrapper {
    width: 40vw;
  }

  .question-wheel-layout {
    grid-template-columns: 1fr;
  }

  :deep(.question-template-input) {
    margin: var(--space--xs) 0;
  }

  .question-template-sentence {
    align-items: stretch;
  }

  .question-template-sentence > :deep(span:not(.sentence-starter)) {
    align-self: center;
  }
}

/* Save my work (PDF): the wheel panel is left out, so the questions take
   the full width */
.pdf-export .question-wheel-layout {
  grid-template-columns: 1fr;
}

.pdf-export .selected-question-template {
  padding: 0;
  border: none;
  background: transparent;
}

.pdf-export .wheel-question-card.saved {
  max-height: fit-content;
}

/* One card is created after every spin */

.wheel-question-card.saved {
  background: var(--bg--surface);
  border-color: var(--line--success);
}

/* Save button and validation message */

.wheel-question-message.visible {
  display: block;
}

.check-item {
  display: grid;
  grid-template-columns: 34px 1fr;
  align-items: start;
  gap: var(--space--md);

  margin-bottom: var(--margin--md);
  padding: var(--padding--lg);

  background: var(--bg--card);
  border: var(--border--md);
  border-radius: var(--radius--sm);

  cursor: pointer;

  box-shadow: var(--shadow--soft);
}

.check-item:last-child {
  margin-bottom: 0;
}

.check-item :deep(input) {
  width: 23px;
  height: 23px;
  margin-top: 1px;

  accent-color: var(--line--success);
}

.check-item :deep(strong) {
  display: block;
  margin-bottom: var(--space--xs);

  color: var(--text);
}

.check-item :deep(small) {
  color: var(--text--muted);

  font-size: var(--font-size--sm);
}
</style>
