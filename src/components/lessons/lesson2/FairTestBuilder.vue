<script setup>
/*
  Lesson 2 "build your fair test plan": pick what to change, measure and keep
  the same, and watch two experiments (A and B) update as a diagram and a
  blueprint.

    <FairTestBuilder />

  Every choice is a button (no dropdowns). Changing a variable shows an
  "Experiment A vs Experiment B" strip; ball material also asks which pair to
  compare. Choosing an outcome to measure offers only the methods that suit it.

  "Check my fair test plan" lists anything still missing (and keeps the list
  up to date after that). Complete once checked with nothing missing, which
  shows the end-of-lesson card. The choices are saved through <Activity :state>.
*/
import { computed, reactive, ref } from "vue";
import Activity from "@/components/activities/Activity.vue";
import Button from "@/components/ui/Button.vue";
import LessonEndCard from "@/components/content/LessonEndCard.vue";
import Card from "@/components/ui/Card.vue";
import FloatingTitleBox from "@/components/ui/FloatingTitleBox.vue";

const variableConfig = {
  size: {
    label: "Ball size",
    changeOptions: [
      {
        value: "small-large",
        label: "Small ball vs large ball",
        pair: ["small", "large"],
      },
    ],
    controlOptions: [
      { value: "large", label: "Large ball" },
      { value: "small", label: "Small ball" },
    ],
  },
  material: {
    label: "Ball material",
    changeOptions: [
      {
        value: "basketball-pingpong",
        label: "Rubber vs plastic",
        pair: ["basketball", "pingpong"],
      },
      {
        value: "basketball-tennis",
        label: "Rubber vs furry",
        pair: ["basketball", "tennis"],
      },
      {
        value: "tennis-pingpong",
        label: "Furry vs plastic",
        pair: ["tennis", "pingpong"],
      },
    ],
    controlOptions: [
      { value: "basketball", label: "Rubber" },
      { value: "pingpong", label: "Plastic" },
      { value: "tennis", label: "Furry" },
    ],
  },
  height: {
    label: "Drop height",
    changeOptions: [
      { value: "1-1.5", label: "1 m vs 1.5 m", pair: ["1", "1.5"] },
    ],
    controlOptions: [
      { value: "1", label: "1 m" },
      { value: "1.5", label: "1.5 m" },
    ],
  },
  firmness: {
    label: "Squashiness",
    changeOptions: [
      {
        value: "firm-soft",
        label: "Firm ball vs soft ball",
        pair: ["firm", "soft"],
      },
    ],
    controlOptions: [
      { value: "firm", label: "Firm ball" },
      { value: "soft", label: "Soft ball" },
    ],
  },
  surface: {
    label: "Bounce surface",
    changeOptions: [
      {
        value: "hard-soft",
        label: "Hard surface vs soft surface",
        pair: ["hard-surface", "soft-surface"],
      },
    ],
    controlOptions: [
      { value: "hard-surface", label: "Hard surface" },
      { value: "soft-surface", label: "Soft surface" },
    ],
  },
};

const measureOutcomes = [
  { value: "bounceHeight", label: "Bounce height" },
  { value: "bounceCount", label: "Number of bounces" },
  { value: "bounceTime", label: "Time spent bouncing" },
];
const measureTools = [
  { value: "measuringTape", label: "Use measuring tape" },
  { value: "ruler", label: "Use ruler" },
  { value: "stopwatch", label: "Use stopwatch" },
  { value: "count", label: "Count the bounces" },
  { value: "video", label: "Record a video" },
  { value: "estimate", label: "Estimate by eye" },
];

// Only the measuring methods that make sense for each outcome
const toolsByOutcome = {
  bounceHeight: ["measuringTape", "ruler", "video", "estimate"],
  bounceCount: ["count", "video"],
  bounceTime: ["stopwatch", "video"],
};
const toolChoicesFor = (outcome) =>
  measureTools.filter((tool) => toolsByOutcome[outcome]?.includes(tool.value));

const stages = [
  { id: "change", label: "1. Change" },
  { id: "measure", label: "2. Measure" },
  { id: "control", label: "3. Keep the same" },
];

const variables = Object.entries(variableConfig).map(([value, config]) => ({
  value,
  label: config.label,
}));

function initialControls() {
  return {
    size: "large",
    material: "basketball",
    height: "1.5",
    firmness: "firm",
    surface: "hard-surface",
  };
}

const state = reactive({
  stage: "change",
  changeVariable: null,
  changeSelections: {},
  measureOutcome: null,
  measureTool: null,
  selectedControlVariable: null,
  controls: initialControls(),
});
const checked = ref(false); // "Check" pressed at least once

// What <Activity> saves and restores (the refs themselves, so restoring works)
const saved = { plan: state, checked };

const getOptionLabel = (options, value) =>
  options.find((option) => option.value === value)?.label || "Not selected";

/* ---------- controls ---------- */

const changeConfig = computed(() =>
  state.changeVariable ? variableConfig[state.changeVariable] : null,
);
const changeSelected = computed(() =>
  changeConfig.value
    ? state.changeSelections[state.changeVariable] ||
      changeConfig.value.changeOptions[0].value
    : null,
);
const changeOption = computed(
  () =>
    changeConfig.value?.changeOptions.find(
      (option) => option.value === changeSelected.value,
    ) || changeConfig.value?.changeOptions[0],
);
// the two conditions shown in the "Experiment A vs Experiment B" strip
const comparison = computed(() =>
  changeOption.value
    ? changeOption.value.pair.map((value) =>
        getOptionLabel(changeConfig.value.controlOptions, value),
      )
    : [],
);

const outcomeLabel = computed(() =>
  getOptionLabel(measureOutcomes, state.measureOutcome),
);
const toolLabel = computed(() =>
  getOptionLabel(measureTools, state.measureTool),
);
const toolChoices = computed(() => toolChoicesFor(state.measureOutcome));

const controlConfig = computed(() =>
  state.selectedControlVariable &&
  state.selectedControlVariable !== state.changeVariable
    ? variableConfig[state.selectedControlVariable]
    : null,
);

function chooseChange(value) {
  state.changeVariable = value;
  state.selectedControlVariable = null;
  if (!state.changeSelections[value])
    state.changeSelections[value] =
      variableConfig[value].changeOptions[0].value;
}

function chooseMeasure(value) {
  if (state.measureOutcome === value) return;
  state.measureOutcome = value;
  state.measureTool = toolChoicesFor(value)[0].value;
}

/* ---------- diagram ---------- */

const experiments = computed(() => {
  const a = { ...state.controls };
  const b = { ...state.controls };
  if (changeOption.value) {
    a[state.changeVariable] = changeOption.value.pair[0];
    b[state.changeVariable] = changeOption.value.pair[1];
  }
  return { a, b };
});

function ballProps(values) {
  return {
    class: [values.material, { soft: values.firmness === "soft" }],
    style: {
      // large and small stay distinct without colliding on narrow screens
      "--size":
        values.size === "small"
          ? "clamp(44px, 7vw, 82px)"
          : "clamp(62px, 10vw, 120px)",
      top: values.height === "1" ? "47%" : "29%",
    },
  };
}

const surfaceLabel = (type) =>
  getOptionLabel(variableConfig.surface.controlOptions, type);

/* ---------- blueprint ---------- */

const blueprintChange = computed(() =>
  state.changeVariable
    ? `${changeConfig.value.label}: ${getOptionLabel(changeConfig.value.changeOptions, changeSelected.value)}`
    : "Not selected yet",
);
const blueprintMeasure = computed(() =>
  state.measureOutcome
    ? `${outcomeLabel.value}: ${toolLabel.value}`
    : "Not selected yet",
);
const blueprintControl = computed(() =>
  Object.keys(variableConfig)
    .filter((key) => key !== state.changeVariable)
    .map(
      (key) =>
        `${variableConfig[key].label}: ${getOptionLabel(variableConfig[key].controlOptions, state.controls[key])}`,
    )
    .join("; "),
);

/* ---------- check and reset ---------- */

const missing = computed(() => {
  const found = [];
  if (!state.changeVariable) found.push("a Change variable");
  if (!state.measureOutcome) found.push("a Measure outcome");
  if (!state.measureTool) found.push("a Measurement tool");
  if (!state.selectedControlVariable) found.push("a Control variable");
  return found;
});

const isComplete = computed(() => checked.value && missing.value.length === 0);

function check() {
  checked.value = true;
}

function reset() {
  state.stage = "change";
  state.changeVariable = null;
  state.changeSelections = {};
  state.measureOutcome = null;
  state.measureTool = null;
  state.selectedControlVariable = null;
  state.controls = initialControls();
  checked.value = false;
}

defineExpose({ reset, isComplete, checked });
</script>

<template>
  <Activity
    class="bk-area"
    :complete="isComplete"
    :state="saved"
    @reset="reset"
  >
    <div class="bk3-page">
      <nav class="bk3-progress" aria-label="Investigation sections">
        <button
          v-for="stage in stages"
          :key="stage.id"
          type="button"
          class="bk3-progress-step"
          :class="['stage-' + stage.id, { active: state.stage === stage.id }]"
          @click="state.stage = stage.id"
        >
          {{ stage.label }}
        </button>
      </nav>

      <Card
        tag="section"
        class="pdf-exclude"
        aria-label="Experiment choices"
        :background="{ color: 'bg--card' }"
        :border="{ radius: 'md' }"
        padding="lg"
        margin="0 0 lg"
      >
        <!-- 1. CHANGE -->
        <template v-if="state.stage === 'change'">
          <p class="control-instruction">What will you change?</p>
          <div class="choice-buttons">
            <Button
              v-for="item in variables"
              :key="item.value"
              class="choice-button"
              :class="{ selected: state.changeVariable === item.value }"
              :aria-pressed="state.changeVariable === item.value"
              @click="chooseChange(item.value)"
            >
              {{ item.label }}
            </Button>
          </div>

          <Card
            v-if="changeConfig"
            class="bk3-choice-panel"
            :background="{ color: 'bg--info' }"
            :border="{ radius: 'md' }"
            :shadow="{ size: 'none' }"
            padding="lg"
            margin="lg 0 0"
          >
            <p class="bk3-panel-heading">CHANGING · {{ changeConfig.label }}</p>
            <template v-if="changeConfig.changeOptions.length > 1">
              <p class="bk3-panel-prompt">Which pair will you compare?</p>
              <div class="choice-buttons">
                <Button
                  v-for="option in changeConfig.changeOptions"
                  :key="option.value"
                  class="choice-button"
                  :class="{ selected: changeSelected === option.value }"
                  :aria-pressed="changeSelected === option.value"
                  @click="
                    state.changeSelections[state.changeVariable] = option.value
                  "
                >
                  {{ option.label }}
                </Button>
              </div>
            </template>
            <div class="bk3-comparison" aria-label="Experiment comparison">
              <Card
                class="bk3-comparison-condition"
                :background="{ color: 'bg--surface' }"
                :border="{ radius: 'sm' }"
                :shadow="{ size: 'none' }"
                padding="md lg"
                margin="0"
              >
                <small>Experiment A</small><strong>{{ comparison[0] }}</strong>
              </Card>
              <span class="bk3-versus" aria-hidden="true">vs</span>
              <Card
                class="bk3-comparison-condition"
                :background="{ color: 'bg--surface' }"
                :border="{ radius: 'sm' }"
                :shadow="{ size: 'none' }"
                padding="md lg"
                margin="0"
              >
                <small>Experiment B</small><strong>{{ comparison[1] }}</strong>
              </Card>
            </div>
          </Card>
        </template>

        <!-- 2. MEASURE -->
        <template v-else-if="state.stage === 'measure'">
          <p class="control-instruction">What will you measure?</p>
          <div class="choice-buttons">
            <Button
              v-for="item in measureOutcomes"
              :key="item.value"
              class="choice-button"
              :class="{ selected: state.measureOutcome === item.value }"
              :aria-pressed="state.measureOutcome === item.value"
              @click="chooseMeasure(item.value)"
            >
              {{ item.label }}
            </Button>
          </div>

          <Card
            v-if="state.measureOutcome"
            class="bk3-choice-panel"
            :background="{ color: 'bg--info' }"
            :border="{ radius: 'md' }"
            :shadow="{ size: 'none' }"
            padding="lg"
            margin="lg 0 0"
          >
            <p class="bk3-panel-heading">MEASURING · {{ outcomeLabel }}</p>
            <p class="bk3-panel-prompt">
              How will you measure it? Choose a method:
            </p>
            <div class="choice-buttons">
              <Button
                v-for="tool in toolChoices"
                :key="tool.value"
                class="choice-button"
                :class="{ selected: state.measureTool === tool.value }"
                :aria-pressed="state.measureTool === tool.value"
                @click="state.measureTool = tool.value"
              >
                {{ tool.label }}
              </Button>
            </div>
          </Card>
        </template>

        <!-- 3. KEEP THE SAME -->
        <template v-else>
          <p class="control-instruction">What will you keep the same?</p>
          <div class="choice-buttons">
            <Button
              v-for="item in variables"
              :key="item.value"
              class="choice-button"
              :class="{
                selected: state.selectedControlVariable === item.value,
              }"
              :aria-pressed="state.selectedControlVariable === item.value"
              :disabled="state.changeVariable === item.value"
              @click="state.selectedControlVariable = item.value"
            >
              {{ item.label }}
            </Button>
          </div>
          <p v-if="state.changeVariable" class="bk3-hint">
            {{ changeConfig.label }} is being changed, so it cannot be a shared
            setting.
          </p>

          <Card
            v-if="controlConfig"
            class="bk3-choice-panel"
            :background="{ color: 'bg--info' }"
            :border="{ radius: 'md' }"
            :shadow="{ size: 'none' }"
            padding="lg"
            margin="lg 0 0"
          >
            <p class="bk3-panel-heading">
              KEEP THE SAME · {{ controlConfig.label }}
            </p>
            <p class="bk3-panel-prompt">Both experiments will use:</p>
            <div class="choice-buttons">
              <Button
                v-for="option in controlConfig.controlOptions"
                :key="option.value"
                class="choice-button"
                :class="{
                  selected:
                    state.controls[state.selectedControlVariable] ===
                    option.value,
                }"
                :aria-pressed="
                  state.controls[state.selectedControlVariable] === option.value
                "
                @click="
                  state.controls[state.selectedControlVariable] = option.value
                "
              >
                {{ option.label }}
              </Button>
            </div>
          </Card>
          <p v-else class="control-editor-empty">
            Choose a setting to review what both experiments will share.
          </p>
        </template>
      </Card>

      <Card
        tag="section"
        class="bk3-main-card"
        :border="{ radius: 'md' }"
        padding="lg"
        margin="0"
      >
        <div class="bk3-canvas" aria-label="Visual experiment builder">
          <div class="ruler" aria-hidden="true">
            <span class="ruler-caption">Drop height</span>
          </div>
          <div class="lane-label a">Experiment A</div>
          <div class="lane-label b">Experiment B</div>
          <div class="drop-line a"></div>
          <div class="drop-line b"></div>
          <div
            id="ballA"
            class="ball a"
            v-bind="ballProps(experiments.a)"
          ></div>
          <div
            id="ballB"
            class="ball b"
            v-bind="ballProps(experiments.b)"
          ></div>
          <div id="surfaceA" class="surface a" :class="experiments.a.surface">
            <span>{{ surfaceLabel(experiments.a.surface) }}</span>
          </div>
          <div id="surfaceB" class="surface b" :class="experiments.b.surface">
            <span>{{ surfaceLabel(experiments.b.surface) }}</span>
          </div>
        </div>
      </Card>

      <Card
        tag="section"
        class="bk3-blueprint"
        :border="{ radius: 'md' }"
        padding="lg"
        margin="lg 0 0"
      >
        <h2>Fair test experiment design</h2>
        <div class="blueprint-grid">
          <Card
            tag="article"
            class="blueprint-card independent-card"
            :background="{ color: 'bg--surface' }"
            :border="{ radius: 'sm' }"
            :shadow="{ size: 'sm' }"
            padding="md"
            margin="0"
          >
            <strong>Change</strong><span>{{ blueprintChange }}</span>
          </Card>
          <Card
            tag="article"
            class="blueprint-card dependent-card"
            :background="{ color: 'bg--surface' }"
            :border="{ radius: 'sm' }"
            :shadow="{ size: 'sm' }"
            padding="md"
            margin="0"
          >
            <strong>Measure</strong><span>{{ blueprintMeasure }}</span>
          </Card>
          <Card
            tag="article"
            class="blueprint-card control-card"
            :background="{ color: 'bg--surface' }"
            :border="{ radius: 'sm' }"
            :shadow="{ size: 'sm' }"
            padding="md"
            margin="0"
          >
            <strong>Keep the same</strong><span>{{ blueprintControl }}</span>
          </Card>
        </div>

        <FloatingTitleBox
          v-if="!isComplete && checked"
          class="blueprint-message blueprint-warning"
          title="You still need to select"
          color="danger"
          title-color="text--on-accent"
        >
          <ul>
            <li v-for="item in missing" :key="item">{{ item }}</li>
          </ul>
        </FloatingTitleBox>

        <div class="bk3-actions">
          <Button is-reset @click="reset" />
          <Button v-if="!isComplete" class="primary" @click="check">
            Check my fair test plan
          </Button>
        </div>
      </Card>
    </div>
  </Activity>
</template>

<style scoped>
/* Scoped: the plain p / h2 rules below only touch this builder. */
.bk-area {
  margin-bottom: var(--margin--md);
}

.bk3-page {
  width: min(1440px, calc(100% - 32px));
  margin: var(--margin--xl) auto;
}

h2,
p {
  margin: 0;
}
h2 {
  font-size: var(--font-size--lg);
}

/* ---------- stage tabs ---------- */

.bk3-progress {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space--md);
  margin-bottom: var(--margin--md);
}
.bk3-progress-step {
  padding: var(--padding--md) var(--padding--lg);
  border: var(--border--md);
  border-radius: var(--radius--sm);
  background: var(--bg--surface);
  color: var(--text);
  font: inherit;
  font-weight: var(--font-weight--bold);
  text-align: center;
  cursor: pointer;
  box-shadow: var(--shadow--sm);
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease,
    background 0.15s ease;
}
.bk3-progress-step:not(.active):hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow--md);
}
.bk3-progress-step.active {
  color: var(--text--on-accent);
  background: var(--bg--accent--strong);
  border-color: var(--line--accent);
  box-shadow: none;
  transform: translateY(2px);
}
.bk3-progress-step.stage-change {
  border-top: var(--border-width--lg--bold) solid var(--line--highlight);
}
.bk3-progress-step.stage-measure {
  border-top: var(--border-width--lg--bold) solid var(--line--accent);
}
.bk3-progress-step.stage-control {
  border-top: var(--border-width--lg--bold) solid var(--line--success);
}
.bk3-progress-step.active.stage-change {
  background: var(--bg--highlight);
  border-color: var(--line);
  color: var(--text);
}
.bk3-progress-step.active.stage-control {
  background: var(--bg--success);
  border-color: var(--line);
  color: var(--text);
}

/* ---------- choices ---------- */

.control-instruction {
  margin: 0 0 var(--margin--md);
  font-weight: var(--font-weight--bold);
}
.choice-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space--sm);
}
.choice-button {
  --ui-padding: var(--padding--sm) var(--padding--md);
  --ui-bg: var(--bg--surface);
  --ui-color: var(--text);
  --ui-radius: var(--radius--sm);
  --ui-font-weight: var(--font-weight--bold);

  --button-bg-hover: var(--bg--accent);
  --button-color-hover: var(--text);
  --button-translate-hover: -2px;

  --button-bg-active: var(--bg--accent--strong);
  --button-color-active: var(--text--on-accent);
  --button-border-color-active: var(--line--accent);
  --button-translate-active: 4px;

  min-height: 42px;
}

/* Always-visible choices instead of dropdown menus */
.bk3-choice-panel {
  display: grid;
  gap: var(--space--md);
}
.bk3-panel-heading {
  color: var(--text--accent);
  font-size: var(--font-size--xs);
  font-weight: var(--font-weight--bold);
  letter-spacing: var(--letter-spacing--sm);
  text-transform: uppercase;
}
.bk3-panel-prompt {
  font-weight: var(--font-weight--bold);
}

.bk3-comparison {
  display: flex;
  align-items: center;
  gap: var(--space--md);
}
.bk3-comparison-condition {
  display: grid;
  flex: 1;
  min-width: 0;
  gap: var(--space--xs);
  text-align: center;
}
.bk3-comparison-condition small {
  color: var(--text--muted);
  font-size: var(--font-size--xs);
  font-weight: var(--font-weight--semibold);
}
.bk3-comparison-condition strong {
  font-size: var(--font-size--base);
}
.bk3-versus {
  flex: 0 0 auto;
  color: var(--text--accent);
  font-weight: var(--font-weight--extrabold);
}

.bk3-hint,
.control-editor-empty {
  margin-top: var(--margin--md);
  color: var(--text--muted);
  font-size: var(--font-size--sm);
  line-height: 1.5;
}

/* ---------- diagram ---------- */

.bk3-main-card,
.bk3-blueprint {
  background: linear-gradient(to bottom, var(--bg--surface), var(--bg--info));
}

.bk3-canvas {
  position: relative;
  min-height: 480px;
  overflow: hidden;
  border: var(--border--md);
  border-radius: var(--radius--md);
  background: linear-gradient(to bottom, #fffdf4 0 88%, #eee7d6 88% 100%);
}

/* The drop-height guide (never a measuring tool) */
.ruler {
  position: absolute;
  left: 4.5%;
  top: 8%;
  width: 78px;
  height: 70%;
  background: var(--bg--highlight);
  border: var(--border--xl);
  border-radius: var(--radius--sm);
}
.ruler::before,
.ruler::after {
  position: absolute;
  left: 88px;
  width: 72px;
  padding-top: var(--padding--sm);
  border-top: var(--border-width--lg) solid var(--line--accent);
  color: var(--text--accent);
  font-size: var(--font-size--base);
  font-weight: var(--font-weight--bold);
}
/* below the bottom of a ball dropped from 1.5 m (top: 29%) */
.ruler::before {
  content: "1.5 m";
  top: 43%;
}
/* below the bottom of a ball dropped from 1 m (top: 47%) */
.ruler::after {
  content: "1 m";
  top: 69%;
}
.ruler-caption {
  position: absolute;
  top: -27px;
  left: -8px;
  color: var(--text);
  font-size: var(--font-size--xs);
  font-weight: var(--font-weight--bold);
  white-space: nowrap;
}

.lane-label {
  position: absolute;
  top: 18px;
  transform: translateX(-50%);
  padding: var(--padding--sm) var(--padding--md);
  background: var(--bg--surface);
  border: var(--border--md);
  border-radius: var(--radius--pill);
  font-weight: var(--font-weight--bold);
}
.drop-line {
  position: absolute;
  top: 17%;
  bottom: 18%;
  border-left: var(--border-width--lg) dashed #888;
  opacity: 0.65;
}
.lane-label.a,
.drop-line.a,
.ball.a {
  left: 43%;
}
.lane-label.b,
.drop-line.b,
.ball.b {
  left: 72%;
}

.ball {
  --size: 110px;
  position: absolute;
  top: 20%;
  z-index: 3;
  width: var(--size);
  height: var(--size);
  transform: translate(-50%, -50%);
  border: var(--border--xl);
  border-radius: var(--radius--round);
  box-shadow: 0 8px 0 rgba(48, 51, 47, 0.14);
  transition:
    width 0.25s,
    height 0.25s,
    top 0.25s,
    background 0.25s,
    border-radius 0.25s,
    transform 0.25s;
}
.ball.basketball {
  background:
    linear-gradient(
      -70deg,
      transparent 48%,
      var(--charcoal) 52.5% 53.5%,
      transparent 50%
    ),
    radial-gradient(
      circle at 2% 160%,
      transparent 56%,
      var(--charcoal) 57% 58%,
      transparent 60%
    ),
    radial-gradient(
      circle at 88% -60%,
      transparent 56%,
      var(--charcoal) 57% 58%,
      transparent 60%
    ),
    linear-gradient(
      20deg,
      transparent 46%,
      var(--charcoal) 49.5% 51.5%,
      transparent 50%
    ),
    #e88d25;
}
.ball.tennis {
  background:
    radial-gradient(
      circle at 50% -5%,
      transparent 54%,
      #fff 55% 59%,
      transparent 60%
    ),
    radial-gradient(
      circle at 50% 105%,
      transparent 54%,
      #fff 55% 59%,
      transparent 60%
    ),
    #cbe934;
}
.ball.pingpong {
  background: radial-gradient(circle at 32% 28%, #fff 0 12%, #f2f2f2 13% 100%);
}
.ball.soft {
  border-radius: 48% 52% 45% 55% / 56% 44% 58% 42%;
  transform: translate(-50%, -50%) scaleY(0.82);
}

.surface {
  position: absolute;
  bottom: 8%;
  display: grid;
  place-items: center;
  width: 28%;
  height: 58px;
  border: var(--border--xl);
  border-radius: var(--radius--sm) var(--radius--sm) 4px 4px;
  font-weight: var(--font-weight--bold);
  transition: background 0.25s;
}
.surface.a {
  left: 29%;
}
.surface.b {
  left: 58%;
}
.surface.hard-surface {
  background: repeating-linear-gradient(
    90deg,
    #d5a56e 0 42px,
    #c08d55 42px 45px
  );
}
.surface.soft-surface {
  background: repeating-linear-gradient(0deg, #ded7ff 0 7px, #c7b9fa 7px 10px);
}

/* ---------- blueprint ---------- */

.blueprint-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space--md);
  margin-top: var(--margin--md);
}
.blueprint-card {
  min-height: 108px;
}
.blueprint-card strong {
  display: block;
  margin-bottom: var(--margin--sm);
}
.independent-card {
  border-top: var(--border-width--xl) solid var(--line--highlight);
}
.dependent-card {
  border-top: var(--border-width--xl) solid var(--line--accent);
}
.control-card {
  border-top: var(--border-width--xl) solid var(--line--success);
}

.blueprint-message {
  margin-top: var(--margin--xl);
  font-weight: var(--font-weight--extrabold);
}
/* FloatingTitleBox is a white card; the warning keeps its soft danger fill. */
.blueprint-warning {
  background: var(--bg--danger);
}

.bk3-actions {
  display: flex;
  justify-content: space-between;
  gap: var(--space--md);
  margin-top: var(--margin--lg);
}
.bk3-actions .primary {
  --ui-bg: var(--bg--accent--strong);
  --ui-color: var(--text--on-accent);
  margin-left: auto;
}

/* ---------- Save my work (PDF): blueprint cards in one row ---------- */
.pdf-export .blueprint-grid {
  grid-template-columns: repeat(3, 1fr);
}

.pdf-export .bk3-page {
  width: 95%;
}

/* ---------- smaller screens ---------- */

@media (max-width: 760px) {
  .bk3-page {
    width: min(100% - 18px, 1440px);
  }
  .bk3-progress,
  .blueprint-grid {
    grid-template-columns: 1fr;
  }

  /* compact drop-height guide, with room for it on the left */
  .bk3-canvas {
    min-height: 410px;
  }
  .ruler {
    left: 1%;
    top: 9%;
    width: 27px;
    border-width: var(--border-width--md);
  }
  .ruler::before,
  .ruler::after {
    left: 27px;
    width: 30px;
    padding-top: var(--space--xs);
    border-top-width: var(--border-width--md);
    font-size: var(--font-size--2xs);
  }
  .ruler-caption {
    left: 0;
    font-size: var(--font-size--2xs);
  }
  .lane-label {
    top: 15px;
    padding: var(--space--xs) var(--padding--sm);
    font-size: var(--font-size--2xs);
    white-space: nowrap;
  }
  .lane-label.a,
  .drop-line.a,
  .ball.a {
    left: 43%;
  }
  .lane-label.b,
  .drop-line.b,
  .ball.b {
    left: 78%;
  }
  .surface {
    height: 49px;
    border-width: var(--border-width--lg);
    font-size: var(--font-size--2xs);
    line-height: 1.25;
    text-align: center;
  }
  .surface.a {
    left: 29%;
  }
  .surface.b {
    left: 64%;
  }
}

@media (max-width: 460px) {
  .bk3-comparison {
    gap: var(--space--sm);
  }
  .bk3-comparison-condition {
    padding: var(--padding--sm);
  }
  .bk3-comparison-condition small {
    font-size: var(--font-size--2xs);
    white-space: nowrap;
  }
  .bk3-comparison-condition strong {
    font-size: var(--font-size--sm);
  }
  .bk3-choice-panel {
    padding: var(--padding--md);
  }
}
</style>
