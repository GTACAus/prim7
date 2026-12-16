<script setup>
/*
  ==================================================
  PLANT EXPERIMENT PLANNER (fair test builder)
  CHANGE one thing -> MEASURE a result -> KEEP everything else the same.

    <PlantPlanner @change="plan = $event" @edited="clearWriting" />

  @change gets the current plan whenever it changes (including after a
  restore):
    { mode, changeKey, comparisonId, comparisonA, comparisonB,
      measureKeys, changeKeys }
  @edited fires only when the STUDENT changes what is changed / measured
  (or resets), so the page can clear a question written for the old plan.

  Plant A and Plant B are built from ONE shared set of controls, so a second
  variable can never change by accident.

  Complete once the plan has been checked with something to change and
  something to measure. Progress is saved through <Activity :state>.
  ==================================================
*/
import { computed, nextTick, ref, watch } from "vue";
import Activity from "@/components/activities/Activity.vue";
import Button from "@/components/ui/Button.vue";
import NumberBadge from "@/components/ui/NumberBadge.vue";
import Card from "@/components/ui/Card.vue";
import Callout from "@/components/ui/Callout.vue";
import Grid from "@/components/layout/Grid.vue";
import PlantScene from "./PlantScene.vue";
import { openImage } from "@/composables/useModal.js";
import {
  GROWING_MODES,
  MEASUREMENTS,
  STARTING_CONTROLS,
  STEPS,
  VARIABLES,
  VISUAL_ASSETS,
  labelFor,
  variablesFor,
} from "./plantData.js";

const emit = defineEmits(["change", "edited"]);

// Saved progress
const mode = ref("classroom");
const step = ref("change");
const changeVariable = ref("");
const comparisonId = ref("");
const selectedMeasures = ref([]);
const measureFocus = ref("");
const controls = ref({ ...STARTING_CONTROLS });
const checked = ref(false);
const state = {
  mode,
  step,
  changeVariable,
  comparisonId,
  selectedMeasures,
  measureFocus,
  controls,
  checked,
};

/* ---------- Derived plan ---------- */
const availableKeys = computed(() => variablesFor(mode.value));
const controlKeys = computed(() =>
  availableKeys.value.filter((key) => key !== changeVariable.value),
);

const comparison = computed(() => {
  const variable = VARIABLES[changeVariable.value];
  if (!variable) return null;
  return (
    variable.comparisons.find((item) => item.id === comparisonId.value) ||
    variable.comparisons[0]
  );
});

const setups = computed(() => {
  const a = { ...controls.value };
  const b = { ...controls.value };
  if (comparison.value) {
    a[changeVariable.value] = comparison.value.a;
    b[changeVariable.value] = comparison.value.b;
  }
  // Tiny Farms always uses grow lamps (only the colour can change)
  if (mode.value === "tinyFarms") a.lightExposure = b.lightExposure = "lamp";
  return { A: a, B: b };
});

const missing = computed(() => {
  const list = [];
  if (!changeVariable.value) list.push("choose one thing to change (Step 1)");
  if (!selectedMeasures.value.length)
    list.push("choose at least one thing to measure (Step 2)");
  return list;
});
const isComplete = computed(() => checked.value && !missing.value.length);

const plan = computed(() => ({
  mode: mode.value,
  changeKey: changeVariable.value,
  comparisonId: comparison.value?.id || "",
  comparisonA: comparison.value
    ? labelFor(changeVariable.value, comparison.value.a)
    : "",
  comparisonB: comparison.value
    ? labelFor(changeVariable.value, comparison.value.b)
    : "",
  measureKeys: [...selectedMeasures.value],
  changeKeys: availableKeys.value,
}));
watch(plan, (value) => emit("change", value), { immediate: true });

/* ---------- Student actions ---------- */
const signature = () =>
  [
    mode.value,
    changeVariable.value,
    comparison.value?.id,
    ...selectedMeasures.value,
  ].join("|");

// Run a change; un-check the plan, and tell the page if the plan itself moved.
function edit(action) {
  const before = signature();
  action();
  checked.value = false;
  if (signature() !== before) emit("edited");
}

function chooseMode(value) {
  if (value === mode.value) return;
  edit(() => {
    mode.value = value;
    if (!availableKeys.value.includes(changeVariable.value)) {
      changeVariable.value = "";
      comparisonId.value = "";
    }
  });
}

function chooseChange(key) {
  edit(() => {
    changeVariable.value = key;
    comparisonId.value = VARIABLES[key].comparisons[0].id;
  });
}

// Watering frequency: Plant A and B are picked separately, never the same.
function chooseFrequency(letter, value) {
  const current = comparison.value;
  const a = letter === "A" ? value : current.a;
  const b = letter === "B" ? value : current.b;
  if (a === b) return;
  edit(() => (comparisonId.value = `${a}-${b}`));
}

function toggleMeasure(key) {
  edit(() => {
    const already = selectedMeasures.value.includes(key);
    selectedMeasures.value = already
      ? selectedMeasures.value.filter((chosen) => chosen !== key)
      : [...selectedMeasures.value, key];
    if (!already) measureFocus.value = key;
    else if (measureFocus.value === key)
      measureFocus.value = selectedMeasures.value.at(-1) || "";
  });
}

function setControl(key, value) {
  edit(() => (controls.value = { ...controls.value, [key]: value }));
}

const feedback = ref(null);
async function checkPlan() {
  checked.value = true;
  await nextTick();
  feedback.value?.$el?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function reset() {
  mode.value = "classroom";
  step.value = "change";
  changeVariable.value = "";
  comparisonId.value = "";
  selectedMeasures.value = [];
  measureFocus.value = "";
  controls.value = { ...STARTING_CONTROLS };
  checked.value = false;
}

function resetPlan() {
  reset();
  emit("edited");
}

/* ---------- Measure step: one "how to measure" guide ---------- */
const focusedMeasure = computed(() =>
  selectedMeasures.value.includes(measureFocus.value)
    ? measureFocus.value
    : selectedMeasures.value.at(-1) || "",
);
const focusedImage = computed(
  () => VISUAL_ASSETS.measureReferences[focusedMeasure.value] || "",
);

// Enlarged measuring guide belongs to this activity, so its size can be
// changed without affecting the shared site's image modal.
const measureDialog = ref(null);
function showMeasureGuide() {
  if (focusedImage.value && !measureDialog.value?.open) {
    measureDialog.value?.showModal();
  }
}
function closeMeasureGuide() {
  measureDialog.value?.close();
}

/* ---------- Plan summary ---------- */
const measureSummary = computed(() => {
  const chosen = Object.keys(MEASUREMENTS)
    .filter((key) => selectedMeasures.value.includes(key))
    .map((key) => MEASUREMENTS[key].label);
  return chosen.length ? chosen.join(", ") : "Choose what you will measure.";
});
const modeLabel = computed(
  () => GROWING_MODES.find((item) => item.value === mode.value)?.label,
);

defineExpose({ reset, isComplete });
</script>

<template>
  <Activity
    class="pk"
    :class="`pk--${step}`"
    :complete="isComplete"
    :state="state"
    @reset="reset"
  >
    <!-- Growing equipment first: it decides which variables are offered -->
    <div class="pk-growing-setup">
      <strong>Growing setup</strong>
      <Grid
        :cols="2"
        gap="sm"
        class="pk-switch"
        role="group"
        aria-label="Where will you grow the plants?"
      >
        <Button
          v-for="item in GROWING_MODES"
          :key="item.value"
          class="pk-switch-choice"
          :class="{ selected: mode === item.value }"
          :aria-pressed="mode === item.value"
          @click="chooseMode(item.value)"
        >
          {{ item.label }}
        </Button>
      </Grid>
    </div>

    <nav class="pk-steps" aria-label="Experiment planning steps">
      <Button
        v-for="s in STEPS"
        :key="s.key"
        class="pk-step"
        :class="[`pk-step--${s.key}`, { selected: step === s.key }]"
        :aria-current="step === s.key ? 'step' : undefined"
        @click="step = s.key"
      >
        <NumberBadge
          class="pk-step-number"
          :background="{ color: 'bg--surface' }"
          :border="{ radius: 'sm' }"
          :text="{ weight: 'extrabold' }"
          >{{ s.number }}</NumberBadge
        >
        <span
          ><strong>{{ s.title }}</strong
          ><small>{{ s.subtitle }}</small></span
        >
      </Button>
    </nav>

    <!-- Full-width controls: one clear task at a time, no wasted sidebar. -->
    <div class="pk-workspace">
      <Card
        tag="section"
        class="pk-card pk-editor"
        :background="{ color: 'bg--card' }"
        :border="{ width: 'lg' }"
        aria-labelledby="pk-editor-heading"
        margin="0"
      >
        <div class="pk-editor-head">
          <p class="pk-kicker">
            Step {{ STEPS.findIndex((s) => s.key === step) + 1 }} of 3
          </p>
          <h3 id="pk-editor-heading">
            {{
              step === "change"
                ? "What will you change?"
                : step === "measure"
                  ? "What will you measure?"
                  : "Keep the same"
            }}
          </h3>
          <p v-if="step === 'measure'" class="pk-help">
            Choose one or more. Select again to remove.
          </p>
        </div>

        <!-- CHANGE: use the available width rather than a tall 2-column menu. -->
        <template v-if="step === 'change'">
          <div
            class="pk-options"
            role="group"
            aria-label="Choose one variable to change"
          >
            <Button
              v-for="key in availableKeys"
              :key="key"
              class="pk-option"
              :class="{ selected: changeVariable === key }"
              :aria-pressed="changeVariable === key"
              @click="chooseChange(key)"
            >
              {{ VARIABLES[key].label }}
            </Button>
          </div>
          <div
            v-if="comparison"
            class="pk-change-summary"
            aria-label="Current comparison"
          >
            <span class="pk-change-summary-title"
              >Comparing {{ VARIABLES[changeVariable].label }}</span
            >
            <div class="pk-change-summary-pair">
              <template v-for="(letter, i) in ['A', 'B']" :key="letter">
                <span v-if="i" class="pk-change-summary-vs">vs</span>
                <label
                  v-if="VARIABLES[changeVariable].pickEachPlant"
                  class="pk-change-summary-value pk-frequency-field"
                >
                  <span>Plant {{ letter }}</span>
                  <select
                    :value="letter === 'A' ? comparison.a : comparison.b"
                    :aria-label="`How often to water Plant ${letter}`"
                    @change="chooseFrequency(letter, $event.target.value)"
                  >
                    <option
                      v-for="option in VARIABLES[changeVariable].options"
                      :key="option.value"
                      :value="option.value"
                      :disabled="
                        option.value ===
                        (letter === 'A' ? comparison.b : comparison.a)
                      "
                    >
                      {{ option.value }}x/week
                    </option>
                  </select>
                </label>
                <strong v-else class="pk-change-summary-value">
                  <small>Plant {{ letter }}</small>
                  {{ letter === "A" ? plan.comparisonA : plan.comparisonB }}
                </strong>
              </template>
            </div>
          </div>
        </template>

        <!-- MEASURE: multi-select and one contextual guide, as before. -->
        <template v-else-if="step === 'measure'">
          <div
            class="pk-measure-buttons"
            role="group"
            aria-label="Measurements for both plants"
          >
            <Button
              v-for="(item, key) in MEASUREMENTS"
              :key="key"
              class="pk-measure-btn"
              :class="{ selected: selectedMeasures.includes(key) }"
              :aria-pressed="selectedMeasures.includes(key)"
              @click="toggleMeasure(key)"
              >{{ item.label }}</Button
            >
          </div>
          <section
            v-if="focusedMeasure"
            class="pk-measure-preview"
            aria-label="Measuring guide"
            aria-live="polite"
          >
            <div class="pk-measure-preview-copy">
              <strong
                >How to measure:
                {{ MEASUREMENTS[focusedMeasure].label }}</strong
              >
              <p>{{ MEASUREMENTS[focusedMeasure].how }}</p>
            </div>
            <button
              v-if="focusedImage"
              type="button"
              class="pk-measure-preview-image"
              :aria-label="`Enlarge ${MEASUREMENTS[focusedMeasure].label} measuring illustration`"
              @click="showMeasureGuide"
            >
              <img
                class="pk-measure-thumb"
                :src="focusedImage"
                :alt="`Measuring illustration for ${MEASUREMENTS[focusedMeasure].label}`"
                loading="lazy"
              />
              <span>View larger</span>
            </button>
          </section>
        </template>

        <!-- KEEP THE SAME: compact grid of shared controls, not a tall sidebar. -->
        <template v-else>
          <p class="pk-control-note">
            These settings apply to both plants. The variable you chose to
            change is left out of this list.
          </p>
          <div class="pk-control-list">
            <div v-for="key in controlKeys" :key="key" class="pk-control-row">
              <label :for="`pk-control-${key}`">{{
                VARIABLES[key].label
              }}</label>
              <select
                :id="`pk-control-${key}`"
                :value="controls[key]"
                @change="setControl(key, $event.target.value)"
              >
                <option
                  v-for="option in VARIABLES[key].options"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </option>
              </select>
            </div>
          </div>
        </template>
      </Card>

      <!-- LARGE SIDE-BY-SIDE SCENES with material illustrations attached
           to their own plant. No separate Materials & care panel. -->
      <Card
        tag="section"
        class="pk-card pk-experiments"
        :background="{ color: 'bg--card' }"
        :border="{ width: 'lg' }"
        aria-label="Your plants"
        margin="0"
      >
        <div class="pk-card-heading">
          <div>
            <h3>Your plants</h3>
            <p class="pk-scene-intro">
              The illustrations show the setup, not the results.
            </p>
          </div>
          <Button
            is-reset
            :border="{ width: 'sm', color: 'text' }"
            class="pk-text-button"
            @click="resetPlan"
          />
        </div>
        <div class="pk-scene-grid" aria-live="polite">
          <Card
            tag="article"
            v-for="(values, letter) in setups"
            :key="letter"
            class="pk-scene-card"
            :background="{ color: 'bg--surface' }"
            :border="{ width: 'lg', radius: 'md' }"
            :shadow="{ size: 'sm' }"
            :accent="{
              color: letter === 'A' ? 'line--danger' : 'line--accent',
              top: 'lg',
            }"
            padding="0"
            margin="0"
          >
            <div class="pk-scene-card-heading">
              <strong class="pk-plant-name">Plant {{ letter }}</strong>
              <span class="pk-scene-difference">
                <template v-if="changeVariable">
                  {{ VARIABLES[changeVariable].label }}:
                  {{ labelFor(changeVariable, values[changeVariable]) }}
                </template>
                <template v-else>Same settings</template>
              </span>
            </div>
            <!-- All classroom materials now live in PlantScene itself:
                 window/cupboard on the left, plant + spoons in the middle,
                 calendar/soil/fertiliser on the right. No overlay/ribbon. -->
            <div
              class="pk-scene-stage"
              :class="{ 'pk-scene-stage--classroom': mode === 'classroom' }"
            >
              <PlantScene
                :letter="letter"
                :mode="mode"
                :values="values"
                :wall-layout="mode === 'classroom'"
              />
            </div>
            <p v-if="mode !== 'classroom'" class="pk-scene-tiny-note">
              {{ labelFor("lightColour", values.lightColour) }} ·
              {{ labelFor("nutrientLevel", values.nutrientLevel) }}
            </p>
          </Card>
        </div>
      </Card>
    </div>

    <!-- THE definitive A/B record: permanently visible, no accordion or
         repeated summary cards. Changed variable highlighted in yellow. -->
    <Card
      tag="section"
      class="pk-card pk-plan"
      :background="{ color: 'bg--card' }"
      :border="{ width: 'lg' }"
      aria-label="Your plan"
      margin="0"
    >
      <div class="pk-plan-heading">
        <h3>Your plan</h3>
        <p>
          The highlighted row shows what you are changing. Every other setting
          stays the same for both plants.
        </p>
      </div>
      <div class="pk-table-scroll">
        <table class="pk-settings-table">
          <thead>
            <tr>
              <th scope="col">Setting</th>
              <th scope="col">Plant A</th>
              <th scope="col">Plant B</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Growing setup</th>
              <td>{{ modeLabel }}</td>
              <td>{{ modeLabel }}</td>
            </tr>
            <tr v-if="mode === 'tinyFarms'">
              <th scope="row">Light source</th>
              <td>Grow lamp</td>
              <td>Grow lamp</td>
            </tr>
            <tr
              v-for="key in availableKeys"
              :key="key"
              :class="{ 'pk-table-changed': key === changeVariable }"
            >
              <th scope="row">
                {{ VARIABLES[key].label
                }}{{ key === changeVariable ? " (changing)" : "" }}
              </th>
              <td>{{ labelFor(key, setups.A[key]) }}</td>
              <td>{{ labelFor(key, setups.B[key]) }}</td>
            </tr>
            <tr class="pk-table-measures">
              <th scope="row">What to measure</th>
              <td colspan="2">
                {{ measureSummary }}
                <span v-if="selectedMeasures.length">(for both plants)</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="pk-check-row">
        <Button class="pk-check-button" @click="checkPlan">Check plan</Button>
        <Callout
          v-if="checked"
          ref="feedback"
          class="pk-feedback"
          :background="{ color: missing.length ? 'bg--danger' : 'bg--success' }"
          :border="{ width: 'md', radius: 'sm' }"
          :shadow="{ size: 'none' }"
          padding="md lg"
          margin="0"
          role="status"
          aria-live="polite"
        >
          {{
            missing.length
              ? `Almost there! Please ${missing.join("; ")}.`
              : "Your fair test plan is ready."
          }}
        </Callout>
      </div>
    </Card>

    <!-- A local, large version of the measuring guide. Native dialog
         supports Escape and keeps the shared site modal unchanged. -->
    <dialog
      ref="measureDialog"
      class="pk-measure-dialog"
      aria-label="Enlarged measuring guide"
    >
      <div class="pk-measure-dialog-top">
        <h3 v-if="focusedMeasure">{{ MEASUREMENTS[focusedMeasure].label }}</h3>
        <button
          type="button"
          class="pk-dialog-close"
          @click="closeMeasureGuide"
        >
          Close ×
        </button>
      </div>
      <img
        v-if="focusedImage"
        :src="focusedImage"
        :alt="`How to measure ${MEASUREMENTS[focusedMeasure]?.label || 'plant growth'}`"
      />
      <p v-if="focusedMeasure">{{ MEASUREMENTS[focusedMeasure].how }}</p>
    </dialog>
  </Activity>
</template>

<style scoped>
/* Change / Measure / Keep the same each have an accent colour */
.pk {
  --pk-accent: var(--yellow);
  --pk-soft: var(--yellow--soft);
  color: var(--text);
  line-height: 1.5;
}
.pk--measure {
  --pk-accent: var(--purple);
  --pk-soft: var(--purple--soft);
}
.pk--control {
  --pk-accent: var(--green);
  --pk-soft: var(--green--soft);
}

.pk button,
.pk select {
  font-family: inherit;
}
.pk button {
  cursor: pointer;
}
.pk :is(button, select, summary):focus-visible {
  outline: 3px solid var(--line--accent);
  outline-offset: 3px;
}

/* ---------- Growing setup ---------- */
.pk-growing-setup {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space--lg);
  margin: 0 0 var(--margin--xl);
  padding: var(--padding--lg);
  background: var(--bg--info);
  border: var(--border--md);
  border-radius: var(--radius--md);
  box-shadow: var(--shadow--sm);
}
.pk-switch {
  padding: var(--space--xs);
  background: var(--bg--surface);
  border: var(--border--md);
  border-radius: var(--radius--sm);
}
.pk-switch-choice {
  /* fill the grid cell and centre the label both ways */
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  margin: 0;
  text-align: center;
  /* no pressed-in shift, so both options stay level inside the switch */
  --button-translate-active: 0;
  padding: var(--padding--sm) var(--padding--lg);
  border: var(--border-width--md) solid transparent;
  box-shadow: none;
  border-radius: var(--radius--sm);
  background: transparent;
  --ui-color: var(--text);
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);

  --button-bg-hover: var(--bg--info);
  --button-bg-active: var(--bg--accent--strong);
  --button-color-active: var(--bg--surface);
}

/* ---------- Step tabs ---------- */
.pk-steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space--md);
  margin-bottom: var(--margin--xl);
}
.pk-step {
  display: flex;
  align-items: center;
  gap: var(--space--md);
  min-width: 0;
  padding: var(--padding--md) var(--padding--lg) var(--padding--lg);
  background: var(--bg--surface);
  color: var(--text);
  text-align: left;
  border: var(--border--lg);
  border-top-width: 7px;
  border-radius: var(--radius--md);

  --button-bg-hover: var(--bg--highlight);
}
.pk-step--change {
  border-top-color: var(--line--highlight);
  --button-bg-active: var(--bg--highlight);
}
.pk-step--measure {
  border-top-color: var(--line--accent);
  --button-bg-active: var(--bg--accent);
}
.pk-step--control {
  border-top-color: var(--line--success);
  --button-bg-active: var(--bg--success);
}
.pk-step strong,
.pk-step small {
  display: block;
  line-height: 1.24;
}
.pk-step strong {
  font-size: var(--font-size--base);
}
.pk-step small {
  margin-top: var(--space--xs);
  font-size: var(--font-size--xs);
  color: var(--text--muted);
}

/* ---------- Cards ---------- */
.pk-workspace {
  display: grid;
  grid-template-columns: minmax(315px, 0.82fr) minmax(0, 1.75fr);
  align-items: start;
  gap: var(--space--lg);
}
.pk-full-row {
  grid-column: 1 / -1;
  min-width: 0;
}
.pk-card {
  min-width: 0;
}
.pk-card h3 {
  margin: 0;
  color: var(--text);
  font-size: clamp(1.2rem, 1.6vw, 1.55rem);
  letter-spacing: -0.025em;
}
.pk-card-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space--lg);
  margin-bottom: var(--margin--md);
}
.pk-editor {
  border-top: var(--border-width--xl--bold) solid var(--pk-accent);
}
.pk-editor h3 {
  margin-bottom: var(--margin--lg);
}
.pk-kicker {
  margin: 0 0 var(--margin--sm);
  color: var(--text--accent);
  font-weight: var(--font-weight--extrabold);
  letter-spacing: var(--letter-spacing--sm);
  text-transform: uppercase;
  font-size: var(--font-size--xs);
}
.pk-help {
  margin: -6px 0 var(--margin--md);
  color: var(--text--muted);
  font-size: var(--font-size--sm);
}
.pk-text-button {
  padding: var(--padding--sm);
  border: 0;
  background: var(--bg--danger);
  color: var(--text);
  border: var(--border--md);
  font-weight: var(--font-weight--bold);
  white-space: nowrap;
}
.pk-text-button:hover {
  text-decoration: underline;
}

/* ---------- Step 1: change ---------- */
.pk-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space--md);
}
.pk-option {
  display: flex;
  align-items: center;
  min-height: 65px;
  padding: var(--padding--md) var(--padding--lg);
  text-align: left;
  color: var(--text);
  background: var(--bg--surface);
  border: var(--border--lg);
  border-radius: var(--radius--sm);

  --button-bg-hover: var(--bg--info);

  --button-bg-active: var(--pk-soft);
}
.pk-option.selected {
  outline: 3px solid var(--pk-accent);
  outline-offset: -3px;
}
.pk-change-summary {
  margin-top: var(--margin--xl);
  padding: var(--padding--lg);
  background: var(--bg--highlight);
  border: var(--border--md);
  border-top: var(--border-width--lg--bold) solid var(--line--highlight);
  border-radius: var(--radius--md);
}
.pk-change-summary-title {
  display: block;
  margin-bottom: var(--margin--md);
  font-size: var(--font-size--xs);
  font-weight: var(--font-weight--extrabold);
  letter-spacing: var(--letter-spacing--sm);
  text-transform: uppercase;
}
.pk-change-summary-pair {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  gap: var(--space--sm);
  align-items: center;
}
.pk-change-summary-value {
  min-width: 0;
  padding: var(--padding--sm);
  background: var(--bg--surface);
  border: var(--border--md);
  border-radius: var(--radius--sm);
  text-align: center;
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.pk-change-summary-vs {
  font-weight: var(--font-weight--extrabold);
  font-size: var(--font-size--sm);
}
.pk-frequency-field {
  display: grid;
  gap: var(--space--xs);
  text-align: left;
  font-size: var(--font-size--xs);
}
.pk-frequency-field select,
.pk-control-row select {
  width: 100%;
  min-width: 0;
  min-height: 40px;
  padding: var(--padding--sm);
  color: var(--text);
  background: var(--bg--surface);
  border: var(--border--md);
  border-radius: var(--radius--sm);
  font-size: var(--font-size--sm);
  cursor: pointer;
}

/* ---------- Step 2: measure ---------- */
.pk-measure-buttons {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space--md);
  padding: var(--padding--md);
  background: #fffdf7;
  border: var(--border--md);
  border-radius: var(--radius--sm);
}
.pk-measure-btn {
  position: relative;
  min-height: 59px;
  padding: var(--padding--md) var(--padding--xl) var(--padding--md)
    var(--padding--md);
  text-align: left;
  --ui-color: var(--text);
  background: var(--bg--surface);
  border-radius: var(--radius--sm);
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);

  --button-color-hover: var(--bg--surface);
  --button-bg-active: var(--bg--accent--strong);
  --button-color-active: var(--bg--surface);
}
.pk-measure-btn.selected::after {
  content: "\2713";
  position: absolute;
  right: 11px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 1.1rem;
  font-weight: var(--font-weight--extrabold);
}
.pk-measure-preview {
  display: flex;
  gap: var(--space--md);
  align-items: center;
  margin-top: var(--margin--md);
  padding: var(--padding--md);
  background: var(--bg--card);
  border: var(--border--md);
  border-radius: var(--radius--sm);
}
.pk-measure-preview-copy {
  flex: 1 1 0;
  min-width: 0;
}
.pk-measure-preview-copy strong {
  display: block;
  font-size: var(--font-size--base);
}
.pk-measure-preview-copy p {
  margin: var(--margin--sm) 0 0;
  font-size: var(--font-size--sm);
  line-height: 1.45;
}
.pk-measure-preview-image {
  display: flex;
  flex: 0 0 118px;
  flex-direction: column;
  align-items: center;
  gap: var(--space--xs);
  padding: var(--padding--sm);
  background: var(--bg--surface);
  border: var(--border-width--sm) solid #b7b9b4;
  border-radius: var(--radius--sm);
  color: var(--text--accent);
  cursor: zoom-in;
}
.pk-measure-preview-image:hover {
  border-color: var(--line--accent);
}
.pk-measure-preview-image .media > img {
  max-height: 110px;
  object-fit: contain;
}
.pk-measure-preview-image span {
  font-size: var(--font-size--xs);
  font-weight: var(--font-weight--bold);
}

/* ---------- Step 3: keep the same ---------- */
.pk-control-list {
  display: grid;
  gap: var(--space--md);
}
.pk-control-row {
  display: grid;
  grid-template-columns: minmax(95px, 1fr) minmax(110px, 1.2fr);
  align-items: center;
  gap: var(--space--md);
  padding: var(--padding--md);
  background: var(--bg--surface);
  border: var(--border--md);
  border-radius: var(--radius--sm);
}
.pk-control-row label {
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
}

/* ---------- The two plants ---------- */
.pk-scene-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space--lg);
}
.pk-scene-card {
  min-width: 0;
  overflow: hidden;
}
.pk-plant-name {
  display: block;
  padding: var(--padding--md) var(--padding--lg);
  font-weight: var(--font-weight--extrabold);
  font-size: 1.08rem;
}
.pk-scene-difference {
  margin: var(--margin--md);
  padding: var(--padding--md);
  background: var(--bg--card);
  border: var(--border--md);
  border-radius: var(--radius--sm);
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
}
.pk-scene-note {
  margin: var(--margin--md) 0 0;
  font-size: var(--font-size--xs);
  line-height: 1.5;
  color: var(--text--muted);
}

/* ---------- Materials & care ---------- */
.pk-materials {
  padding: var(--padding--md) var(--padding--lg) var(--padding--lg);
  background: var(--bg--surface);
  border: var(--border--md);
  border-radius: var(--radius--md);
}
.pk-materials-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space--xs) var(--space--md);
  margin-bottom: var(--margin--md);
}
.pk-materials-heading span {
  color: var(--text--muted);
  font-size: var(--font-size--sm);
  line-height: 1.45;
}
.pk-materials-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space--md);
}
.pk-material-item {
  min-width: 0;
  padding: var(--padding--md);
  background: var(--bg--card);
  border: 1.5px solid #d7d9d0;
  border-radius: var(--radius--sm);
}
.pk-material-item.is-different {
  border: var(--border--md);
  border-top: var(--border-width--lg--bold) solid var(--line--highlight);
}
.pk-material-label {
  display: block;
  margin-bottom: var(--margin--sm);
  font-weight: var(--font-weight--extrabold);
  font-size: var(--font-size--sm);
}
.pk-material-values {
  display: grid;
  gap: var(--space--sm);
}
.pk-material-values.has-two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space--sm);
}
.pk-material-choice {
  display: flex;
  align-items: center;
  gap: var(--space--sm);
  min-width: 0;
}
.pk-material-values.has-two .pk-material-choice {
  flex-direction: column;
  align-items: stretch;
  gap: var(--space--xs);
}
.pk-material-art {
  display: grid;
  place-items: center;
  flex: 0 0 108px;
  width: 108px;
  height: 105px;
  overflow: hidden;
  border: var(--border-width--sm) solid #dfe5d9;
  border-radius: var(--radius--sm);
  background: #f1f5ec;
}
.pk-material-values.has-two .pk-material-art {
  flex-basis: auto;
  width: 100%;
  height: 82px;
}
.pk-material-zoom {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  padding: 0;
  background: transparent;
  border: 0;
  cursor: zoom-in;
}
.pk-material-zoom:hover {
  background: #e7f0e4;
}
.pk-material-thumb {
  position: absolute;
  inset: 5px;
  width: calc(100% - 10px);
  height: calc(100% - 10px);
  object-fit: contain;
}
.pk-material-zoom-icon {
  position: absolute;
  right: 3px;
  bottom: 3px;
  display: grid;
  place-items: center;
  width: 21px;
  height: 21px;
  border: var(--border-width--sm) solid #cbd2c8;
  border-radius: 6px;
  background: #fffdf4e8;
  color: var(--text);
  font-weight: var(--font-weight--extrabold);
  line-height: 1;
}
.pk-material-none {
  font-size: var(--font-size--xl);
  color: var(--text--muted);
}
.pk-material-copy {
  min-width: 0;
}
.pk-material-which {
  display: block;
  margin-bottom: var(--space--xs);
  color: var(--text--muted);
  font-size: var(--font-size--xs);
  font-weight: 650;
}
.pk-material-copy strong {
  display: block;
  font-size: var(--font-size--sm);
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.pk-material-values.has-two .pk-material-copy strong {
  font-size: var(--font-size--sm);
}

/* ---------- Your plan ---------- */
.pk-plan {
  margin-top: var(--margin--xl);
  border: none;
  box-shadow: none;
  background: transparent;
}
.pk-plan h3 {
  margin-bottom: var(--margin--lg);
}
.pk-blueprint-card {
  min-height: 137px;
  padding: var(--padding--lg);
  background: var(--bg--surface);
  border: var(--border--lg);
  border-top-width: 8px;
  border-radius: var(--radius--md);
  box-shadow: var(--shadow--sm);
}
.pk-blueprint-card.change {
  border-top-color: var(--line--highlight);
}
.pk-blueprint-card.measure {
  border-top-color: var(--line--accent);
}
.pk-blueprint-card.control {
  border-top-color: var(--line--success);
}
.pk-blueprint-card h4 {
  margin: 0 0 var(--margin--sm);
  font-size: var(--font-size--base);
}
.pk-blueprint-card p {
  margin: 0;
  font-size: var(--font-size--sm);
}
.pk-settings-details {
  margin-top: var(--margin--xl);
  overflow: hidden;
  background: var(--bg--surface);
  border: var(--border--md);
  border-radius: var(--radius--sm);
}
.pk-settings-details summary {
  padding: var(--padding--md) var(--padding--lg);
  background: var(--bg--card);
  font-weight: var(--font-weight--bold);
  cursor: pointer;
}
.pk-settings-details[open] summary {
  border-bottom: var(--border--md);
}
.pk-table-scroll {
  overflow-x: auto;
}
.pk-settings-table {
  width: 100%;
  min-width: 420px;
  border-collapse: collapse;
  font-size: var(--font-size--sm);
}
.pk-settings-table :is(th, td) {
  padding: var(--padding--md);
  text-align: left;
  border-bottom: var(--border-width--sm) solid #d7dad5;
}
.pk-settings-table th {
  background: var(--bg--accent--strong);
  color: var(--text--on-accent);
}
.pk-settings-table tr:last-child td {
  border-bottom: none;
}
.pk-table-changed {
  background: var(--bg--highlight);
  font-weight: var(--font-weight--bold);
}
.pk-check-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space--lg);
  margin-top: var(--margin--xl);
}
.pk-check-button {
  min-width: 210px;
  --button-bg-active: var(--bg--accent--strong);
}
.pk-feedback {
  flex: 1 1 300px;
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
}

/* ---------- Smaller screens ---------- */
@media (max-width: 1180px) {
  .pk-workspace {
    grid-template-columns: minmax(280px, 0.8fr) minmax(0, 1.2fr);
  }
  .pk-scene-grid {
    gap: var(--space--md);
  }
  .pk-card {
    padding: var(--padding--lg);
  }
}
@media (max-width: 990px) {
  .pk-material-art {
    flex-basis: 88px;
    width: 88px;
    height: 94px;
  }
}
@media (max-width: 900px) {
  .pk-workspace {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 760px) {
  .pk-materials-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 560px) {
  .pk-switch {
    display: flex;
    width: 100%;
  }
  .pk-switch-choice {
    flex: 1;
    padding: var(--padding--sm);
  }
  .pk-steps {
    gap: var(--space--sm);
    margin-bottom: var(--margin--lg);
  }
  .pk-step {
    justify-content: center;
    gap: var(--space--sm);
    padding: var(--padding--md) var(--padding--sm) var(--padding--md);
    border-radius: var(--radius--sm);
  }
  .pk-step .pk-step-number {
    --number-badge-size: 26px;
    --ui-font-size: var(--font-size--sm);
  }
  .pk-step strong {
    font-size: var(--font-size--xs);
  }
  .pk-step small {
    display: none;
  }
  .pk-scene-grid {
    grid-template-columns: 1fr;
  }
  .pk-card {
    padding: var(--padding--lg);
    border-radius: var(--radius--md);
  }
  .pk-option {
    min-height: 62px;
    padding: var(--padding--md);
    font-size: var(--font-size--sm);
  }
  .pk-check-button {
    width: 100%;
  }
}
@media (max-width: 430px) {
  .pk-measure-buttons {
    grid-template-columns: 1fr;
  }
  .pk-measure-preview {
    flex-wrap: wrap;
  }
  .pk-measure-preview-image {
    flex: 0 0 100%;
  }
  .pk-materials-grid {
    gap: var(--space--sm);
  }
  .pk-material-choice {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space--xs);
  }
  .pk-material-art {
    flex-basis: auto;
    width: 100%;
    height: 84px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .pk * {
    transition-duration: 0.01ms !important;
  }
}

/* ================================================================
   LAYOUT TRIAL: horizontal planner, larger scenes, permanent A/B table
   The existing GTAC palette, buttons and experiment logic are unchanged.
   ================================================================ */
.pk-workspace {
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space--lg);
}
.pk-editor {
  display: block;
  padding: var(--padding--lg) var(--padding--xl);
}
.pk-editor-head {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space--xs) var(--space--lg);
  align-items: baseline;
  margin-bottom: var(--margin--md);
}
.pk-editor-head .pk-kicker {
  margin: 0;
}
.pk-editor-head h3 {
  margin: 0;
}
.pk-editor-head .pk-help {
  margin: 0;
}
.pk-options {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space--sm);
}
.pk-option {
  min-height: 47px;
  padding: var(--padding--sm) var(--padding--md);
  font-size: var(--font-size--sm);
}
.pk-change-summary {
  margin-top: var(--margin--md);
  display: flex;
  align-items: center;
  gap: var(--space--md) var(--space--lg);
  flex-wrap: wrap;
  padding: var(--padding--md) var(--padding--lg);
}
.pk-change-summary-title {
  margin: 0;
}
.pk-change-summary-pair {
  flex: 1 1 380px;
  max-width: 730px;
}
.pk-change-summary-value {
  padding: var(--padding--sm) var(--padding--md);
}
.pk-change-summary-value small {
  display: block;
  color: var(--text--muted);
  font-size: var(--font-size--xs);
  font-weight: var(--font-weight--bold);
  margin-bottom: 2px;
}
.pk-measure-buttons {
  grid-template-columns: repeat(5, minmax(0, 1fr));
  padding: 0;
  background: transparent;
  border: 0;
}
.pk-measure-btn {
  min-height: 48px;
  padding: var(--padding--sm) var(--padding--xl) var(--padding--sm)
    var(--padding--md);
}
.pk-measure-preview {
  max-width: none;
  padding: var(--padding--md) var(--padding--lg);
}
.pk-measure-preview-image {
  flex-basis: 185px;
  padding: var(--space--xs);
}
.pk-measure-preview-image .media > img {
  max-height: 148px;
}
.pk-control-note {
  margin: 0 0 var(--margin--md);
  font-size: var(--font-size--sm);
  color: var(--text--muted);
}
.pk-control-list {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space--sm);
}
.pk-control-row {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  padding: var(--padding--sm) var(--padding--md);
  gap: var(--space--xs);
}
.pk-control-row select {
  width: 100%;
}
.pk-card-heading {
  align-items: center;
}
.pk-scene-intro {
  margin: var(--space--xs) 0 0;
  color: var(--text--muted);
  font-size: var(--font-size--sm);
}
.pk-scene-grid {
  gap: var(--space--lg);
}
.pk-scene-card-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space--xs) var(--space--md);
  padding: var(--padding--md) var(--padding--lg);
}
.pk-plant-name {
  padding: 0;
  font-size: var(--font-size--base);
}
.pk-scene-difference {
  display: inline-flex;
  margin: 0;
  padding: var(--space--xs) var(--padding--sm);
  border-width: 1.5px;
  border-radius: var(--radius--sm);
  font-size: var(--font-size--xs);
  max-width: 100%;
}
.pk-scene-materials {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space--xs);
  padding: var(--padding--sm) var(--padding--md) var(--padding--md);
  border-top: var(--border-width--sm) solid #d7dad5;
  background: #fffefa;
}
.pk-scene-material {
  min-width: 0;
  min-height: 68px;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: var(--space--sm);
  padding: var(--space--xs);
  border-radius: var(--radius--sm);
  border: var(--border-width--sm) solid transparent;
}
.pk-scene-material.is-different {
  background: var(--bg--highlight);
  border-color: var(--line--highlight);
}
.pk-scene-material-art,
.pk-scene-material-empty {
  flex: 0 0 48px;
  width: 48px;
  height: 54px;
  border-radius: var(--radius--sm);
  border: var(--border-width--sm) solid #d7ded2;
  background: #f1f5ec;
  display: grid;
  place-items: center;
  padding: 2px;
}
.pk-scene-material-art {
  cursor: zoom-in;
  overflow: hidden;
  min-width: 0;
  min-height: 0;
}
.pk-scene-material-art:hover {
  outline: 2px solid var(--line--accent);
}
.pk-scene-material-art img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.pk-scene-material-empty {
  color: var(--text--muted);
  font-size: var(--font-size--xl);
}
.pk-scene-material-copy {
  min-width: 0;
  line-height: 1.28;
}
.pk-scene-material-copy span {
  display: block;
  color: var(--text--muted);
  font-size: var(--font-size--2xs);
}
.pk-scene-material-copy strong {
  display: block;
  font-size: var(--font-size--xs);
  overflow-wrap: anywhere;
}
.pk-scene-tiny-note {
  margin: 0;
  padding: var(--padding--md) var(--padding--lg);
  color: var(--text--muted);
  font-size: var(--font-size--sm);
}
.pk-plan {
  margin-top: var(--margin--lg);
}
.pk-plan-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space--xs) var(--space--lg);
  margin-bottom: var(--margin--md);
}
.pk-plan-heading h3 {
  margin: 0;
}
.pk-plan-heading p {
  margin: 0;
  font-size: var(--font-size--sm);
  color: var(--text--muted);
}
.pk-table-scroll {
  border: var(--border--md);
  border-radius: var(--radius--sm);
  overflow-x: auto;
}
.pk-settings-table {
  min-width: 470px;
}
.pk-settings-table :is(th, td) {
  padding: var(--padding--sm) var(--padding--md);
}
.pk-settings-table tbody th {
  text-align: left;
  font-weight: 650;
}
.pk-table-measures {
  background: var(--bg--accent);
}
.pk-table-measures th {
  color: #fff;
}
.pk-check-row {
  margin-top: var(--margin--lg);
}
.pk-check-button {
  min-width: 175px;
}

/* Enlarged measuring illustrations only. Material thumbnails still use
   the project's shared modal as before. */
.pk-measure-dialog {
  position: fixed;
  width: min(1040px, 94vw);
  max-width: 94vw;
  max-height: 90vh;
  margin: auto;
  overflow: auto;
  padding: var(--padding--lg) var(--padding--lg) var(--padding--xl);
  border: var(--border--lg);
  border-radius: var(--radius--md);
  background: var(--bg--surface);
  color: var(--text);
  box-shadow: 0 18px 65px #0005;
}
.pk-measure-dialog::backdrop {
  background: #171d1cb8;
}
.pk-measure-dialog-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space--md);
  margin-bottom: var(--margin--md);
}
.pk-measure-dialog-top h3 {
  margin: 0;
}
.pk-dialog-close {
  flex: 0 0 auto;
  padding: var(--padding--sm) var(--padding--lg);
  background: var(--bg--surface);
  border: var(--border--md);
  border-radius: var(--radius--sm);
  font-weight: 750;
}
.pk-measure-dialog > img {
  display: block;
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: 69vh;
  margin: 0 auto;
  object-fit: contain;
}
.pk-measure-dialog > p {
  margin: var(--margin--md) 0 0;
  font-size: var(--font-size--base);
}
@media (max-width: 980px) {
  .pk-options,
  .pk-control-list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .pk-measure-buttons {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@media (max-width: 780px) {
  .pk-options,
  .pk-control-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .pk-measure-buttons {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .pk-scene-grid {
    grid-template-columns: 1fr;
  }
  .pk-scene-material {
    flex-direction: row;
    align-items: center;
  }
  .pk-scene-material-art,
  .pk-scene-material-empty {
    width: 48px;
    flex-basis: 48px;
    height: 54px;
  }
}
@media (max-width: 560px) {
  .pk-settings-table {
    min-width: 0;
    width: 100%;
    font-size: var(--font-size--xs);
    table-layout: fixed;
  }
  .pk-settings-table :is(th, td) {
    padding: var(--padding--sm);
    overflow-wrap: anywhere;
  }
  .pk-settings-table :is(th, td):first-child {
    width: 38%;
  }
}
@media (max-width: 490px) {
  .pk-editor {
    padding: var(--padding--lg);
  }
  .pk-option {
    min-height: 50px;
    padding: var(--padding--sm) var(--padding--md);
  }
  .pk-measure-buttons {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .pk-measure-preview-image {
    flex: 0 0 100%;
  }
  .pk-scene-materials {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .pk-scene-material {
    padding: var(--space--xs);
  }
  .pk-scene-material-art,
  .pk-scene-material-empty {
    width: 42px;
    flex-basis: 42px;
    height: 44px;
  }
  .pk-scene-card-heading {
    align-items: start;
  }
  .pk-scene-difference {
    font-size: var(--font-size--xs);
  }
  .pk-plan-heading p {
    font-size: var(--font-size--sm);
  }
}

/* === Trial UX correction: prevent tall measurement graphics from growing the editor === */
.pk-measure-preview {
  display: flex;
  align-items: center;
  gap: var(--space--md);
  min-height: 0;
}
.pk-measure-preview-copy {
  flex: 1 1 auto;
  min-width: 0;
}
.pk-measure-preview-image {
  flex: 0 0 112px;
  width: 112px;
  min-width: 0;
  height: auto;
  align-self: center;
  padding: var(--padding--sm);
  justify-content: center;
  overflow: hidden;
}
.pk-measure-thumb {
  display: block;
  width: 100%;
  height: 106px;
  max-height: 106px;
  object-fit: contain;
}
.pk-measure-preview-image span {
  display: block;
  text-align: center;
  margin-top: 2px;
}
@media (max-width: 490px) {
  .pk-measure-preview {
    flex-direction: row;
    flex-wrap: nowrap;
  }
  .pk-measure-preview-image {
    flex: 0 0 96px;
    width: 96px;
  }
  .pk-measure-thumb {
    height: 85px;
    max-height: 85px;
  }
}

/* === OPTION A: controls alongside plants (recommended for classroom screens) === */
@media (min-width: 1051px) {
  .pk-workspace {
    grid-template-columns: minmax(312px, 0.82fr) minmax(0, 1.9fr);
    align-items: start;
    gap: var(--space--lg);
  }
  .pk-editor {
    padding: var(--padding--lg);
  }
  .pk-editor-head {
    display: block;
    margin-bottom: var(--margin--md);
  }
  .pk-editor-head .pk-kicker {
    margin: 0 0 var(--space--xs);
  }
  .pk-editor-head h3 {
    font-size: clamp(1.2rem, 1.8vw, 1.45rem);
    line-height: 1.25;
  }
  .pk-editor-head .pk-help {
    display: block;
    margin: var(--margin--sm) 0 0;
    font-size: var(--font-size--sm);
  }
  .pk-options {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space--sm);
  }
  .pk-option {
    min-height: 53px;
    padding: var(--padding--sm) var(--padding--md);
    font-size: var(--font-size--sm);
  }
  .pk-change-summary {
    display: block;
    padding: var(--padding--md);
    margin-top: var(--margin--md);
  }
  .pk-change-summary-title {
    margin: 0 0 var(--margin--sm);
  }
  .pk-change-summary-pair {
    max-width: none;
    gap: var(--space--sm);
  }
  .pk-change-summary-value {
    padding: var(--padding--sm) var(--space--xs);
    font-size: var(--font-size--xs);
  }
  .pk-measure-buttons {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space--sm);
  }
  .pk-measure-btn {
    min-height: 49px;
    padding: var(--padding--sm) var(--padding--xl) var(--padding--sm)
      var(--padding--md);
    font-size: var(--font-size--sm);
  }
  .pk-measure-preview {
    gap: var(--space--sm);
    padding: var(--padding--md);
  }
  .pk-measure-preview-copy strong {
    font-size: var(--font-size--sm);
  }
  .pk-measure-preview-copy p {
    font-size: var(--font-size--xs);
    line-height: 1.4;
  }
  .pk-measure-preview-image {
    flex: 0 0 96px;
    width: 96px;
  }
  .pk-measure-thumb {
    height: 90px;
    max-height: 90px;
  }
  .pk-control-list {
    grid-template-columns: 1fr;
    gap: var(--space--sm);
  }
  .pk-control-note {
    font-size: var(--font-size--sm);
    line-height: 1.4;
  }
  .pk-control-row {
    display: grid;
    grid-template-columns: minmax(85px, 1fr) minmax(140px, 1.18fr);
    gap: var(--space--md);
    align-items: center;
    padding: var(--padding--sm) var(--padding--md);
  }
  .pk-control-row label {
    font-size: var(--font-size--sm);
  }
  .pk-control-row select {
    min-height: 38px;
    font-size: var(--font-size--sm);
  }
  .pk-experiments {
    padding: var(--padding--lg);
  }
  .pk-scene-grid {
    gap: var(--space--md);
  }
  .pk-scene-materials {
    padding: var(--padding--sm) var(--padding--sm) var(--padding--sm);
    gap: var(--space--xs);
  }
  .pk-scene-material {
    gap: var(--space--xs);
    padding: var(--space--xs);
  }
  .pk-scene-material-art,
  .pk-scene-material-empty {
    flex: 0 0 41px;
    width: 41px;
    height: 48px;
  }
  .pk-scene-material-copy span {
    font-size: var(--font-size--2xs);
  }
  .pk-scene-material-copy strong {
    font-size: var(--font-size--xs);
  }
}
/* On tablets / phones, restore full-width choices followed by plant cards. */
@media (max-width: 1050px) {
  .pk-workspace {
    grid-template-columns: 1fr;
  }
  .pk-editor {
    padding: var(--padding--lg);
  }
  .pk-editor-head {
    display: flex;
    flex-wrap: wrap;
  }
  .pk-options {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .pk-measure-buttons {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .pk-control-list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@media (max-width: 760px) {
  .pk-options,
  .pk-control-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .pk-measure-buttons {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 490px) {
  .pk-scene-grid {
    grid-template-columns: 1fr;
  }
  .pk-scene-materials {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/* Physical experiment illustration: all objects are inside PlantScene. */
.pk-scene-stage {
  position: relative;
  min-width: 0;
  background: #eef6e9;
}
.pk-scene-stage > .pk-scene-picture {
  display: block;
  width: 100%;
  height: auto;
}
/* Keep the Measure row heading white, including with legacy theme overrides. */
.pk .pk-settings-table tbody tr.pk-table-measures > th {
  background: var(--bg--accent--strong);
  color: #fff !important;
}
</style>
