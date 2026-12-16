<script setup>
/*
  Lesson 4 "Identify the variables in the fair test": pick the independent and
  dependent variables from dropdowns, tick the controlled variables, then
  Check Answers. Complete once checked and right; the answers are then locked.

    <BallBounceVariables name="ball-bounce-variables" />

  Saved through <Activity :state>.
*/
import { computed, ref } from "vue";
import Activity from "@/components/activities/Activity.vue";
import Button from "@/components/ui/Button.vue";
import Card from "@/components/ui/Card.vue";

const independentOptions = [
  { value: "surface", text: "Type of surface" },
  { value: "bounces", text: "Number of bounces" },
  { value: "ball", text: "Type of ball" },
];
const dependentOptions = [
  { value: "surface", text: "Type of surface" },
  { value: "bounces", text: "Number of bounces" },
  { value: "height", text: "Drop height" },
];
const controlOptions = [
  { value: "same-ball", text: "Same table tennis ball" },
  { value: "same-height", text: "Same drop height" },
  { value: "same-method", text: "Same dropping method" },
  { value: "same-surface", text: "Same surface" },
];
const ANSWER = {
  independent: "surface",
  dependent: "bounces",
  controls: ["same-ball", "same-height", "same-method"],
};

const independent = ref("");
const dependent = ref("");
const controls = ref([]);
const checked = ref(false); // Check Answers pressed since the last change
const state = { independent, dependent, controls, checked };

const correct = computed(
  () =>
    independent.value === ANSWER.independent &&
    dependent.value === ANSWER.dependent &&
    controls.value.length === ANSWER.controls.length &&
    ANSWER.controls.every((c) => controls.value.includes(c)),
);
const solved = computed(() => checked.value && correct.value);

// changing an answer after a wrong check hides the old feedback
function changed() {
  checked.value = false;
}

function reset() {
  independent.value = "";
  dependent.value = "";
  controls.value = [];
  checked.value = false;
}

defineExpose({ reset, solved });
</script>

<template>
  <Activity
    class="ball-bounce-variables"
    :complete="solved"
    :state="state"
    @reset="reset"
  >
    <slot />

    <div class="ball-bounce-variables-table">
      <Card
        class="ball-bounce-variable-row"
        :background="{ color: 'bg--surface' }"
        :border="{ radius: 'sm' }"
        :shadow="{ size: 'none' }"
        padding="lg"
        margin="0"
      >
        <div class="ball-bounce-variable-label">
          <strong>Independent variable</strong>
          <span>What is changed?</span>
        </div>
        <div class="ball-bounce-variable-answer">
          <select v-model="independent" :disabled="solved" @change="changed" aria-label="Independent variable">
            <option value="">Choose...</option>
            <option v-for="o in independentOptions" :key="o.value" :value="o.value">
              {{ o.text }}
            </option>
          </select>
        </div>
      </Card>

      <Card
        class="ball-bounce-variable-row"
        :background="{ color: 'bg--surface' }"
        :border="{ radius: 'sm' }"
        :shadow="{ size: 'none' }"
        padding="lg"
        margin="0"
      >
        <div class="ball-bounce-variable-label">
          <strong>Dependent variable</strong>
          <span>What is measured?</span>
        </div>
        <div class="ball-bounce-variable-answer">
          <select v-model="dependent" :disabled="solved" @change="changed" aria-label="Dependent variable">
            <option value="">Choose...</option>
            <option v-for="o in dependentOptions" :key="o.value" :value="o.value">
              {{ o.text }}
            </option>
          </select>
        </div>
      </Card>

      <Card
        class="ball-bounce-variable-row"
        :background="{ color: 'bg--surface' }"
        :border="{ radius: 'sm' }"
        :shadow="{ size: 'none' }"
        padding="lg"
        margin="0"
      >
        <div class="ball-bounce-variable-label">
          <strong>Controlled variables</strong>
          <span>What must stay the same?</span>
        </div>
        <div class="ball-bounce-variable-answer ball-bounce-controlled-options">
          <label v-for="o in controlOptions" :key="o.value">
            <input v-model="controls" type="checkbox" :value="o.value" :disabled="solved" @change="changed" />
            {{ o.text }}
          </label>
        </div>
      </Card>
    </div>

    <Card
      v-if="checked"
      class="variable-feedback ball-bounce-variables-feedback pdf-exclude"
      :class="correct ? 'feedback-success' : 'feedback-try-again'"
      :background="{ color: correct ? 'bg--success' : 'bg--danger' }"
      :border="{ radius: 'sm' }"
      :shadow="{ size: 'none' }"
      padding="lg"
      margin="lg 0 0"
      role="status"
      aria-live="polite"
    >
      {{
        correct
          ? "Correct! You identified the variables in the ball-bounce fair test."
          : "Not quite. Check what is changed, what is measured, and what needs to stay the same."
      }}
    </Card>

    <div class="reset-button-container">
      <Button v-if="!solved" @click="checked = true">Check Answers</Button>
      <Button :is-reset="true" @click="reset" />
    </div>
  </Activity>
</template>

<style scoped>
.ball-bounce-variables-table {
  display: grid;
  gap: var(--space--md);

  margin-top: var(--margin--lg);
}

.ball-bounce-variable-row {
  display: grid;
  grid-template-columns: 220px 1fr;
  gap: var(--space--lg);
  align-items: center;
}

.ball-bounce-variable-label {
  display: grid;
  gap: var(--space--xs);
}

.ball-bounce-variable-label span {
  color: var(--text--muted);
  font-size: var(--font-size--sm);
}

.ball-bounce-variable-answer select {
  width: 100%;
  min-height: 46px;
  padding: var(--padding--sm) var(--padding--md);

  background: var(--bg--card);
  color: var(--text);

  border: var(--border--md);
  border-radius: var(--radius--sm);

  font: inherit;
}

.ball-bounce-controlled-options {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space--md);
}

.ball-bounce-controlled-options label {
  flex: 0 1 calc(50% - var(--space--md) / 2);
  box-sizing: border-box;

  display: flex;
  align-items: center;
  gap: var(--space--sm);

  padding: var(--padding--md);

  background: var(--bg--highlight);

  border: var(--border--md);
  border-radius: var(--radius--sm);

  cursor: pointer;
}

.reset-button-container {
  display: flex;
  justify-content: center;
  gap: var(--space--md);
}

@media (max-width: 700px) {
  .ball-bounce-variable-row {
    grid-template-columns: 1fr;
  }

  .ball-bounce-controlled-options label {
    flex-basis: 100%;
  }
}
</style>
