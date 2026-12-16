<script setup>
/*
  Range sliders the student sets to match target values (the averages in a
  table), then checks. Builds the Part C and Part D bar graphs.

    <BarSliders ref="sliders" name="partc-sliders" id-prefix="partCBarPractice"
                :rows="[{ label: 'Leadbeater\'s Possum', targets: { default: 1 } }, ...]"
                check-label="Check my bars" @check="..." />

  Several sets of the same sliders (Part D: one per site) - each row has a
  target per set; the site buttons switch which set the sliders show:

    <BarSliders :sets="['site1', 'site2']" :set-labels="{ site1: 'Site 1', site2: 'Site 2' }" ... />

  Check compares every slider in every set with its target: rows of the shown
  set get "correct-bar" / "needs-fix", set buttons "needs-fix" / "site-complete",
  and the first set with a wrong slider is shown. Moving a slider clears its
  result. Complete once the last check found everything right.

  Exposes values ({ set: [numbers] }), checked ({ set: [true|false|null] }),
  activeSet and isComplete, so the page can draw the bars from them. Events:
  check({ results, allCorrect, firstWrong }), setchange(set).
  Saved through <Activity :state>. hide-when-complete hides the controls once done.
  Slots: #header (always shown, above everything), default (between the site
  buttons and the sliders), #complete (shown once complete).
*/
import { computed, ref } from "vue";
import Activity from "@/components/activities/Activity.vue";
import Button from "@/components/ui/Button.vue";

const props = defineProps({
  rows: { type: Array, required: true },
  sets: { type: Array, default: () => ["default"] },
  setLabels: { type: Object, default: () => ({}) },
  min: { type: Number, default: 0 },
  max: { type: Number, default: 10 },
  idPrefix: { type: String, default: "barSlider" },
  controlsClass: { type: String, default: "" },
  checkLabel: { type: String, default: "Check" },
  hideWhenComplete: { type: Boolean, default: false },
});

const emit = defineEmits(["check", "setchange"]);

function blank(fill) {
  return Object.fromEntries(
    props.sets.map((set) => [set, props.rows.map(() => fill)]),
  );
}

const values = ref(blank(props.min));
const checked = ref(blank(null));
const activeSet = ref(props.sets[0]);
const state = { values, checked, activeSet };

const isComplete = computed(() =>
  props.sets.every((set) => checked.value[set]?.every((c) => c === true)),
);

function setActive(set) {
  if (set === activeSet.value) return;
  activeSet.value = set;
  emit("setchange", set);
}

function onInput(index, event) {
  const set = activeSet.value;
  values.value = {
    ...values.value,
    [set]: values.value[set].map((v, i) =>
      i === index ? Number(event.target.value) : v,
    ),
  };
  checked.value = {
    ...checked.value,
    [set]: checked.value[set].map((c, i) => (i === index ? null : c)),
  };
}

function check() {
  let firstWrong = null;
  const results = {};
  for (const set of props.sets) {
    results[set] = props.rows.map((row, i) => {
      const correct = values.value[set][i] === row.targets[set];
      if (!correct && !firstWrong) firstWrong = { set, index: i };
      return correct;
    });
  }
  checked.value = results;
  if (firstWrong) setActive(firstWrong.set);
  emit("check", { results, allCorrect: !firstWrong, firstWrong });
}

function setState(set) {
  const states = checked.value[set] || [];
  return {
    "needs-fix": states.some((s) => s === false),
    "site-complete": states.length > 0 && states.every((s) => s === true),
  };
}

function fill(value) {
  return ((value - props.min) / (props.max - props.min)) * 100 + "%";
}

function reset() {
  values.value = blank(props.min);
  checked.value = blank(null);
  setActive(props.sets[0]);
}

defineExpose({ values, checked, activeSet, isComplete, reset });
</script>

<template>
  <Activity :complete="isComplete" :state="state" @reset="reset">
    <slot name="header" />

    <template v-if="!(hideWhenComplete && isComplete)">
      <div
        v-if="sets.length > 1"
        class="graph-site-switcher"
        aria-label="Choose which site to edit"
      >
        <button
          v-for="set in sets"
          :key="set"
          type="button"
          class="graph-site-toggle"
          :class="[{ selected: activeSet === set }, setState(set)]"
          :data-graph-site="set"
          :aria-pressed="activeSet === set"
          @click="setActive(set)"
        >
          {{ setLabels[set] || set }}
        </button>
      </div>

      <slot />

      <div class="bar-builder-controls" :class="controlsClass">
        <div
          v-for="(row, i) in rows"
          :key="row.label"
          class="bar-builder-row"
          :class="{
            'correct-bar': checked[activeSet][i] === true,
            'needs-fix': checked[activeSet][i] === false,
          }"
        >
          <label :for="idPrefix + i">{{ row.label }}</label>
          <input
            :id="idPrefix + i"
            type="range"
            :min="min"
            :max="max"
            step="1"
            :value="values[activeSet][i]"
            :style="{ '--graph-fill': fill(values[activeSet][i]) }"
            @input="onInput(i, $event)"
          />
        </div>
      </div>

      <Button class="check-button" @click="check">{{ checkLabel }}</Button>
    </template>

    <slot name="complete" v-if="isComplete" />
  </Activity>
</template>

<style scoped>
/* ---------- Bar graph practice ---------- */
.bar-builder-controls {
  display: grid;
  gap: var(--space--xs);
  margin-top: var(--margin--lg);
}
.bar-builder-row {
  display: grid;
  grid-template-rows: 0.6fr 1fr;
  grid-template-columns: 1fr auto;
  align-items: center;
  text-align: center;
  gap: var(--space--xs);
  padding: var(--padding--sm);
  background: var(--bg--card);
  border: var(--border--md);
  border-radius: var(--radius--sm);
}
.bar-builder-row :deep(label) {
  grid-column: 1 / -1;
  grid-row: 1;
  font-weight: var(--font-weight--bold);
  font-size: var(--font-size--base);
}
.bar-builder-row :deep(output) {
  grid-row: 2;
  grid-column: 2;
  width: 42px;
  display: grid;
  place-items: center;
  min-height: 36px;
  background: var(--bg--info);
  border: var(--border--md);
  border-radius: var(--radius--sm);
  font-weight: var(--font-weight--bold);
}
.bar-builder-row :deep(input[type="range"]) {
  grid-row: 2;
  grid-column: 1;
  width: 100%;
  accent-color: var(--line--accent);
}
.bar-builder-row.needs-fix {
  background: var(--bg--danger);
}
.bar-builder-row.correct-bar {
  background: var(--bg--success);
}

.graph-site-switcher {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space--md);
  margin: var(--margin--lg) 0 var(--margin--md);
}

.graph-site-toggle {
  min-height: 54px;
  padding: var(--padding--sm) var(--padding--md);
  background: var(--bg--surface);
  color: var(--text);
  border: var(--border--md);
  border-radius: var(--radius--sm);
  box-shadow: var(--shadow--sm);
  font: inherit;
  font-weight: var(--font-weight--extrabold);
  cursor: pointer;
  outline: none;
}

.graph-site-toggle[data-graph-site="site1"] {
  border-top: var(--border-width--xl--bold) solid var(--line--accent--alt--1);
}

.graph-site-toggle[data-graph-site="site2"] {
  border-top: var(--border-width--xl--bold) solid var(--line--success);
}

.graph-site-toggle.selected {
  transform: translateY(4px);
  box-shadow: none;
  background: color-mix(in srgb, var(--bg--highlight--strong) 50%, transparent);
  transition:
    transform 0.2s ease,
    background 0.2s ease;
}

.graph-site-toggle.site-complete::after {
  content: " ✓";
  color: var(--text--success);
}

.graph-site-toggle.needs-fix {
  background: var(--bg--danger);
}

@media (max-width: 620px) {
  .graph-site-switcher {
    grid-template-columns: 1fr 1fr;
  }
}

.check-button {
  display: block;
  margin: var(--margin--lg) auto 0;
}
</style>
