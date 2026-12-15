<script setup>
/*
  PREDICTION CHECK
  The "Interpret the results" card used after a fair test: shows the
  student's reasoned prediction, then asks "Do the results support the
  reasoned prediction?". Built on <MultipleChoice>.

    <PredictionCheck
      name="yeast-interpretation"
      prediction="As the temperature increases, the gas made by yeast increases."
      answer="partly-supported"
      incorrect-title="Look at the whole trend again."
      incorrect-text="Is the prediction true across the whole temperature range?"
    >
      <!-- optional: more questions asked first -->
      <h3>Use the data to describe the results</h3>
      <McQuestion name="low-temps" answer="increases">
        <p>As the temperature increases, the gas made:</p>
        <div class="prediction-buttons">
          <McChoice value="increases" class="prediction-button">Increases</McChoice>
          ...
        </div>
      </McQuestion>
    </PredictionCheck>

  Props
  - prediction: the reasoned prediction (HTML). Or use the #prediction slot;
    with neither, the reminder box is left out.
  - answer: the right choice for the final question. Leave it out when there
    is no right answer (the pick is just recorded).
  - choices: the final question's buttons, [{ value, text }]. Defaults to
    Supported / Partly supported / Not supported.
  - incorrectTitle / incorrectText, correctTitle / correctText: feedback shown
    under the final question after a wrong / right pick (optional).
  - label, question: the eyebrow and the final question's heading.
  - classes: passed to <MultipleChoice> to rename the picked classes.

  Questions in the default slot (McQuestion / McChoice, any layout) are asked
  first; the final question appears once they have all been answered right.
  Slot props: { solved, reset }.

  Complete once every question is answered (right, where there is an answer).
  Picks are saved through <MultipleChoice> - give it a `name`.
  Exposes isComplete and reset.
*/
import { computed, ref } from "vue";
import MultipleChoice from "./MultipleChoice.vue";
import McQuestion from "./McQuestion.vue";
import McChoice from "./McChoice.vue";
import Callout from "@/components/ui/Callout.vue";

const FINAL = "support";

const props = defineProps({
  prediction: { type: String, default: "" },
  answer: { type: String, default: "" },
  choices: {
    type: Array,
    default: () => [
      { value: "supported", text: "Supported" },
      { value: "partly-supported", text: "Partly supported" },
      { value: "not-supported", text: "Not supported" },
    ],
  },
  label: { type: String, default: "Interpret the results" },
  question: {
    type: String,
    default: "Do the results support the reasoned prediction?",
  },
  incorrectTitle: { type: String, default: "" },
  incorrectText: { type: String, default: "" },
  correctTitle: { type: String, default: "" },
  correctText: { type: String, default: "" },
  classes: { type: Object, default: () => ({}) },
});

const emit = defineEmits(["answer"]);

const mc = ref(null);
const isComplete = computed(() => mc.value?.isComplete ?? false);

// the final question waits for every other question to be answered right
function finalVisible(questions, solved) {
  return questions.filter((key) => key !== FINAL).every((key) => solved[key]);
}

function feedbackFor(answered, correct) {
  if (!answered || !props.answer) return null;
  if (correct && (props.correctTitle || props.correctText))
    return {
      variant: "success",
      title: props.correctTitle,
      text: props.correctText,
    };
  if (!correct && (props.incorrectTitle || props.incorrectText))
    return {
      variant: "try-again",
      title: props.incorrectTitle,
      text: props.incorrectText,
    };
  return null;
}

defineExpose({ isComplete, reset: () => mc.value?.reset() });
</script>

<template>
  <MultipleChoice
    ref="mc"
    class="prediction-check"
    :classes="classes"
    v-slot="{ solved, questions, reset }"
    @answer="emit('answer', $event)"
  >
    <p class="prediction-label">{{ label }}</p>

    <Callout
      v-if="prediction || $slots.prediction"
      class="prediction-reminder"
      padding="lg"
      margin="0 0 sm"
    >
      <h3 class="prediction-reminder-label">Reasoned prediction</h3>
      <p>
        <slot name="prediction"><span v-html="prediction"></span></slot>
      </p>
    </Callout>

    <slot :solved="solved" :reset="reset" />

    <!-- v-show, not v-if: the final question must stay registered so the
         activity isn't complete until it has been answered. (On a wrapper,
         since McQuestion uses v-show on its own root.) -->
    <div v-show="finalVisible(questions, solved)">
      <McQuestion
        :name="FINAL"
        :answer="answer"
        class="prediction-final"
        v-slot="{ answered, correct }"
      >
        <h3>{{ question }}</h3>
        <div class="prediction-buttons">
          <McChoice
            v-for="choice in choices"
            :key="choice.value"
            :value="choice.value"
            class="prediction-button"
          >
            {{ choice.text }}
          </McChoice>
        </div>

        <div
          v-if="feedbackFor(answered, correct)"
          class="challenge-feedback"
          :class="feedbackFor(answered, correct).variant"
          role="status"
          aria-live="polite"
        >
          <strong v-if="feedbackFor(answered, correct).title">
            {{ feedbackFor(answered, correct).title }}
          </strong>
          {{ feedbackFor(answered, correct).text }}
        </div>
      </McQuestion>
    </div>
  </MultipleChoice>
</template>

<style scoped>
/* :deep() so slotted questions from the page get the same look */

.prediction-check {
  display: flex;
  flex-direction: column;
  gap: var(--space--md);

  width: min(700px, 100%);
  margin: var(--margin--xl) auto 0;
  padding: var(--padding--xl);

  background: var(--bg--surface);
  border: var(--border--lg);
  border-top: var(--border-width--xl--bold) solid var(--line--accent);
  border-radius: var(--radius--md);
  box-shadow: var(--shadow--sm);

  text-align: center;
  box-sizing: border-box;

  animation: pop-fade-in 0.5s ease;
}

.prediction-check[hidden] {
  display: none;
}

.prediction-check > :deep(p:not(.prediction-label)) {
  margin: 0 0 var(--margin--lg);
}

.prediction-label {
  margin: 0 0 var(--margin--sm);

  color: var(--text--accent);

  font-size: var(--font-size--xs);
  font-weight: var(--font-weight--bold);
  letter-spacing: var(--letter-spacing--sm);
  text-transform: uppercase;
}

.prediction-check :deep(h3) {
  margin: 0 0 var(--margin--sm);
}

.prediction-check :deep(p) {
  color: var(--text--muted);
  line-height: 1.5;
}

.prediction-reminder p {
  margin: 0;
  color: var(--text);
  font-weight: var(--font-weight--semibold);
}

.prediction-reminder-label {
  color: var(--text--accent);
  font-size: var(--font-size--sm);
  text-transform: uppercase;
  letter-spacing: var(--letter-spacing--sm);
}

.prediction-final {
  margin-top: var(--margin--sm);
}

.prediction-check :deep(.prediction-buttons) {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: var(--space--md);
  margin-bottom: var(--margin--md);
}

.prediction-check :deep(.prediction-button) {
  min-width: 150px;
  padding: var(--padding--md) var(--padding--xl);

  background: var(--bg--success);
  color: var(--text);
  border: var(--border--md);
  border-radius: var(--radius--sm);
  box-shadow: var(--shadow--sm);

  font: inherit;
  font-weight: var(--font-weight--bold);
  cursor: pointer;

  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease,
    background 0.15s ease;
}

.prediction-check :deep(.prediction-button:hover) {
  background: var(--bg--success--strong);
  transform: translateY(-2px);
  box-shadow: var(--shadow--md);
}

.prediction-check :deep(.prediction-button.selected-answer),
.prediction-check :deep(.prediction-button.correct-answer) {
  color: var(--text--on-accent);
  background: var(--button--hover);
  box-shadow: none;
  transform: translateY(3px);
  cursor: default;
}

.prediction-check :deep(.prediction-button.incorrect-answer) {
  color: var(--text);
  background: var(--bg--danger--strong);
  box-shadow: none;
  transform: translateY(3px);
  animation: prediction-buzz 0.2s ease;
}

.challenge-feedback {
  margin-top: var(--space--xs);
  padding: var(--padding--md) var(--padding--lg);

  background: var(--bg--info);
  border: var(--border--md);
  border-left: var(--border-width--xl--bold) solid var(--line--info);
  border-radius: var(--radius--sm);

  text-align: left;
  line-height: 1.45;
}

.challenge-feedback strong {
  display: block;
  margin-bottom: var(--space--xs);
}

.challenge-feedback.success {
  background: var(--bg--success);
  border-left-color: var(--line--success);
}

.challenge-feedback.try-again {
  background: var(--bg--danger);
  border-left-color: var(--line--danger);
}

@keyframes prediction-buzz {
  0%,
  100% {
    translate: 0;
  }
  25% {
    translate: -4px;
  }
  75% {
    translate: 4px;
  }
}
</style>
