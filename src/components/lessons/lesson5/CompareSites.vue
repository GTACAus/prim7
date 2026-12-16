<script setup>
/*
  Lesson 5 Part D: put Site 1 and Site 2 on one paired bar graph.
    1. Set both sites' bars with sliders (switching between the sites), then
       check both.
    2. Answer three analysis questions about the paired bars.
    3. Do the results support the reasoned prediction? (<PredictionCheck>)
    4. Stop and think: a recap graph, four more / less questions and the two
       site photos. The end-of-lesson card follows.

    <CompareSites ref="partD" @reset="section.reset()" />

  Exposes sectionClass: the section gets .partd-edit-site1 / .partd-edit-site2
  while building and .partd-analysis-mode afterwards (lesson4.css highlights
  the matching table column and bars). Every step saves itself.
*/
import { asset } from "@/utils/asset.js";
import { computed, nextTick, ref, watch } from "vue";
import MultipleChoice from "@/components/activities/MultipleChoice.vue";
import McQuestion from "@/components/activities/McQuestion.vue";
import McChoice from "@/components/activities/McChoice.vue";
import PredictionCheck from "@/components/activities/PredictionCheck.vue";
import StopAndCheck from "@/components/content/StopAndCheck.vue";
import Button from "@/components/ui/Button.vue";
import LessonEndCard from "@/components/content/LessonEndCard.vue";
import BarSliders from "./BarSliders.vue";
import PairedBarGraph from "./PairedBarGraph.vue";
import AnalysisQuestions from "./AnalysisQuestions.vue";
import { BOTH_SITES, formatNumber } from "./barGraph.js";
import { openPDF } from "@/composables/useModal.js";
import Callout from "@/components/ui/Callout.vue";
import Card from "@/components/ui/Card.vue";

const emit = defineEmits(["reset"]);

const IMG = asset("images/lesson5/");

const SLIDER_ROWS = BOTH_SITES.map((item) => ({
  label: item.label,
  targets: { site1: item.site1, site2: item.site2 },
}));

const QUESTIONS = [
  {
    name: "lead",
    prompt: "Which site had the higher average number of Leadbeater's Possums?",
    answer: "site1",
    choices: [
      { value: "site1", text: "Site 1" },
      { value: "site2", text: "Site 2" },
      { value: "same", text: "They were the same" },
    ],
    gridClass: "three-choice",
    incorrectTitle: "Compare the two Leadbeater's Possum bars.",
    incorrectText: " Which site's bar is taller?",
  },
  {
    name: "difference",
    prompt:
      "What is the difference between the Site 1 and Site 2 Leadbeater's Possum averages?",
    answer: "5",
    choices: ["4", "5", "6"].map((v) => ({ value: v, text: v + " animals" })),
    gridClass: "three-choice",
    correctTitle: "Correct: the difference is 5 animals.",
    correctText: " Now scan all five pairs and look for equal-height bars.",
  },
  {
    name: "deer",
    prompt: "How many feral deer were found at site 1 compared to site 2?",
    answer: "zero-three",
    choices: [
      { value: "three-zero", text: "3 at site 1 and 0 at site 2" },
      { value: "equal", text: "Equal number at site 1 and site 2" },
      { value: "zero-three", text: "0 at site 1 and 3 at site 2" },
    ],
    gridClass: "three-choice",
    incorrectTitle: "Look at the feral deer bars.",
    incorrectText: " Compare the Site 1 and Site 2 values for feral deer.",
  },
];

// The more / less questions in the stop-and-think recap, in two groups with
// the site photos between them.
const MORE_LESS = [
  [
    {
      name: "possums",
      answer: "less",
      text: "Were the <strong>more</strong> or <strong>less</strong> Leadbeater's possums found at site 2?",
      image: IMG + "leadbeaters_possum_1.png",
      alt: "Leadbeater's possum",
    },
    {
      name: "deer",
      answer: "more",
      text: "Were there <strong>more</strong> or <strong>less</strong> feral deer found at site 2?",
      image: IMG + "male_deer_1.png",
      alt: "Feral deer",
    },
  ],
  [
    {
      name: "undergrowth",
      answer: "less",
      text: "Were there <strong>more</strong> or <strong>less</strong> plants in the undergrowth at site 2?",
      image: IMG + "undergrowth.png",
      alt: "Undergrowth",
    },
    {
      name: "trees",
      answer: "less",
      text: "Were there <strong>more</strong> or <strong>less</strong> old hollow-bearing trees at site 2?",
      image: IMG + "tree.png",
      alt: "Old hollow-bearing tree",
    },
  ],
];

// The more / less buttons only keep the "selected" look for a right pick.
const PICK_CLASSES = {
  selected: "mc-picked",
  correct: "selected-answer",
  incorrect: "try-again-choice",
};

const FINAL_VALUES = {
  site1: BOTH_SITES.map((item) => item.site1),
  site2: BOTH_SITES.map((item) => item.site2),
};

/* ---------- the steps ---------- */

const sliders = ref(null);
const checkMessage = ref("");
function onCheck({ allCorrect, firstWrong }) {
  if (allCorrect) {
    checkMessage.value = "";
    return;
  }
  const site = firstWrong?.set === "site2" ? "Site 2" : "Site 1";
  const animal = SLIDER_ROWS[firstWrong?.index ?? 0]?.label ?? "an animal";
  checkMessage.value = `Not quite. Check the ${site} bar for ${animal}. Compare its height with the average in the table, then press "Check both sites" again.`;
}
const analysis = ref(null);
const prediction = ref(null);
const stopCheck = ref(null);
const moreLess = ref(null);

const barsDone = computed(() => sliders.value?.isComplete ?? false);
const analysisDone = computed(
  () => barsDone.value && (analysis.value?.isComplete ?? false),
);
const predictionDone = computed(
  () => analysisDone.value && (prediction.value?.isComplete ?? false),
);
const finished = computed(
  () =>
    predictionDone.value &&
    (stopCheck.value?.pressed ?? false) &&
    (moreLess.value?.isComplete ?? false),
);

const values = computed(
  () =>
    sliders.value?.values ?? {
      site1: BOTH_SITES.map(() => 0),
      site2: BOTH_SITES.map(() => 0),
    },
);

// the gap marker appears once the "difference" question is answered right
const showDifference = computed(
  () => analysisDone.value || !!analysis.value?.solved.difference,
);

const sectionClass = computed(() =>
  barsDone.value
    ? "partd-analysis-mode"
    : `partd-edit-${sliders.value?.activeSet ?? "site1"}`,
);

/* ---------- scroll each new step into view ---------- */

const analysisPanel = ref(null);
watch(barsDone, async (done) => {
  if (!done) return;
  await nextTick();
  setTimeout(
    () =>
      analysisPanel.value?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      }),
    200,
  );
});
watch(analysisDone, async (done) => {
  if (!done) return;
  await nextTick();
  setTimeout(
    () =>
      prediction.value?.$el?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      }),
    180,
  );
});

defineExpose({ sectionClass });
</script>

<template>
  <div class="workbench partd-workbench">
    <Card class="partd-data-card"
      :background="{ color: 'bg--surface' }"
      :border="{ width: 'lg', radius: 'md' }"
      :shadow="{ size: 'sm' }"
      padding="md"
      margin="0"
    >
      <p>
        The average results for site 1 and site 2 are shown in the table below.
      </p>

      <div class="partd-table-wrap">
        <table
          class="practice-table partd-data-table"
          aria-label="Comparison of average animal counts at Site 1 and Site 2"
        >
          <caption>
            Table 3. Comparing number of animals at Site 1 and Site 2
          </caption>
          <thead>
            <tr>
              <th class="partd-blank-heading"></th>
              <th class="partd-unit-heading" colspan="2">
                Number of animals per hectare
              </th>
            </tr>
            <tr>
              <th>Type of animal</th>
              <th>Site 1</th>
              <th>Site 2</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in BOTH_SITES" :key="item.label">
              <td>{{ item.label }}</td>
              <td>{{ formatNumber(item.site1) }}</td>
              <td>{{ formatNumber(item.site2) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>

    <BarSliders
      ref="sliders"
      name="partd-sliders"
      class="graph-control-card partd-builder-card"
      :rows="SLIDER_ROWS"
      :sets="['site1', 'site2']"
      :set-labels="{ site1: 'Site 1', site2: 'Site 2' }"
      id-prefix="partDBar"
      controls-class="partd-builder-controls"
      check-label="Check both sites"
      hide-when-complete
      @check="onCheck"
    >
      <template #header>
        <h3>Build the bars for each animal in both sites</h3>
      </template>
      <Callout
        v-if="checkMessage && !barsDone"
        class="challenge-feedback try-again"
        role="status"
        :background="{ color: 'bg--danger' }"
        :accent="{ color: 'line--danger', left: 'xl' }"
        margin="lg 0 xl"
      >
        {{ checkMessage }}
      </Callout>
      <template #complete>
        <Callout
          class="partd-builder-complete"
          :background="{ color: 'bg--success' }"
          :accent="{ color: 'line--success', left: 'xl' }"
          padding="lg"
          margin="lg 0 0"
        >
          <strong>Both sites are on the graph.</strong><br />
          Each animal now has a Site 1 bar and a Site 2 bar, so you can compare
          the sites directly.
        </Callout>
      </template>
    </BarSliders>

    <Card class="graph-stage-card partd-graph-card"
      :background="{ color: 'bg--surface' }"
      :border="{ width: 'lg', radius: 'md' }"
      :shadow="{ size: 'sm' }"
      padding="lg"
      margin="0"
    >
      <div class="graph-stage-heading">
        <div>
          <h3>
            Average animal counts from spotlight surveys at Site 1 and Site 2
          </h3>
        </div>
      </div>

      <div class="partd-legend" aria-label="Graph key">
        <span class="partd-legend-item"
          ><span class="partd-swatch site1" aria-hidden="true"></span>Site
          1</span
        >
        <span class="partd-legend-item"
          ><span class="partd-swatch site2" aria-hidden="true"></span>Site
          2</span
        >
      </div>

      <PairedBarGraph
        svg-id="partDGraphSvg"
        :values="values"
        :show-difference="showDifference"
      />
    </Card>
  </div>

  <div
    v-if="barsDone"
    v-show="!analysisDone"
    ref="analysisPanel"
    class="partd-analysis-panel"
  >
    <AnalysisQuestions
      ref="analysis"
      name="partd-analysis"
      prefix="partd"
      progress-prefix="partc"
      :questions="QUESTIONS"
      :initial-feedback="{
        title: 'Start with the Leadbeater\'s Possum pair.',
        text: ' Which of its two bars is taller?',
      }"
    >
      <span class="challenge-step-label">Analyse the bar graph</span>
    </AnalysisQuestions>
  </div>

  <PredictionCheck
    v-if="analysisDone"
    ref="prediction"
    name="partd-prediction"
    prediction="When there is more forest <strong>understory</strong> the number of Leadbeater's possums will increase."
    answer="supported"
    :choices="[
      { value: 'supported', text: 'Supported' },
      { value: 'unsupported', text: 'Not supported' },
    ]"
    incorrect-title="Look at the evidence again."
    incorrect-text=" Site 1 had more understory and more Leadbeater's Possums than Site 2. Does that match the reasoned prediction?"
  />

  <StopAndCheck v-if="predictionDone" ref="stopCheck" name="partd-stop-check">
    <template #content>
      <p>
        Look at the pictures of each forest site. Then look at your bar graph
        showing numbers of each animal at each site.
      </p>
      <p>
        <strong>
          What might be causing the drop in Leadbeater's possum numbers between
          Site 1 and Site 2?
        </strong>
      </p>
    </template>

    <template #answer>
      <Card
        class="graph-stage-card partd-graph-card stop-and-check-graph"
        aria-hidden="true"
        :background="{ color: 'bg--surface' }"
        :border="{ width: 'lg', radius: 'md' }"
        :shadow="{ size: 'sm' }"
        padding="lg"
        margin="0"
      >
        <div class="graph-stage-heading">
          <div>
            <h3>
              Average animal counts from spotlight surveys at Site 1 and Site 2
            </h3>
          </div>
        </div>
        <div class="partd-legend" aria-label="Graph key">
          <span class="partd-legend-item"
            ><span class="partd-swatch site1" aria-hidden="true"></span>Site
            1</span
          >
          <span class="partd-legend-item"
            ><span class="partd-swatch site2" aria-hidden="true"></span>Site
            2</span
          >
        </div>
        <PairedBarGraph :values="FINAL_VALUES" />
      </Card>

      <MultipleChoice
        ref="moreLess"
        name="partd-more-less"
        :classes="PICK_CLASSES"
      >
        <template v-for="(group, g) in MORE_LESS" :key="g">
          <div class="more-less-question">
            <Card
              class="more-less-items"
              :background="{ color: 'bg--surface' }"
              :border="{ radius: 'sm' }"
              :shadow="{ size: 'md' }"
              :accent="{ color: 'line--success', top: 'lg' }"
              padding="md"
              margin="0 0 xs"
            >
              <McQuestion
                v-for="q in group"
                :key="q.name"
                :name="q.name"
                :answer="q.answer"
                class="more-less-item"
              >
                <p class="more-less-question-text" v-html="q.text"></p>
                <div class="circle-image-placeholder">
                  <img :src="q.image" :alt="q.alt" />
                </div>
                <div class="more-less-buttons">
                  <McChoice value="more" class="more-less-button"
                    >More</McChoice
                  >
                  <McChoice value="less" class="more-less-button"
                    >Less</McChoice
                  >
                </div>
              </McQuestion>
            </Card>
          </div>

          <div
            v-if="g === 0"
            class="more-less-site-images"
            aria-label="Site 1 and Site 2"
          >
            <div v-for="site in [1, 2]" :key="site" class="more-less-site-card">
              <h4>Site {{ site }}</h4>
              <div class="more-less-site-photo">
                <img
                  :src="`${IMG}site_${site}_day.png`"
                  :alt="`Daytime image of Site ${site}`"
                />
              </div>
            </div>
          </div>
        </template>
      </MultipleChoice>

      <Callout
        class="project-learn-block more-less-protect-block"
        :background="{ color: 'bg--info' }"
        :accent="{ color: 'line--info', left: 'xl' }"
        padding="lg"
        margin="0"
      >
        <h4>
          What can we do to protect Leadbeater's Possum? Open the protection
          guide to learn more.
        </h4>
        <Button
          class="project-resource-button"
          symbol="📄"
          @click="
            openPDF(
              asset('downloads/lesson5/protect-leadbeaters-possum.pdf'),
              'Protecting Leadbeater\'s Possum',
            )
          "
        >
          Open Protection Guide
        </Button>
      </Callout>
    </template>
  </StopAndCheck>

  <LessonEndCard
    v-if="finished"
    :lesson-number="5"
    :practiced="[
      'Collecting and displaying data in bar graphs',
      'Reading graphs to compare results between two sites',
    ]"
  />

  <div class="reset-button-container">
    <Button :is-reset="true" @click="emit('reset')" />
  </div>
</template>

<style scoped>
/* "table th.x" outranks the shared graph page styles' .practice-table th rules */
.partd-data-table th.partd-blank-heading {
  opacity: 0;
  border: none;
}
</style>

<style scoped>

.partd-data-card {
  margin-bottom: var(--margin--lg);
}

.partd-table-wrap {
  width: 100%;
  margin-top: var(--margin--md);
  overflow-x: auto;
}

.partd-data-table {
  width: 100%;
  min-width: 0;
  table-layout: fixed;
}

.partd-data-table :deep(th:first-child),
.partd-data-table :deep(td:first-child) {
  width: 48%;
  text-align: left;
  font-weight: var(--font-weight--bold);
}

.partd-data-table :deep(th:nth-child(2)),
.partd-data-table :deep(td:nth-child(2)) {
  background: color-mix(in srgb, var(--bg--accent--alt) 18%, transparent);
}

/* the header cell is purple, from graphs.css (.practice-table th:last-child) */
.partd-data-table :deep(td:nth-child(3)) {
  background: color-mix(in srgb, var(--bg--success) 62%, transparent);
}

.partd-builder-complete {
  line-height: 1.5;
}

.partd-builder-complete[hidden] {
  display: none !important;
}

.partd-graph-card {
  overflow: hidden;
  margin-top: var(--margin--lg);
}

.partd-swatch.site1 {
  background: var(--bg--accent--alt);
}

.partd-swatch.site2 {
  background: var(--bg--highlight--alt);
}

.partd-analysis-panel {
  margin-top: var(--margin--lg);
  background: linear-gradient(to bottom, var(--bg--surface), var(--bg--info) 220%);
}

.partd-analysis-panel[hidden],
:deep(.partd-analysis-question[hidden]),
:deep(.partd-complete-card[hidden]) {
  display: none !important;
}

@media (min-width: 900px) {
  /* Part D: full-width comparison table, then controls beside the graph. */
  .partd-workbench {
    display: grid;
    grid-template-columns: minmax(0, 0.7fr) minmax(0, 1.1fr);
    gap: var(--space--lg);
    align-items: start;
  }
  .partd-workbench > .partd-data-card {
    grid-column: 1 / -1;
    grid-row: 1;
    min-width: 0;
    margin: 0;
  }
  .partd-workbench > .partd-builder-card {
    grid-column: 1;
    grid-row: 2;
    min-width: 0;
    align-self: start;
  }
  .partd-workbench > .partd-graph-card {
    grid-column: 2;
    grid-row: 2;
    min-width: 0;
    align-self: start;
    padding: var(--padding--xl) var(--padding--xl) var(--padding--xl);
  }
}

@media (max-width: 899px) {
  .partd-graph-card {
    margin-top: var(--margin--lg);
  }
}

/* ==================================================
   PART D - STOP AND CHECK RECAP (graph reproduction,
   more/less questions, site image comparison)
   ================================================== */

.stop-and-check-graph {
  width: min(760px, 100%);
  margin: 0 auto var(--margin--xl);
}

/*
  partDRenderStopAndCheckGraph() clones #partDGraphSvg and strips its id
  (so there's never a duplicate id in the page), but that means the
  colour/opacity rules above that are scoped to "#partDGraphSvg ..." or
  to "#bar-compare.partd-analysis-mode #partDGraphSvg ..." don't reach
  the clone - without these, its bars fall back to the SVG default
  (black) fill. This recap graph only ever shows the finished
  comparison, so these just hard-code that end state rather than
  reproducing every interactive mode.
*/
.stop-and-check-graph :deep(.partd-site1-bar),
.stop-and-check-graph :deep(.partd-site2-bar) {
  stroke: var(--line);
  stroke-width: 3.5;
  opacity: 1;
}

.stop-and-check-graph :deep(.partd-site1-bar) {
  fill: var(--bg--accent--alt);
}

.stop-and-check-graph :deep(.partd-site2-bar) {
  fill: var(--bg--highlight--alt);
}

.stop-and-check-graph :deep(.partd-value-label) {
  font-size: var(--font-size--xs);
  font-weight: var(--font-weight--extrabold);
  text-anchor: middle;
  opacity: 1;
}

.more-less-question {
  margin: 0 0 var(--margin--xl);
  text-align: center;
}

.more-less-question-text {
  margin: 0 0 var(--margin--lg);
  font-weight: var(--font-weight--semibold);
}

.more-less-items {
  display: flex;
  justify-content: center;
  gap: var(--space--xl);
}

.more-less-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space--md);
}

.circle-image-placeholder {
  width: 96px;
  height: 96px;
  overflow: hidden;

  border: var(--border--md);
  border-radius: var(--radius--round);

  background: color-mix(in srgb, var(--bg--surface) 72%, transparent);
}

.circle-image-placeholder :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.more-less-buttons {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: var(--space--sm);
}

.more-less-button {
  min-width: 110px;
  padding: var(--padding--md) var(--padding--xl);

  color: var(--text);
  background: var(--bg--success);
  border: var(--border--md);
  border-radius: var(--radius--sm);
  box-shadow: var(--shadow--sm);

  font-family: inherit;
  font-size: var(--font-size--base);
  font-weight: var(--font-weight--bold);
  cursor: pointer;

  animation: var(--animation--pop-in);
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease,
    background 0.15s ease;
}

.more-less-button:hover {
  background: var(--bg--accent);
  transform: translateY(-2px);
  box-shadow: var(--shadow--md);
}

.more-less-button:active {
  transform: translateY(3px);
  box-shadow: none;
}

.more-less-button.selected-answer {
  color: var(--text--on-accent);
  background: var(--button--hover);
  box-shadow: none;
  transform: translateY(3px);
}

.more-less-button.selected-answer:hover {
  cursor: default;
}

.more-less-site-images {
  display: flex;
  justify-content: center;
  gap: var(--space--lg);
  margin-bottom: var(--margin--xl);
}

.more-less-site-card {
  flex: 1 1 0;
  min-width: 0;
  max-width: 400px;
  text-align: center;
}

.more-less-site-card :deep(h4) {
  margin: 0 0 var(--margin--sm);
  font-size: var(--font-size--base);
}

.more-less-site-photo {
  overflow: hidden;

  width: 100%;
  height: 200px;

  border: var(--border--md);
  border-radius: var(--radius--sm);
}

.more-less-site-photo :deep(img) {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

@media (max-width: 500px) {
  .more-less-site-photo :deep(img) {
    height: 100px;
  }
}

@media (max-width: 500px) {
  .more-less-items {
    gap: var(--space--lg);
  }
  .circle-image-placeholder {
    width: 76px;
    height: 76px;
  }
}

.more-less-protect-block {
  margin-top: var(--margin--xl);
  text-align: center;
}

.more-less-protect-block .project-resource-button {
  justify-content: center;
}
</style>
