<script setup>
/*
  Lesson 3 Part A "Build and complete the yeast data table":
    1. drag the labels into the table (<DragDrop>)
    2. watch the three test videos and type in the results (<InputResponse>)
    3. stop and think about unusual results, then calculate each row's average
    4. interpret the results (<PredictionCheck>), then a final stop and think,
       which shows the end-of-lesson card.

    <YeastResultsTable @reset="section.reset()" />

  Each step appears once the one before it is done. Every activity is saved
  through its own <Activity :state>; the watched videos and calculated
  averages are saved here.
*/
import { asset } from "@/utils/asset.js";
import { computed, ref, watch } from "vue";
import Activity from "@/components/activities/Activity.vue";
import DragDrop from "@/components/activities/DragDrop.vue";
import DragItem from "@/components/activities/DragItem.vue";
import DropSlot from "@/components/activities/DropSlot.vue";
import InputResponse from "@/components/activities/InputResponse.vue";
import ResponseBox from "@/components/activities/ResponseBox.vue";
import PredictionCheck from "@/components/activities/PredictionCheck.vue";
import McQuestion from "@/components/activities/McQuestion.vue";
import McChoice from "@/components/activities/McChoice.vue";
import StopAndCheck from "@/components/content/StopAndCheck.vue";
import Button from "@/components/ui/Button.vue";
import Card from "@/components/ui/Card.vue";
import Pill from "@/components/ui/Pill.vue";
import { openVideo } from "@/composables/useModal.js";
import LessonEndCard from "@/components/content/LessonEndCard.vue";

const emit = defineEmits(["reset"]);

/* ---------- content ---------- */

const labels = [
  { name: "yeast-dv", text: "Circumference of balloon (cm)" },
  { name: "yeast-iv", text: "Temperature (°C)" },
  { name: "yeast-test-1", text: "Test 1" },
  { name: "yeast-test-2", text: "Test 2" },
  { name: "yeast-test-3", text: "Test 3" },
  { name: "yeast-temp-2", text: "2" },
  { name: "yeast-temp-22", text: "22" },
  { name: "yeast-temp-37", text: "37" },
  { name: "yeast-temp-80", text: "80" },
];

const videos = [
  { test: 1, src: asset("videos/lesson3/Yeast Timelapse.mp4") },
  { test: 2, src: asset("videos/lesson3/Yeast Timelapse 2.mp4") },
  { test: 3, src: asset("videos/lesson3/Yeast Timelapse 3.mp4") },
];

// One row per temperature; answers are the correct Test 1-3 results (cm).
const rows = [
  { temp: "2", answers: ["0", "0", "0"] },
  { temp: "22", answers: ["15", "16", "17"] },
  { temp: "37", answers: ["19", "17", "19"] },
  { temp: "80", answers: ["3", "0", "17"] },
].map((row, r) => ({
  ...row,
  cells: row.answers.map((answer, t) => ({
    key: `yeast-result-${r * 3 + t + 1}`,
    answer,
    label: `${row.temp}°C test ${t + 1}`,
  })),
}));

const numberInputProps = {
  step: "any",
  inputmode: "decimal",
  autocomplete: "off",
};

/* ---------- saved here: videos watched, averages calculated ---------- */

const watched = ref({}); // test number -> true
const calculated = ref({}); // row index -> true
const progress = { watched, calculated };

function resetProgress() {
  watched.value = {};
  calculated.value = {};
  averageError.value = false;
}

/* ---------- step 1: labels ---------- */

const labelsActivity = ref(null);
const labelsDone = computed(() => labelsActivity.value?.done ?? false);

/* ---------- step 2: results ---------- */

const resultsActivity = ref(null);

function watchVideo(video) {
  watched.value = { ...watched.value, [video.test]: true };
  openVideo(video.src, `Yeast Experiment - Test ${video.test}`);
}

// the numbers typed into one row, NaN where a cell is empty
function rowNumbers(row) {
  const answers = resultsActivity.value?.getAnswers() ?? {};
  return row.cells.map((cell) => {
    const text = answers[cell.key]?.[0] ?? "";
    return text === "" ? NaN : Number(text);
  });
}

const allEntered = computed(() =>
  rows.every((row) => !rowNumbers(row).some(Number.isNaN)),
);
const resultsCorrect = computed(
  () => resultsActivity.value?.isCorrect() ?? false,
);

/* ---------- step 3: averages ---------- */

const unusualCheck = ref(null);
const averagesShown = computed(() => unusualCheck.value?.pressed ?? false);
const averageError = ref(false);

function average(row) {
  const values = rowNumbers(row);
  const mean =
    values.reduce((total, value) => total + value, 0) / values.length;
  return Number.isInteger(mean)
    ? String(mean)
    : mean.toFixed(1).replace(/\.0$/, "");
}

function calculate(index) {
  if (rowNumbers(rows[index]).some(Number.isNaN)) {
    averageError.value = true;
    return;
  }
  averageError.value = false;
  calculated.value = { ...calculated.value, [index]: true };
}

function clearAverage(index) {
  const { [index]: _, ...rest } = calculated.value;
  calculated.value = rest;
}

// an average goes back to a Calculate button once one of its numbers is cleared
watch(
  () => rows.map((row) => rowNumbers(row).some(Number.isNaN)),
  (missing) =>
    missing.forEach((isMissing, index) => {
      if (isMissing && calculated.value[index]) clearAverage(index);
    }),
);

const allCalculated = computed(() =>
  rows.every((_, index) => calculated.value[index]),
);

/* ---------- table feedback ---------- */

const feedback = computed(() => {
  if (averageError.value)
    return {
      variant: "feedback-try-again",
      title: "Add all three results first.",
      text: "The average can be calculated once each test has a number.",
    };
  if (!allEntered.value) return null;
  if (!resultsCorrect.value)
    return {
      variant: "feedback-try-again",
      title: "Check your results.",
      text: "Make sure all your measurements are correct before moving on.",
    };
  if (labelsDone.value)
    return {
      variant: "feedback-success",
      title: "Results recorded!",
      text: "All of your measurements are correct.",
    };
  return null;
});

/* ---------- step 4: interpret the results ---------- */

const interpretActivity = ref(null);
const interpretDone = computed(
  () => interpretActivity.value?.isComplete ?? false,
);
const finalCheck = ref(null);
const finished = computed(() => finalCheck.value?.pressed ?? false);

const choices = [
  { value: "increases", text: "Increases" },
  { value: "decreases", text: "Decreases" },
  { value: "same", text: "Does not change" },
];
</script>

<template>
  <Activity
    name="yeast-table-progress"
    :complete="true"
    :state="progress"
    :class="{ 'labels-complete': labelsDone }"
    @reset="resetProgress"
  >
    <Card
      class="yeast-results-step yeast-results-step--initial"
      :background="{ color: 'bg--info' }"
      :border="{ radius: 'md' }"
      :shadow="{ size: 'none' }"
      margin="0 0 md"
    >
      <div class="yeast-results-step-heading">
        <Pill
          class="yeast-step-label"
          :background="{ color: 'bg--info--strong' }"
          :text="{ color: 'text', size: 'base' }"
          :shadow="{ size: 'none' }"
          >STEP 1</Pill
        >
        <div>
          <p class="yeast-results-eyebrow">
            Make a scientific <strong>table</strong> for the yeast fair test.
          </p>
          <h3>Drag and drop the labels into the correct cells on the table.</h3>
        </div>
      </div>
    </Card>

    <Card
      class="yeast-results-step pop-in"
      :background="{ color: 'bg--info' }"
      :border="{ radius: 'md' }"
      :shadow="{ size: 'none' }"
      margin="0 0 md"
    >
      <div class="yeast-results-step-heading">
        <Pill
          class="yeast-step-label"
          :background="{ color: 'bg--info--strong' }"
          :text="{ color: 'text', size: 'base' }"
          :shadow="{ size: 'none' }"
          >STEP 2</Pill
        >
        <div>
          <h3>Record the results</h3>
        </div>
      </div>

      <p class="yeast-results-instruction pdf-exclude">
        Watch each video of the fair test. Enter the measured balloon
        circumference into the correct column of your <strong>table</strong>.
      </p>

      <div class="yeast-results-video-grid">
        <Button
          v-for="video in videos"
          :key="video.test"
          class="watch-video-button"
          :class="{ 'video-watched': watched[video.test] }"
          symbol="▶"
          @click="watchVideo(video)"
        >
          Test {{ video.test }}{{ watched[video.test] ? " ✓" : "" }}
        </Button>
      </div>
    </Card>

    <div id="labelsCompleteAfterContainer" class="labels-complete-after-container">
      <StopAndCheck
        v-if="labelsDone && allEntered && resultsCorrect"
        ref="unusualCheck"
        id="yeastLabelsStopAndCheck"
        class="yeast-labels-stop-and-check"
        name="unusual-results-check"
      >
        <template #content>
          <p>
            Look at the <strong>data</strong> in the
            <strong>table</strong> below.
          </p>
          <p>
            <strong>
              Compare Test 1, Test 2, and Test 3 at 80°C. Which result is
              different from the others?
            </strong>
          </p>
        </template>
        <template #answer>
          At <strong>80°C</strong>, Test 3 is much higher than Test 1 and Test
          2. This could be due to a mistake made setting up the fair test or
          measuring the result.
        </template>
      </StopAndCheck>

      <Card
        v-if="averagesShown"
        id="repeat-tests-average-intro"
        class="repeat-tests-average-intro pop-in"
        :background="{ color: 'bg--info' }"
        :border="{ radius: 'md' }"
        :shadow="{ size: 'none' }"
        margin="md 0"
      >
        <div class="yeast-results-step-heading">
          <Pill
          class="yeast-step-label"
          :background="{ color: 'bg--info--strong' }"
          :text="{ color: 'text', size: 'base' }"
          :shadow="{ size: 'none' }"
          >3</Pill
        >
          <div>
            <p class="yeast-results-eyebrow">
              Why is it important to repeat each test 3 times?
            </p>
            <h3>So we can calculate the average result.</h3>
          </div>
        </div>

        <p>
          You can try working out the averages yourself or click on the
          "<strong>calculate</strong>" buttons in the <strong>table</strong>.
        </p>

        <Card
          class="average-worked-example"
          :background="{ color: 'bg--card' }"
          :border="{ radius: 'md' }"
          :shadow="{ size: 'none' }"
          :accent="{ color: 'line--info', left: 'xl' }"
          margin="xl 0 0"
        >
          <p class="average-example-label">Worked example for yeast at 22°C</p>
          <p>
            Calculating the average size of the balloon circumference at 22°C:
          </p>

          <Card
            class="average-example-steps"
            :background="{ color: 'bg--surface' }"
            :border="{ radius: 'sm' }"
            :shadow="{ size: 'none' }"
            padding="lg"
            margin="0"
          >
            <div class="average-equation">
              <span class="average-equation-left"
                ><strong>Average</strong> =</span
              >
              <span class="math-fraction">
                <span class="math-numerator">Test 1 + Test 2 + Test 3</span>
                <span class="math-denominator">number of tests</span>
              </span>
            </div>
            <div class="average-equation">
              <span class="average-equation-left">=</span>
              <span class="math-fraction">
                <span class="math-numerator">15 cm + 16 cm + 17 cm</span>
                <span class="math-denominator">3</span>
              </span>
            </div>
            <div class="average-equation">
              <span class="average-equation-left">=</span>
              <span class="math-fraction">
                <span class="math-numerator">48 cm</span>
                <span class="math-denominator">3</span>
              </span>
            </div>
            <div class="average-equation average-equation-result">
              <span class="average-equation-left">=</span>
              <strong>16 cm</strong>
            </div>
          </Card>
        </Card>
      </Card>
    </div>

    <Card>
      <DragDrop
        ref="labelsActivity"
        id="yeastActivity"
        name="yeast-labels"
        class="yeast-activity"
        strict
      >
        <div
          id="yeastLabelBank"
          class="yeast-label-bank label-bank table-label-bank pdf-exclude"
          data-dd-tray
          aria-label="Labels to place in the yeast experiment table"
        >
          <p class="dd-tray-heading">Label Bank</p>
          <DragItem
            v-for="label in labels"
            :key="label.name"
            tag="button"
            class="drag-label"
            :name="label.name"
          >
            {{ label.text }}
          </DragItem>
        </div>

        <Card
          class="data-table-card yeast-table-card"
          :border="{ width: 'lg', radius: 'lg' }"
          :shadow="{ size: 'sm' }"
          margin="0"
        >
          <div class="experiment-table-scroll">
            <table
              class="experiment-table yeast-table"
              aria-label="Yeast experiment drag and drop data table"
            >
              <thead>
                <tr>
                  <th class="independent-heading" rowspan="2">
                    <DropSlot
                      tag="span"
                      class="label-drop-zone"
                      name="yeast-iv"
                      answer="yeast-iv"
                    >
                      Drop label
                    </DropSlot>
                  </th>
                  <th class="dependent-heading drop-heading" colspan="4">
                    <DropSlot
                      tag="span"
                      class="label-drop-zone"
                      name="yeast-dv"
                      answer="yeast-dv"
                    >
                      Drop label
                    </DropSlot>
                  </th>
                </tr>
                <tr>
                  <th v-for="test in 3" :key="test" class="test-heading">
                    <DropSlot
                      tag="span"
                      class="label-drop-zone"
                      :name="`yeast-test-${test}`"
                      :answer="`yeast-test-${test}`"
                    >
                      Drop label
                    </DropSlot>
                  </th>
                  <th class="average-heading">Average</th>
                </tr>
              </thead>

              <InputResponse
                ref="resultsActivity"
                tag="tbody"
                id="yeastResultsActivity"
                name="yeast-results"
              >
                <tr v-for="(row, index) in rows" :key="row.temp">
                  <th class="independent-value">
                    <DropSlot
                      tag="span"
                      class="label-drop-zone"
                      :name="`yeast-temp-${row.temp}`"
                      :answer="`yeast-temp-${row.temp}`"
                    >
                      Drop label
                    </DropSlot>
                  </th>
                  <ResponseBox
                    v-for="cell in row.cells"
                    :key="cell.key"
                    tag="td"
                    :group-key="cell.key"
                    :min="1"
                    :max="1"
                    :answer="cell.answer"
                    type="number"
                    input-class="table-number-input table-number-control"
                    :input-props="numberInputProps"
                    :aria-label="cell.label"
                    list-class="table-result-list"
                  />
                  <td
                    class="average-cell"
                    :class="{ 'average-result': calculated[index] }"
                  >
                    <div v-if="calculated[index]" class="average-result-wrapper">
                      <span class="average-result-value">{{ average(row) }}</span>
                      <Button
                        :is-delete="true"
                        aria-label="Clear calculated average"
                        @click="clearAverage(index)"
                      />
                    </div>
                    <Button
                      v-else-if="averagesShown"
                      class="average-button"
                      @click="calculate(index)"
                    >
                      Calculate
                    </Button>
                  </td>
                </tr>
              </InputResponse>
            </table>
          </div>

          <Card
            v-if="feedback"
            id="yeastLabelFeedback"
            class="yeast-label-feedback activity-feedback table-activity-feedback pdf-exclude"
            :class="feedback.variant"
            :background="{ color: 'bg--card' }"
            :border="{ radius: 'md' }"
            :shadow="{ size: 'soft', color: 'line--soft' }"
            padding="lg"
            margin="lg auto 0"
          >
            <strong>{{ feedback.title }}</strong>
            <span>{{ feedback.text }}</span>
          </Card>
        </Card>
      </DragDrop>
    </Card>

    <PredictionCheck
      v-if="allCalculated"
      ref="interpretActivity"
      id="yeastPredictionCheck"
      name="yeast-interpretation"
      prediction="As the temperature increases, the amount of gas made by yeast increases. This is because living things need to be warm to survive."
      answer="partly-supported"
    >
      <h3>Use the data to describe the results</h3>

      <McQuestion name="low-temps" answer="increases">
        <p>
          As the temperature increases from <strong>2°C to 37°C</strong>, the
          amount of gas made by yeast:
        </p>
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
      </McQuestion>

      <McQuestion name="high-temp" answer="decreases">
        <p>
          At <strong>80°C</strong>, the amount of gas made compared with
          <strong>37°C</strong>:
        </p>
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
      </McQuestion>
    </PredictionCheck>

    <StopAndCheck
      v-if="interpretDone"
      ref="finalCheck"
      id="yeastHotStopAndThink"
      name="hot-yeast-check"
    >
      <template #content>
        <p>
          From <strong>2°C to 37°C</strong>, yeast activity increased and the
          balloons became bigger.
        </p>
        <p>
          <strong>
            Why do you think yeast activity was so low in the test at 80°C?
          </strong>
        </p>
      </template>
      <template #answer>
        Yeast is a living thing. At <strong>80°C</strong>, the temperature is
        too hot for the yeast to survive, so yeast activity slows down and
        stops.
      </template>
    </StopAndCheck>

    <div class="reset-button-container">
      <Button :is-reset="true" @click="emit('reset')" />
    </div>

    <LessonEndCard
      v-if="finished"
      :lesson-number="3"
      :practiced="[
        'Observing and investigating yeast',
        'Recording results and looking for patterns',
        'Using results to check a prediction',
      ]"
    />
  </Activity>
</template>

<style scoped>
/* Step 2 and the number boxes stay hidden until every label is placed */
.labels-complete .yeast-results-step {
  display: block;
}

:deep(.table-number-control) {
  visibility: hidden;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.25s ease;
}

.labels-complete :deep(.table-number-control) {
  visibility: visible;
  opacity: 1;
  pointer-events: auto;
}
</style>

<style scoped>
.label-bank {
  border-radius: var(--radius--md);
  color: var(--text--muted);
}

.label-bank {
  min-height: 280px;
  background: var(--bg--surface);
  border: var(--border--sm);
  padding: var(--padding--lg);
}

@media (max-width: 960px) {
  .label-bank {
    min-height: 160px;
  }
}

.average-heading {
  font-size: clamp(0.7rem, 1vw, 0.9rem);
}

/* ==================================================
   LESSON 3 - DRAG AND DROP TABLE ACTIVITY
   ================================================== */

/* ---------- Step 2: watch repeat tests ---------- */

.yeast-results-step {
  display: none;
}

/* step 2 is shown once the labels are placed: see YeastResultsTable.vue */
.yeast-results-step--initial {
  display: block;
}

.yeast-results-step-heading {
  display: flex;
  align-items: center;
  gap: var(--space--xl);

  margin-bottom: var(--margin--sm);
}

.yeast-step-label {
  flex: 0 0 auto;
}

.yeast-results-eyebrow {
  margin: 0 0 2px;

  color: var(--text--accent);

  font-size: var(--font-size--xs);
  font-weight: var(--font-weight--bold);
  letter-spacing: var(--letter-spacing--sm);
  text-transform: uppercase;
}

.yeast-results-step :deep(h3) {
  margin: 0;
}

.yeast-results-instruction {
  margin: 0 0 var(--margin--lg) 48px;

  color: var(--text--muted);
  line-height: 1.5;
}

.yeast-results-video-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);

  gap: var(--space--md);

  margin-left: 48px;
}

.yeast-results-video-grid .watch-video-button {
  justify-content: center;
}

@media (max-width: 700px) {
  .yeast-results-video-grid {
    grid-template-columns: 1fr;
    margin-left: 0;
  }
  .yeast-results-instruction {
    margin-left: 0;
  }
}

.yeast-activity {
  display: grid;
  grid-template-columns: clamp(10rem, 15vw, 15rem) 1fr;
  grid-template-rows: auto auto auto auto;
  gap: var(--space--md);
}

.yeast-label-bank {
  grid-column: 1;
  grid-row: 1;
}

.yeast-table-card {
  grid-column: 2;
  grid-row: 1;
}

.yeast-label-feedback {
  grid-column: 1 / -1;
  grid-row: 2;
}

.labels-complete-after-container {
  display: flex;
  gap: var(--space--md);
  grid-column: 1 / -1;
  grid-row: 4;
}

.yeast-labels-stop-and-check {
  flex: 1;
}

.repeat-tests-average-intro[hidden] {
  display: none;
}

.repeat-tests-average-intro {
  display: flex;
  flex-direction: column;
  flex: 3;
}

.repeat-tests-average-intro :deep(h3) {
  margin: 0;
}

/* ---------- Label bank ---------- */

.table-label-bank {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  grid-row: 1;

  gap: var(--space--md);

  min-height: 0;
  height: 100%;
  margin: 0 0 var(--margin--xl);
  padding: var(--padding--xl);

  box-sizing: border-box;

  background: linear-gradient(
    to bottom,
    var(--bg--card) 0%,
    var(--bg--card) 55%,
    var(--bg--info) 160%
  );

  border: var(--border--lg);
  border-radius: var(--radius--md);

  box-shadow: var(--shadow--sm);
}

/* ---------- Draggable labels ----------
   Behaviour (ghost, hover, reject) comes from DragDrop.vue;
   only the look is set here. */

.yeast-activity {
  --dd-accent: var(--line--accent);
  --dd-slot-hover-bg: var(--bg--accent);
  --dd-reject: var(--line--danger);
  --dd-ghost-scale: 1.05;
  --dd-ghost-rotate: 0deg;
}

/* The labels are <DragItem>s, which render through a Teleport (and their drag
   ghost lives on <body>), so they can't carry this component's scope. Matched
   on the lesson 3 page instead. */
:global(:where([data-page="lesson3"]) .drag-label) {
  display: inline-flex;
  align-items: center;
  justify-content: center;

  min-height: 48px;
  padding: var(--padding--md) var(--padding--lg);

  background: var(--bg--card);
  color: var(--text);

  border: var(--border--md);
  border-top: var(--border-width--lg--bold) solid var(--line--info);
  border-radius: var(--radius--sm);

  box-shadow: var(--shadow--soft);

  font-family: inherit;
  font-size: clamp(0.7rem, 1vw, 0.9rem);
  font-weight: var(--font-weight--bold);
  line-height: 1.25;
  text-align: center;

  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease,
    background 0.15s ease;
}

/* Zero specificity, so DragDrop's `.dd-ghost { animation: none }` still stops
   the drag ghost popping in. */
:global(:where([data-page="lesson3"] .drag-label)) {
  animation: var(--animation--pop-in);
}

.yeast-activity :deep(.drag-label:hover) {
  background: var(--bg--info);
  transform: translateY(-2px);
  box-shadow: var(--shadow--md);
}

.yeast-activity :deep(.drag-label:active) {
  transform: translateY(3px);
  box-shadow: none;
}

/* ---------- Drop zones ---------- */

.label-drop-zone {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 100%;
  min-height: 54px;
  padding: var(--padding--sm) var(--padding--md);
  box-sizing: border-box;

  background: rgba(255, 255, 255, 0.38);
  color: var(--text);

  border: var(--border-width--md) dashed var(--line);
  border-radius: 6px;

  font-size: clamp(0.7rem, 1vw, 0.9rem);
  font-weight: var(--font-weight--semibold);
  line-height: 1.25;

  text-transform: none;

  transition:
    background 0.16s ease,
    border-color 0.16s ease,
    transform 0.16s ease,
    box-shadow 0.16s ease;
}

/* ---------- Dependent-variable drop area ---------- */

/* .experiment-table: out-ranks the shared th padding in data-tables.css */
.experiment-table .drop-heading {
  padding: var(--padding--md) var(--padding--lg);
}

.dependent-heading .label-drop-zone {
  min-height: 48px;

  background: color-mix(in srgb, var(--bg--card) 35%, transparent);
  color: var(--text);

  border-color: var(--line);
}

/* ---------- Completion feedback ---------- */

.table-activity-feedback {
  margin-top: var(--margin--xl);
  padding: var(--padding--lg);
  text-align: center;
}

.table-activity-feedback :deep(strong) {
  margin-bottom: var(--space--xs);
  font-size: var(--font-size--base);
}

/* ---------- Responsive ---------- */
@media (max-width: 900px) {
  .labels-complete-after-container {
    flex-direction: column;
  }
  .yeast-activity {
    grid-template-columns: 1fr;
    grid-template-rows: none;
  }
  .yeast-label-bank,
  .yeast-table-card,
  .yeast-label-feedback {
    grid-column: 1;
    grid-row: auto;
  }
  .table-label-bank {
    padding: var(--padding--lg);
    gap: var(--space--sm);
    height: auto;
    flex-direction: row;
    flex-wrap: wrap;
  }
  .yeast-activity :deep(.drag-label) {
    padding: var(--padding--sm) var(--padding--md);
  }
}

/* ---------- Success ---------- */

.table-activity-feedback.feedback-success {
  background: var(--bg--success);
  border-color: var(--line--success);
}

.average-example-label {
  margin: 0 0 var(--margin--md);

  color: var(--text--accent);

  font-size: var(--font-size--xs);
  font-weight: var(--font-weight--bold);
  letter-spacing: var(--letter-spacing--sm);
  text-transform: uppercase;
}

.average-worked-example > :deep(p:not(.average-example-label)) {
  margin: 0 0 var(--margin--md);
}

.average-example-steps :deep(p) {
  margin: 0 0 var(--margin--md);
  line-height: 1.5;
}

.average-example-steps :deep(p:last-child) {
  margin-bottom: 0;
}

/* ---------- Upper-primary fraction notation ---------- */

.average-example-steps {
  display: flex;
  flex-direction: column;
  align-items: flex-start;

  gap: var(--space--lg);
}

.average-equation {
  display: flex;
  align-items: center;

  gap: var(--space--md);

  min-height: 54px;

  font-size: var(--font-size--base);
}

.average-equation-left {
  min-width: 92px;

  text-align: right;
}

.math-fraction {
  display: inline-flex;
  flex-direction: column;
  align-items: stretch;

  min-width: 220px;

  text-align: center;
  vertical-align: middle;
}

.math-numerator {
  padding: 0 var(--padding--md) var(--space--xs);

  border-bottom: var(--border--md);
}

.math-denominator {
  padding: var(--space--xs) var(--padding--md) 0;
}

.average-equation-result {
  font-size: var(--font-size--lg);
}

.average-equation-result :deep(strong) {
  padding: var(--padding--sm) var(--padding--md);

  background: var(--bg--success);

  border-radius: var(--radius--sm);
}

@media (max-width: 520px) {
  .average-equation {
    font-size: var(--font-size--base);
  }
  .average-equation-left {
    min-width: 72px;
  }
  .math-fraction {
    min-width: 180px;
  }
}
</style>
