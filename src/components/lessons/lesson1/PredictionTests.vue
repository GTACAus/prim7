<script setup>
import { computed, nextTick, ref } from "vue";
import Activity from "@/components/activities/Activity.vue";
import Button from "@/components/ui/Button.vue";
import LessonEndCard from "@/components/content/LessonEndCard.vue";

const props = defineProps({
  tests: { type: Array, required: true },
  completionMode: { type: String, default: "sticky" },
});

const answers = ref({});
const correctEver = ref({});
const completion = ref(null);

const isComplete = computed(
  () =>
    props.tests.length > 0 &&
    props.tests.every((test, i) =>
      props.completionMode === "live"
        ? answers.value[i] === String(test.answer)
        : correctEver.value[i] === true,
    ),
);

const state = { answers, correctEver };

function selectAnswer(index, value) {
  answers.value = { ...answers.value, [index]: value };
  if (value === String(props.tests[index].answer)) {
    correctEver.value = { ...correctEver.value, [index]: true };
  }
  if (isComplete.value) {
    nextTick(() =>
      completion.value?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      }),
    );
  }
}

function selected(index, value) {
  return answers.value[index] === value;
}
function correct(index) {
  return answers.value[index] === String(props.tests[index].answer);
}
function reset() {
  answers.value = {};
  correctEver.value = {};
}

defineExpose({ reset, isComplete });
</script>

<template>
  <Activity
    class="prediction-tests-activity"
    :complete="isComplete"
    :state="state"
    @reset="reset"
  >
    <div class="prediction-test-list">
      <article
        v-for="(test, i) in tests"
        :key="i"
        class="prediction-test-card"
        :class="{ 'prediction-completed': correctEver[i] }"
      >
        <div class="prediction-test-heading">
          <span class="prediction-test-number">Example {{ i + 1 }}</span>
          <h3>{{ test.title }}</h3>
        </div>

        <div class="prediction-statement-grid">
          <div class="prediction-statement">
            <span class="prediction-statement-label">Testable question</span>
            <p v-html="test.question"></p>
          </div>

          <div class="prediction-statement">
            <span class="prediction-statement-label">Reasoned prediction</span>
            <p v-html="test.prediction"></p>
          </div>
        </div>

        <h4 class="prediction-results-heading">Experiment results</h4>

        <div class="prediction-result-image">
          <img :src="test.image" alt="Experiment results" />
        </div>

        <div class="prediction-choice-area">
          <p class="prediction-choice-question">
            Do the results support the reasoned prediction?
          </p>

          <div class="prediction-choice-buttons">
            <Button
              class="prediction-choice-button"
              :class="{
                selected: selected(i, 'true'),
                correct: selected(i, 'true') && correct(i),
                incorrect: selected(i, 'true') && !correct(i),
              }"
              :aria-pressed="selected(i, 'true')"
              @click="selectAnswer(i, 'true')"
            >
              Supported
            </Button>

            <Button
              class="prediction-choice-button"
              :class="{
                selected: selected(i, 'false'),
                correct: selected(i, 'false') && correct(i),
                incorrect: selected(i, 'false') && !correct(i),
              }"
              :aria-pressed="selected(i, 'false')"
              @click="selectAnswer(i, 'false')"
            >
              Not supported
            </Button>
          </div>

          <div
            v-if="answers[i] !== undefined"
            class="prediction-feedback"
            :class="correct(i) ? 'feedback-correct' : 'feedback-incorrect'"
            role="status"
            aria-live="polite"
          >
            {{ correct(i) ? test.correct : test.incorrect }}
          </div>
        </div>
      </article>
    </div>

    <div ref="completion" v-show="isComplete">
      <LessonEndCard :lesson-number="1">
        <template #list>
          <li>Writing a testable question</li>
          <li>'Making a prediction and giving a reason for your choice</li>
        </template>
      </LessonEndCard>
    </div>
    <div class="reset-button-container">
      <Button :is-reset="true" @click="reset">Reset</Button>
    </div>
  </Activity>
</template>

<style scoped>
.prediction-test-list {
  display: grid;
  gap: var(--space--xl);
}

.prediction-test-card {
  overflow: hidden;

  background: var(--bg--card);
  border: var(--border--lg);
  border-radius: var(--radius--md);

  box-shadow: var(--shadow--md);

  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.2s ease;
}

.prediction-test-card.prediction-completed {
  border-color: var(--line--success);
  box-shadow: 0 var(--shadow--size--md) 0 var(--line--success);
}

.prediction-test-heading {
  display: flex;
  align-items: center;
  gap: var(--space--lg);

  padding: var(--padding--lg) var(--padding--xl);

  background: var(--bg--info);
  border-bottom: var(--border--lg);
}

.prediction-test-heading :deep(h3) {
  margin: 0;

  color: var(--text);

  font-size: var(--font-size--lg);
}

.prediction-test-number {
  flex: 0 0 auto;

  padding: var(--padding--sm) var(--padding--md);

  background: var(--bg--accent--strong);
  color: var(--text--on-accent);

  border: var(--border--md);
  border-radius: var(--radius--sm);

  box-shadow: var(--shadow--sm);

  font-size: var(--font-size--xs);
  font-weight: var(--font-weight--bold);
  letter-spacing: var(--letter-spacing--sm);
  text-transform: uppercase;
}

.prediction-statement-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space--lg);

  padding: var(--padding--xl);
}

.prediction-statement {
  padding: var(--padding--lg);

  background: var(--bg--surface);
  border: var(--border--md);
  border-radius: var(--radius--md);

  box-shadow: 0 var(--shadow--size--sm) 0 rgba(48, 51, 47, 0.18);
}

.prediction-statement:first-child {
  background: var(--bg--highlight);
}

.prediction-statement:last-child {
  background: var(--bg--accent);
}

.prediction-statement-label {
  display: block;

  margin-bottom: var(--margin--sm);

  color: var(--text--accent);

  font-size: var(--font-size--xs);
  font-weight: var(--font-weight--bold);
  letter-spacing: var(--letter-spacing--sm);
  text-transform: uppercase;
}

.prediction-statement :deep(p) {
  margin: 0;

  color: var(--text);

  line-height: 1.6;
}

.prediction-results-heading {
  margin: var(--margin--xl) var(--margin--xl) var(--margin--md);

  color: var(--text--accent);

  font-size: var(--font-size--base);
  font-weight: var(--font-weight--bold);
}

.prediction-result-image {
  width: 100%;
  margin-bottom: var(--margin--xl);
  padding: var(--padding--lg);

  background: var(--bg--success);

  border: var(--border-width--md) dashed var(--line--success);
  border-radius: var(--radius--md);
}

.prediction-result-image :deep(img) {
  display: block;

  width: 100%;
  max-width: 850px;
  height: auto;

  margin: 0 auto;

  background: var(--bg--surface);

  border: var(--border--md);
  border-radius: var(--radius--sm);
}

.prediction-choice-area {
  margin: var(--margin--xl);
  padding: var(--padding--lg);

  background: var(--bg--surface);
  border: var(--border--md);
  border-radius: var(--radius--md);
}

.prediction-choice-question {
  margin: 0 0 var(--margin--lg);

  color: var(--text);

  font-size: var(--font-size--base);
  font-weight: var(--font-weight--bold);
  text-align: center;
}

.prediction-choice-buttons {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: var(--space--md);
}

.prediction-choice-button {
  min-width: 150px;
}

.prediction-choice-button.selected {
  transform: translateY(2px);
  --ui-shadow: none;
}

.prediction-choice-button.correct {
  --ui-bg: var(--bg--highlight--alt) !important;
  --ui-color: var(--text);
}

.prediction-choice-button.incorrect {
  background: var(--bg--danger--strong) !important;
}

.prediction-feedback {
  margin-top: var(--margin--lg);
  padding: var(--padding--lg);

  border: var(--border--md);
  border-radius: var(--radius--sm);

  color: var(--text);

  font-weight: var(--font-weight--semibold);
  line-height: 1.55;
}

.prediction-feedback[hidden] {
  display: none;
}

@media (max-width: 800px) {
  .prediction-statement-grid {
    grid-template-columns: 1fr;
  }

  .prediction-test-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .prediction-choice-buttons {
    display: grid;
    grid-template-columns: 1fr;
  }

  .prediction-choice-button {
    width: 100%;
  }
}

.feedback-correct {
  background: var(--bg--success);
}

.feedback-correct::before {
  content: "✓ ";
  font-weight: var(--font-weight--bold);
}

.feedback-incorrect {
  background: var(--bg--danger);
}

.feedback-incorrect::before {
  content: "↻ ";
  font-weight: var(--font-weight--bold);
}
</style>
