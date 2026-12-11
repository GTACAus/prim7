<script setup>
// Load before the components: these styles keep the cascade order of the old stylesheet.
import { ref } from "vue";
import Button from "@/components/ui/Button.vue";
import { asset } from "@/utils/asset.js";
import { openPDF } from "@/composables/useModal.js";
import Page from "@/components/layout/Page.vue";
import Section from "@/components/layout/Section.vue";
import LessonIntro from "@/components/content/LessonIntro.vue";
import NumberLine from "@/components/lessons/lesson6/NumberLine.vue";
import LineGraph from "@/components/lessons/lesson6/LineGraph.vue";
import Media from "@/components/ui/Media.vue";
import {
  ELEPHANT,
  CONNIWINKS,
  YEAST,
  PLANTS,
} from "@/components/lessons/lesson6/lineGraphs.js";
import ContentBox from "@/components/ui/ContentBox.vue";
import Grid from "@/components/layout/Grid.vue";
import LessonEndCard from "@/components/content/LessonEndCard.vue";
import steviaPlantsImg from "@/assets/lesson6/stevia-plants.png";
import tideAnimationGif from "@/assets/lesson6/tide-animation-slow.gif";
import highTideImg from "@/assets/lesson6/high-tide.jpg";
import lowTideImg from "@/assets/lesson6/low-tide.jpg";
import quadratCarryImg from "@/assets/lesson6/quadrat-carry.png";
import quadratPlaceImg from "@/assets/lesson6/quadrat-place.png";
import yeastExperimentImg from "@/assets/lesson6/yeast-experiment.png";

// Terms shown in the vocabulary modal: { word: description }
const glossary = {
  Graph:
    "A visual way of showing data so patterns, comparisons and relationships are easier to see.",
  "X-axis":
    "The horizontal axis. In a fair test line graph, this often shows the independent variable — what was changed.",
  "Y-axis":
    "The vertical axis. In a fair test graph, this often shows the dependent variable — what was measured.",
  "Line graph":
    "A graph that uses points and lines to show how a measured value changes across ordered or continuous values.",
  "Continuous variable":
    "A variable that can take any value within a range, such as distance, time or temperature.",
  "Discrete variable":
    "A variable that has separate possible values, such as the number of snails in a quadrat.",
  Quadrat:
    "A square used to study plants or animals in a particular area. In this lesson it measures 1 m by 1 m.",
  "Bar graph":
    "A graph that uses separate bars to compare amounts across different categories.",
};

// Learning objective and success criteria shown in the lesson intro
const objective =
  "We are learning how to <strong>construct and interpret a line graph</strong>.";
const criteria = [
  "I can describe what the <strong>x-axis</strong> and <strong>y-axis</strong> show.",
  "I can <strong>plot points</strong> on the graph and <strong>connect them with a line</strong>.",
  "I can describe <strong>trends or patterns</strong> in line graphs.",
];

// The three steps in the intro's "When do scientists use a line graph?" card
const graphSteps = [
  {
    title: "On the horizontal x-axis:",
    points: [
      "The variable you change or investigate, such as distance or temperature. For changes over time, use time.",
    ],
  },
  {
    title: "On the vertical y-axis:",
    points: [
      "The dependent variable — what you measure or count. Use the average if the test is repeated.",
    ],
  },
  {
    title: "Plot and connect the data points",
    points: [
      "Plot each pair of values, then connect neighbouring points with a line to show the pattern.",
    ],
  },
  {
    title: "Give your graph a title",
    points: ["The title tells us what the graph shows."],
  },
];

// Sections of the page. Order defines the unlock chain.
const sections = [
  { id: "marine-snail-context", title: "Victorian Marine Snails" },
  { id: "number-line-activity", title: "From counts to a line graph" },
  { id: "line-graph-elephant", title: "Marine Biology Fair Test 1" },
  { id: "line-graph-conniwinks", title: "Marine Biology Fair Test 2" },
  { id: "line-graph-yeast", title: "Fair Test: Temperature and Yeast Growth" },
  { id: "line-graph-plants", title: "Plotting Time on the x-axis" },
];

// Testable question and reasoned prediction above each line graph
const questions = {
  elephant: {
    aria: "Elephant snail fair test question and prediction",
    question:
      "How does the distance from the low tide mark affect the number of elephant snails on the rock platform?",
    prediction:
      "As the distance from the low tide mark increases, the number of elephant snails decreases.",
    reason:
      "Elephant snails can dry out, so they may be more common near the water.",
  },
  conniwinks: {
    aria: "Striped conniwinks fair test question and prediction",
    question:
      "How does the distance from the low tide mark affect the number of striped conniwinks on the rock platform?",
    prediction:
      "As the distance from the low tide mark increases, the number of striped conniwinks decreases.",
    reason:
      "Striped conniwinks can dry out, so they may be more common near the water.",
  },
  yeast: {
    aria: "Yeast fair test question and prediction",
    question: "How does temperature affect yeast growth?",
    prediction: "As the temperature increases, the growth of yeast increases.",
    reason: "Warmth can help yeast grow.",
  },
  plants: {
    aria: "Stevia plant fair test question and prediction",
    question:
      "What is the effect of the amount of water on Stevia plant height?",
    prediction:
      "Increasing the amount of water increases the height of the plant.",
    reason: "Plants need water to grow.",
  },
};

// Each line graph's reset button clears everything in its section.
// Show the tide animation by default; students can choose the still images.
// Respect reduced-motion preferences without changing the investigation itself.
const showTideAnimation = ref(
  typeof window === "undefined" ||
    !window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches,
);
const elephantSection = ref(null);
const conniwinksSection = ref(null);
const yeastSection = ref(null);
const plantsSection = ref(null);
const plants = ref(null);
</script>

<template>
  <!-- Page renders the vocabulary modal and the hidden teacher menu
       (opened by clicking the lesson title five times). -->
  <Page
    lessonId="lesson6"
    title="Lesson 6 - Using Line Graphs to Visualise Data"
    :sections="sections"
    :glossary="glossary"
  >
    <!-- ==================================================
         LESSON INTRODUCTION
         ================================================== -->
    <template #lesson-intro>
      <LessonIntro
        label="Lesson 6"
        title="Using Line Graphs to Visualise Data"
        :objective="objective"
        :criteria="criteria"
      >
        <template #actions>
          <Button
            class="lesson6-variables-resource"
            symbol="📄"
            @click="
              openPDF(
                asset('downloads/lesson6/discrete-continuous-variables.pdf'),
                'Discrete and Continuous Variables',
              )
            "
          >
            Discrete and Continuous Variables
          </Button>
        </template>

        <template #observation>
          <h2>Drawing a line graph</h2>

          <div class="formula-card">
            <div
              v-for="(step, i) in graphSteps"
              :key="step.title"
              class="formula-step"
            >
              <div class="formula-step-number">{{ i + 1 }}</div>
              <div>
                <strong>{{ step.title }}</strong>
                <ul>
                  <li v-for="point in step.points" :key="point">{{ point }}</li>
                </ul>
              </div>
            </div>
          </div>
        </template>
      </LessonIntro>
    </template>

    <template #sections>
      <!-- Lesson overview: a standalone card, outside the intro and unlock chain. -->
      <ContentBox
        tag="section"
        class="lesson6-overview"
        aria-label="Lesson fair tests"
      >
        <p>
          In this lesson, you will construct and interpret line graphs for three
          fair tests:
        </p>
        <ol>
          <li>
            How does the number of marine snails differ from low tide to high
            tide?
          </li>
          <li>How does temperature affect the growth of yeast?</li>
          <li>Does the amount of water affect the height of plants?</li>
        </ol>
      </ContentBox>

      <!-- ==================================================
           MARINE-SNAIL CONTEXT
           ================================================== -->
      <Section name="marine-snail-context">
        <p class="lesson6-prose">
          <strong>You are a marine biologist.</strong> Your task is to explore
          how the number of each type of snail changes from low tide to high
          tide.
        </p>
        <div class="lesson6-tide-presentation">
          <figure v-if="showTideAnimation" class="lesson6-tide-animation">
            <div class="lesson6-tide-scene">
              <img
                :src="tideAnimationGif"
                alt="Animation showing the sea covering and uncovering the rock platform as the tide changes"
              />
              <div class="lesson6-tide-marks" aria-hidden="true">
                <span>Low tide mark</span><span>High tide mark</span>
              </div>
            </div>
            <figcaption class="lesson6-tide-captions">
              <p>
                <strong>Low tide</strong> · The water level is low and more of
                the rock platform is exposed.
              </p>
              <p>
                <strong>High tide</strong> · The water level is high and more of
                the rock platform is covered.
              </p>
            </figcaption>
          </figure>
          <div v-else class="lesson6-tides">
            <figure>
              <img :src="lowTideImg" alt="Rock platform exposed at low tide" />
              <figcaption>
                <strong>Low tide</strong> · The water level is low and more of
                the rock platform is exposed.
              </figcaption>
            </figure>
            <figure>
              <img
                :src="highTideImg"
                alt="Water covering more of the rock platform at high tide"
              />
              <figcaption>
                <strong>High tide</strong> · The water level is high and more of
                the rock platform is covered.
              </figcaption>
            </figure>
          </div>
          <button
            type="button"
            class="lesson6-tide-switch"
            @click="showTideAnimation = !showTideAnimation"
          >
            {{
              showTideAnimation ? "View still images" : "Watch the tide change"
            }}
          </button>
        </div>
        <div class="lesson6-concept lesson6-survey-method">
          <div
            class="lesson6-quadrat-sequence"
            role="img"
            aria-label="The marine biologist carries the quadrat, places it on the rock platform, and counts snails inside its one metre by one metre square."
          >
            <div class="lesson6-quadrat-pose lesson6-quadrat-carry">
              <img :src="quadratCarryImg" alt="" />
            </div>
            <svg
              class="lesson6-quadrat-arrow"
              viewBox="0 0 20 20"
              aria-hidden="true"
            >
              <path
                d="M3 10h13m-5-5 5 5-5 5"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            <div class="lesson6-quadrat-pose lesson6-quadrat-place">
              <img :src="quadratPlaceImg" alt="" />
            </div>
            <svg
              class="lesson6-quadrat-arrow"
              viewBox="0 0 20 20"
              aria-hidden="true"
            >
              <path
                d="M3 10h13m-5-5 5 5-5 5"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            <div class="lesson6-quadrat-diagram">
              <div class="lesson6-square">
                <span class="lesson6-dim-top">1 m</span
                ><span class="lesson6-dim-side">1 m</span><strong>1 m²</strong>
              </div>
            </div>
          </div>
          <div class="lesson6-concept-copy">
            <h3>Count in a 1 m² quadrat</h3>
            <p>
              Move from low tide towards high tide. Every 5 m, count the snails
              within a 1 m × 1 m square, called a quadrat.
            </p>
          </div>
        </div>
      </Section>

      <!-- ==================================================
           EXPLORE THE ROCK PLATFORM (number line)
           ================================================== -->
      <Section name="number-line-activity" :show-complete-note="false">
        <NumberLine />
      </Section>

      <!-- ==================================================
           LINE GRAPH: TURN A DATA TABLE INTO A GRAPH
           ================================================== -->
      <Section
        ref="elephantSection"
        name="line-graph-elephant"
        class="lesson6-fair-test"
      >
        <p class="lesson6-prose">
          Three students each planned a fair test to count elephant snails from
          low tide to high tide on the rock platform. They developed a testable
          question and made a reasoned prediction.
        </p>
        <Grid
          :cols="2"
          gap="sm"
          class="project-question-grid"
          :aria-label="questions.elephant.aria"
        >
          <div class="project-question-card">
            <h4>Testable question</h4>
            <p>
              <strong>{{ questions.elephant.question }}</strong>
            </p>
          </div>
          <div class="project-question-card">
            <h4>Reasoned prediction</h4>
            <p>
              <strong>{{ questions.elephant.prediction }}</strong>
              {{ questions.elephant.reason }}
            </p>
          </div>
        </Grid>

        <p class="lesson6-prose">
          Each student counted elephant snails in 1 m² quadrats every 5 m, from
          the low tide mark towards high tide. They recorded their results in
          Table 1.
        </p>

        <LineGraph :graph="ELEPHANT" @reset="elephantSection?.reset()" />
      </Section>

      <!-- ==================================================
           YOUR TURN - STRIPED CONNIWINKS
           ================================================== -->
      <Section
        ref="conniwinksSection"
        name="line-graph-conniwinks"
        class="lesson6-fair-test"
      >
        <p class="lesson6-prose">
          Three students each planned a similar fair test to count striped
          conniwinks from low tide to high tide on the rock platform. They
          developed a testable question and made a reasoned prediction.
        </p>
        <Grid
          :cols="2"
          gap="sm"
          class="project-question-grid"
          :aria-label="questions.conniwinks.aria"
        >
          <div class="project-question-card">
            <h4>Testable question</h4>
            <p>
              <strong>{{ questions.conniwinks.question }}</strong>
            </p>
          </div>
          <div class="project-question-card">
            <h4>Reasoned prediction</h4>
            <p>
              <strong>{{ questions.conniwinks.prediction }}</strong>
              {{ questions.conniwinks.reason }}
            </p>
          </div>
        </Grid>

        <p class="lesson6-prose">
          Each student counted striped conniwinks in 1 m² quadrats at the same
          five distances. They recorded their results in Table 2. Follow the
          same procedure to draw your line graph.
        </p>

        <LineGraph :graph="CONNIWINKS" @reset="conniwinksSection?.reset()" />
      </Section>

      <!-- ==================================================
           PRACTISE - YEAST
           ================================================== -->
      <Section
        ref="yeastSection"
        name="line-graph-yeast"
        class="lesson6-fair-test"
      >
        <p class="lesson6-prose">
          The students planned a fair test exploring yeast at different
          temperatures. They developed a testable question and made a reasoned
          prediction.
        </p>
        <Grid
          :cols="2"
          gap="sm"
          class="project-question-grid"
          :aria-label="questions.yeast.aria"
        >
          <div class="project-question-card">
            <h4>Testable question</h4>
            <p>
              <strong>{{ questions.yeast.question }}</strong>
            </p>
          </div>
          <div class="project-question-card">
            <h4>Reasoned prediction</h4>
            <p>
              <strong>{{ questions.yeast.prediction }}</strong>
              {{ questions.yeast.reason }}
            </p>
          </div>
        </Grid>

        <p class="lesson6-prose">
          The students tested yeast at five temperatures. They used equal
          amounts of yeast, sugar and water, and balloons of the same size.
          After one hour, they measured the circumference of each balloon (the
          distance around it). They repeated the test three times and recorded
          their results in Table 3.
        </p>

        <Media
          class="lesson6-illustration"
          :src="yeastExperimentImg"
          alt="Diagram of the yeast, sugar, water and balloon fair-test experiment"
        />

        <aside class="lesson6-concept">
          <h3>What does balloon size tell us?</h3>
          <p>
            Yeast use sugar and release <strong>carbon dioxide gas</strong>. The
            balloon collects this gas. Its size gives us a clue to how active
            the yeast are. It does not measure yeast growth directly.
          </p>
        </aside>

        <LineGraph :graph="YEAST" @reset="yeastSection?.reset()" />
      </Section>

      <!-- ==================================================
           SPECIAL CASE - TIME ON THE X-AXIS
           ================================================== -->
      <Section
        ref="plantsSection"
        name="line-graph-plants"
        class="lesson6-fair-test"
        :class="{ 'plant-graph-complete': plants?.complete }"
      >
        <p class="lesson6-prose">
          The students planned a fair test to explore how the amount of water
          affects Stevia plant height. They developed a testable question and
          made a reasoned prediction.
        </p>

        <Grid
          :cols="2"
          gap="sm"
          class="project-question-grid"
          :aria-label="questions.plants.aria"
        >
          <div class="project-question-card">
            <h4>Testable question</h4>
            <p>
              <strong>{{ questions.plants.question }}</strong>
            </p>
          </div>
          <div class="project-question-card">
            <h4>Reasoned prediction</h4>
            <p>
              <strong>{{ questions.plants.prediction }}</strong>
              {{ questions.plants.reason }}
            </p>
          </div>
        </Grid>

        <p class="lesson6-prose">
          The students grew six Stevia plants in two groups. One group received
          100 mL of water twice per week and the other received 300 mL twice per
          week. They measured plant height over 60 days and recorded their
          results in Tables 4 and 5.
        </p>

        <Media
          class="lesson6-illustration"
          :src="steviaPlantsImg"
          alt="Six Stevia plants split between 100 mL and 300 mL watering conditions"
        />

        <aside class="lesson6-concept">
          <h3>Why is time on the x-axis?</h3>
          <p>
            In this fair test, the amount of water is the
            <strong>independent variable</strong> — what the students changed.
            Plant height is the <strong>dependent variable</strong> — what they
            measured.
          </p>
          <p>
            Because plant height was measured over time, put
            <strong>time on the x-axis</strong>, even though it is not the
            independent variable. Draw
            <strong>two lines on the same graph</strong>, one for each watering
            condition.
          </p>
        </aside>

        <LineGraph
          ref="plants"
          :graph="PLANTS"
          @reset="plantsSection?.reset()"
        />

        <LessonEndCard
          v-if="plants?.predictionComplete"
          :lesson-number="6"
          :practiced="[
            'Plotting and joining points on a line graph',
            'Describing trends as a variable changes over time',
          ]"
        />
      </Section>
    </template>
  </Page>
</template>

<style>
[data-page="lesson6"] {
  /* Slightly larger numbers on the x- and y-axes */
  :is(
      #lineGraphElephantSvg,
      #lineGraphConniwinksSvg,
      #lineGraphYeastSvg,
      #lineGraphPlantsSvg
    )
    .tick-label {
    font-size: 14px;
    font-weight: 700;
  }

  /* Keep all line-graph data tables compact and easy to scan. */
  :is(
      #line-graph-elephant,
      #line-graph-conniwinks,
      #line-graph-yeast,
      #line-graph-plants
    )
    .linegraph-data-table {
    width: min(820px, 100%);
    margin: 0 auto;
    table-layout: fixed;
  }

  /* First column gets a little more room, but stays centred.
     The remaining four columns share the rest evenly. */
  :is(
      #line-graph-elephant,
      #line-graph-conniwinks,
      #line-graph-yeast,
      #line-graph-plants
    )
    .linegraph-data-table
    th:first-child,
  :is(
      #line-graph-elephant,
      #line-graph-conniwinks,
      #line-graph-yeast,
      #line-graph-plants
    )
    .linegraph-data-table
    td:first-child {
    width: 28%;
    text-align: center;
    vertical-align: middle;
  }

  :is(
      #lineGraphElephantSvg,
      #lineGraphConniwinksSvg,
      #lineGraphYeastSvg,
      #lineGraphPlantsSvg
    )
    .linegraph-path {
    fill: none;
    stroke: var(--purple);
    stroke-width: 5;
    stroke-linecap: round;
    stroke-linejoin: round;
    pointer-events: none;
  }

  :is(
      #lineGraphElephantSvg,
      #lineGraphConniwinksSvg,
      #lineGraphYeastSvg,
      #lineGraphPlantsSvg
    )
    .linegraph-point {
    fill: var(--orange);
    stroke: var(--charcoal);
    stroke-width: 3;
    transform-box: fill-box;
    transform-origin: center;
    animation: graphPointPop 0.35s ease-out;
  }

  :is(
      #lineGraphElephantSvg,
      #lineGraphConniwinksSvg,
      #lineGraphYeastSvg,
      #lineGraphPlantsSvg
    )
    .linegraph-point.connectable {
    cursor: pointer;
  }

  :is(
      #lineGraphElephantSvg,
      #lineGraphConniwinksSvg,
      #lineGraphYeastSvg,
      #lineGraphPlantsSvg
    )
    .linegraph-point.connectable:hover,
  :is(
      #lineGraphElephantSvg,
      #lineGraphConniwinksSvg,
      #lineGraphYeastSvg,
      #lineGraphPlantsSvg
    )
    .linegraph-point.connectable:focus {
    fill: var(--yellow);
    stroke: var(--purple);
    outline: none;
  }

  :is(
      #lineGraphElephantSvg,
      #lineGraphConniwinksSvg,
      #lineGraphYeastSvg,
      #lineGraphPlantsSvg
    )
    .linegraph-point.connected {
    fill: var(--soft-green);
    stroke: var(--green);
    stroke-width: 4;
  }

  :is(
      #lineGraphElephantSvg,
      #lineGraphConniwinksSvg,
      #lineGraphYeastSvg,
      #lineGraphPlantsSvg
    )
    .linegraph-point.connect-error {
    fill: var(--soft-orange);
    stroke: var(--orange);
    stroke-width: 4;
  }

  :is(#lineGraphConniwinksSvg, #lineGraphYeastSvg, #lineGraphPlantsSvg) {
    cursor: crosshair;
    touch-action: none;
  }

  #lineGraphPlantsSvg .plant-line-100 {
    stroke: var(--purple);
  }

  #lineGraphPlantsSvg .plant-line-300 {
    stroke: var(--green);
  }

  /* The survey is one integrated workspace, already inside a Section. Remove its
     redundant outer frame, without altering the rock/quadrat/graph layout. Keep
     data and graph cards as distinct work surfaces, but not full-section shadows.
     These page-scoped rules stay local to Lesson 6. */
  #number-line-activity .number-line-workspace {
    background: transparent;
    border-color: transparent;
    box-shadow: none;
    padding: 20px;
    margin: 0;
    border-width: 2px;
  }
  #number-line-activity .number-line-workspace > .activity-instruction {
    margin: -20px -20px 16px;
    font-size: 1rem;
    line-height: 1.55;
    color: var(--muted);
  }
  .lesson6-fair-test .linegraph-data-card,
  .lesson6-fair-test .partb-control-panel,
  .lesson6-fair-test .partb-graph-card {
    box-shadow: none;
    border-width: 2px;
    border-radius: 14px;
  }
  .lesson6-fair-test .partb-construction-stage {
    margin-top: 16px;
  }
  .lesson6-fair-test .partb-construction-grid {
    gap: 16px;
  }
  .lesson6-fair-test .linegraph-data-card > p,
  .lesson6-fair-test .linegraph-axis-instruction {
    font-size: 1rem;
    line-height: 1.55;
  }
  .lesson6-fair-test .linegraph-data-card > p {
    margin: 0 0 12px;
  }
  .lesson6-fair-test .linegraph-table-title,
  .lesson6-fair-test .graph-stage-heading h3 {
    color: var(--text);
  }
  .lesson6-fair-test .linegraph-data-card .linegraph-table-title {
    margin: 0 0 8px;
    font-size: 1.1rem;
    line-height: 1.35;
  }
  .lesson6-fair-test .prediction-check {
    box-shadow: none;
    border-width: 2px;
    border-top-width: 7px;
    border-radius: 14px;
  }

  /* Question and prediction cards are intentionally retained: their different
     accent colours identify different parts of the scientific inquiry process. */
  .lesson6-fair-test .project-question-grid {
    margin: 0 0 16px;
  }
  .lesson6-fair-test .project-question-card {
    color: var(--muted);
  }
  .lesson6-fair-test .project-question-card h4 {
    color: var(--text);
    font-size: 1rem;
    line-height: 1.35;
  }
  .lesson6-fair-test .project-question-card p {
    font-size: 1rem;
    line-height: 1.55;
  }
  .lesson6-fair-test .project-question-card p strong {
    color: var(--text);
  }

  /* Keep all five column headings legible. At very small widths the existing
     table wrapper scrolls instead of clipping a heading or squeezing digits. */
  @media (max-width: 520px) {
    .lesson6-fair-test .linegraph-data-table {
      min-width: 280px;
    }
    .lesson6-fair-test .linegraph-data-table :is(th, td) {
      padding: 8px 2px;
      font-size: 0.8rem;
      line-height: 1.3;
    }
  }
}
</style>

<style scoped>
/* Lesson 6 visual hierarchy. Main section and intro cards are the shared PRIM7
   ContentBoxes. Narrative is not another card. Concept callouts, illustrations,
   and workspaces are lighter inset surfaces. Keep the existing interactive
   graph geometry, cue colours, and controls. */
.lesson6-variables-resource {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  max-width: 100%;
  margin: 0;
  --padding: 10px 16px;
  font-size: 0.95rem;
  line-height: 1.35;
  text-align: center;
}
.lesson6-overview,
.lesson6-prose,
.lesson6-concept,
.lesson6-tides figcaption {
  font-size: 1rem;
  line-height: 1.55;
  color: var(--muted);
  text-align: left;
}
.lesson6-overview {
  margin: 24px 0 20px;
}
.lesson6-overview p {
  margin: 0 0 10px;
}
.lesson6-overview ol {
  margin: 0;
  padding-left: 1.6em;
  list-style: decimal;
}
.lesson6-overview li + li {
  margin-top: 5px;
}
.lesson6-prose {
  margin: 0 0 16px;
}
.lesson6-prose strong,
.lesson6-concept strong,
.lesson6-tides figcaption strong {
  color: var(--text);
}

/* Images get a quiet frame rather than a second full section shadow. */
.lesson6-tides {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin: 0 0 16px;
}
.lesson6-tides figure {
  margin: 0;
  border: var(--border--md);
  border-radius: 14px;
  overflow: hidden;
  background: var(--surface);
}
.lesson6-tides img {
  display: block;
  width: 100%;
  height: auto;
}
.lesson6-tides figcaption {
  padding: 12px 14px;
}
.lesson6-tide-presentation {
  margin: 0 0 16px;
}
.lesson6-tide-presentation .lesson6-tides {
  margin: 0 0 6px;
}
.lesson6-tide-animation {
  margin: 0 auto 6px;
  border: var(--border-medium);
  border-radius: 14px;
  overflow: hidden;
  background: var(--surface);
}
.lesson6-tide-scene {
  position: relative;
}
.lesson6-tide-scene img {
  display: block;
  width: 100%;
  height: auto;
}
.lesson6-tide-marks {
  position: absolute;
  left: 10px;
  right: 10px;
  top: 10px;
  display: flex;
  justify-content: space-between;
  gap: 8px;
  pointer-events: none;
}
.lesson6-tide-marks span {
  padding: 4px 9px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.94);
  color: #30332f;
  font-weight: 700;
  font-size: clamp(0.7rem, 1.4vw, 0.92rem);
}
.lesson6-tide-captions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  padding: 10px 14px;
  color: var(--muted);
  font-size: 1rem;
  line-height: 1.55;
}
.lesson6-tide-captions p {
  margin: 0;
}
.lesson6-tide-captions strong {
  color: var(--text);
}
.lesson6-tide-switch {
  background: transparent;
  border: 0;
  padding: 5px 0;
  font: inherit;
  font-weight: 650;
  color: var(--text);
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}
.lesson6-fair-test .lesson6-illustration,
.lesson6-tide-details .lesson6-illustration {
  margin: 0 0 16px;
  border: var(--border--md);
  border-radius: 14px;
  box-shadow: none;
  width: min(880px, 100%);
}
@media (max-width: 650px) {
  .lesson6-tide-captions {
    grid-template-columns: 1fr;
    gap: 6px;
    padding: 10px;
  }
  .lesson6-tide-marks {
    top: 5px;
    left: 5px;
    right: 5px;
  }
  .lesson6-tide-marks span {
    padding: 3px 5px;
  }
}

/* The same pale blue treatment marks a scientific idea needed for the next task. */
.lesson6-concept {
  margin: 0 0 16px;
  padding: 14px 16px;
  background: color-mix(in srgb, var(--soft-blue) 48%, var(--surface));
  border: 1px solid color-mix(in srgb, var(--line) 40%, var(--surface));
  border-left: 4px solid var(--blue);
  border-radius: var(--border--sm);
}
.lesson6-concept h3 {
  margin: 0 0 5px;
  color: var(--text);
  font-size: 1rem;
  line-height: 1.35;
  font-weight: 700;
}
.lesson6-concept p {
  margin: 0;
}
.lesson6-concept p + p {
  margin-top: 8px;
}
.lesson6-survey-method {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 0;
}
.lesson6-concept-copy {
  min-width: 0;
}
/* Reuse still poses from the survey's scientist artwork, so the square
   in the explanation is recognisable as the physical sampling frame. */
.lesson6-quadrat-sequence {
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) 18px minmax(0, 1fr) 18px minmax(
      0,
      1.14fr
    );
  align-items: center;
  gap: 4px;
  flex: 0 1 344px;
  width: min(344px, 100%);
  min-width: 0;
}
.lesson6-quadrat-pose {
  display: flex;
  justify-content: center;
  align-items: flex-end;
  height: 132px;
  min-width: 0;
}
.lesson6-quadrat-pose img {
  display: block;
  width: auto;
  max-width: 100%;
  height: auto;
  max-height: 100%;
  object-fit: contain;
}
.lesson6-quadrat-place img {
  max-height: 94px;
}
.lesson6-quadrat-arrow {
  display: block;
  width: 18px;
  height: 18px;
  color: #607d6e;
}
.lesson6-quadrat-diagram {
  display: flex;
  justify-content: center;
  min-width: 0;
  padding: 22px 24px 5px 0;
}
.lesson6-square {
  position: relative;
  width: min(76px, 100%);
  min-width: 0;
  aspect-ratio: 1;
  border: 3px solid #607d6e;
  background: repeating-linear-gradient(
    45deg,
    #edf3e9,
    #edf3e9 9px,
    #e5eee1 9px,
    #e5eee1 18px
  );
  display: grid;
  place-items: center;
}
.lesson6-dim-top,
.lesson6-dim-side {
  position: absolute;
  font-size: 0.82rem;
  font-weight: 700;
}
.lesson6-dim-top {
  bottom: 100%;
  left: 0;
  width: 100%;
  text-align: center;
  margin-bottom: 4px;
  border-bottom: 1px solid #607d6e;
}
.lesson6-dim-side {
  left: 100%;
  top: 50%;
  margin-left: 5px;
  transform: translateY(-50%);
  white-space: nowrap;
}

/* Keep the existing reset spacing, graph scales, responsive chart labels, and
   action feedback; they are purposeful and have already been tuned. */
@media (max-width: 650px) {
  .lesson6-tides {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  .lesson6-survey-method {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  .lesson6-quadrat-sequence {
    flex: none;
    align-self: center;
  }
  .lesson6-concept {
    padding: 12px;
  }
  .lesson6-overview {
    margin-top: 16px;
  }
}
@media (max-width: 380px) {
  .lesson6-quadrat-sequence {
    grid-template-columns: minmax(0, 0.8fr) 13px minmax(0, 1fr) 13px minmax(
        0,
        1.14fr
      );
    gap: 3px;
  }
  .lesson6-quadrat-pose {
    height: 112px;
  }
  .lesson6-quadrat-place img {
    max-height: 78px;
  }
  .lesson6-quadrat-arrow {
    width: 13px;
  }
  .lesson6-quadrat-diagram {
    padding-right: 22px;
  }
  .lesson6-dim-top,
  .lesson6-dim-side {
    font-size: 0.72rem;
  }
  .lesson6-square strong {
    font-size: 0.83rem;
  }
}
</style>
