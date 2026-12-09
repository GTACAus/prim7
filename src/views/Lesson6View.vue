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
  "Continuous variable": "A variable that can take any value within a range, such as distance, time or temperature.",
  "Discrete variable": "A variable that has separate possible values, such as the number of snails in a quadrat.",
  Quadrat: "A square used to study plants or animals in a particular area. In this lesson it measures 1 m by 1 m.",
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
  { title: "On the horizontal x-axis:", points: ["The variable you change or investigate, such as distance or temperature. For changes over time, use time."] },
  { title: "On the vertical y-axis:", points: ["The dependent variable — what you measure or count. Use the average if the investigation is repeated."] },
  { title: "Plot and connect the data points", points: ["Plot each pair of values, then connect neighbouring points with a line to show the pattern."] },
  { title: "Give your graph a title", points: ["The title tells us what the graph shows."] },
];

// Sections of the page. Order defines the unlock chain.
const sections = [
  { id: "marine-snail-context", title: "Victorian Marine Snails" },
  { id: "number-line-activity", title: "Let’s collect some data" },
  { id: "line-graph-elephant", title: "Marine Biology Fair Test 1" },
  { id: "line-graph-conniwinks", title: "Marine Biology Fair Test 2" },
  { id: "line-graph-yeast", title: "Investigating the Effect of Temperature" },
  { id: "line-graph-plants", title: "Plotting Time on the x-axis" },
];

// Testable question and reasoned prediction above each line graph
const questions = {
  elephant: {
    aria: "Elephant snail investigation question and prediction",
    question:
      "How does the distance from the low tide mark affect the number of elephant snails on the rock platform?",
    prediction:
      "As the distance from the low tide mark increases, the number of elephant snails decreases.",
    reason:
      "Elephant snails are large marine snails and risk drying out, so they prefer being close to the water.",
  },
  conniwinks: {
    aria: "Striped conniwinks investigation question and prediction",
    question:
      "How does the distance from the low tide mark affect the number of striped conniwinks on the rock platform?",
    prediction:
      "As the distance from the low tide mark increases, the number of striped conniwinks decreases.",
    reason:
      "Striped conniwinks are marine snails and risk drying out, so they prefer being close to the water.",
  },
  yeast: {
    aria: "Yeast investigation question and prediction",
    question: "How does temperature affect yeast growth?",
    prediction:
      "As the temperature increases, the growth of yeast increases.",
    reason: "Living things like warmth, so warmth helps yeast to grow.",
  },
  plants: {
    aria: "Stevia plant investigation question and prediction",
    question: "What is the effect of the amount of water on Stevia plant height?",
    prediction:
      "Increasing the amount of water increases the height of the plant.",
    reason: "This is because the plant needs water to expand and grow.",
  },
};

// Each line graph's reset button clears everything in its section.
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
            @click="openPDF(asset('downloads/lesson6/discrete-continuous-variables.pdf'), 'Discrete and Continuous Variables')"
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
      <ContentBox tag="section" class="lesson6-overview" aria-label="Lesson investigations">
        <p>In this lesson, you will construct and interpret line graphs to investigate three questions:</p>
        <ol>
          <li>How does the number of marine snails differ from low tide to high tide?</li>
          <li>How does temperature affect the growth of yeast?</li>
          <li>Does the amount of water affect the height of plants?</li>
        </ol>
      </ContentBox>

      <!-- ==================================================
           MARINE-SNAIL CONTEXT
           ================================================== -->
      <Section name="marine-snail-context">
        <ContentBox>
          <p>
            <strong>You are a marine biologist.</strong> Your task is to explore how the number of each type of snail changes from low tide to high tide.
          </p>
        </ContentBox>
        <div class="lesson6-tides">
          <figure><img :src="lowTideImg" alt="Rock platform exposed at low tide" /><figcaption><strong>Low tide</strong> · The water level is low and more of the rock platform is exposed.</figcaption></figure>
          <figure><img :src="highTideImg" alt="Water covering more of the rock platform at high tide" /><figcaption><strong>High tide</strong> · The water level is high and more of the rock platform is covered.</figcaption></figure>
        </div>
        <details class="lesson6-tide-details"><summary>Watch the tide change</summary>
          <Media class="spaced-block" :src="tideAnimationGif" alt="Animation of the water covering and uncovering the rock platform" />
        </details>
        <div class="lesson6-survey-method">
          <div class="lesson6-quadrat-diagram" aria-label="One metre by one metre square quadrat, area one square metre"><div class="lesson6-square"><span class="lesson6-dim-top">1 m</span><span class="lesson6-dim-side">1 m</span><strong>1 m²</strong></div></div>
          <div><strong>Count in a 1 m² quadrat</strong><p>Move from low tide towards high tide. Every 5 m, count the snails within a 1 m × 1 m square, called a quadrat.</p></div>
        </div>
      </Section>

      <!-- ==================================================
           EXPLORE THE ROCK PLATFORM (number line)
           ================================================== -->
      <Section name="number-line-activity" class="lesson6-survey-section" :show-complete-note="false">
        <NumberLine />
      </Section>

      <!-- ==================================================
           LINE GRAPH: TURN A DATA TABLE INTO A GRAPH
           ================================================== -->
      <Section ref="elephantSection" name="line-graph-elephant">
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

        <LineGraph :graph="ELEPHANT" @reset="elephantSection?.reset()" />
      </Section>

      <!-- ==================================================
           YOUR TURN - STRIPED CONNIWINKS
           ================================================== -->
      <Section ref="conniwinksSection" name="line-graph-conniwinks">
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

        <p class="lesson6-procedure">Follow the same procedure to draw a line graph for striped conniwinks.</p>
        <LineGraph :graph="CONNIWINKS" @reset="conniwinksSection?.reset()" />
      </Section>

      <!-- ==================================================
           PRACTISE - YEAST
           ================================================== -->
      <Section ref="yeastSection" name="line-graph-yeast">
        <Grid :cols="2" gap="sm" class="project-question-grid" :aria-label="questions.yeast.aria">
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

        <Media
          class="spaced-block"
          :src="yeastExperimentImg"
          alt="Diagram of the yeast, sugar, water and balloon fair-test experiment"
        />

        <ContentBox>
          <p>
            Yeast in water feed on sugar and produce
            <strong>carbon dioxide gas</strong> as they grow and divide. The gas
            can be captured in a balloon. The size of the balloon indicates how
            much gas is produced, and therefore how active the yeast are.
          </p>
        </ContentBox>

        <LineGraph :graph="YEAST" @reset="yeastSection?.reset()" />
      </Section>

      <!-- ==================================================
           SPECIAL CASE - TIME ON THE X-AXIS
           ================================================== -->
      <Section
        ref="plantsSection"
        name="line-graph-plants"
        :class="{ 'plant-graph-complete': plants?.complete }"
      >
        <ContentBox>
          <p>
            In many fair tests, the dependent variable is measured as
            it changes over time. Time is shown on the
            <strong>x-axis</strong> of <strong>graphs</strong> for such
            fair tests, even though time is not the independent variable.
          </p>
        </ContentBox>

        <Grid :cols="2" gap="sm" class="project-question-grid" :aria-label="questions.plants.aria">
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

        <Media
          class="spaced-block"
          :src="steviaPlantsImg"
          alt="Six Stevia plants split between 100 mL and 300 mL watering conditions"
        />

        <ContentBox>
          <p>
            The amount of water is the independent variable, but plant height is
            being measured many times over <strong>60 days</strong>. To compare
            both watering conditions throughout the fair test, put
            <strong>time on the x-axis</strong> and show the two conditions as
            <strong>two lines on the same graph</strong>.
          </p>
        </ContentBox>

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

  /* Keep the investigation cards visually separate from the data card below. */
  #line-graph-elephant .project-question-grid {
    margin-bottom: 20px;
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

  :is(#line-graph-conniwinks, #line-graph-yeast, #line-graph-plants)
    .project-question-grid {
    margin-bottom: 20px;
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
}
</style>

<style scoped>

.lesson6-variables-resource { display: inline-flex; align-items: center; justify-content: center; gap: 7px; max-width: 100%; margin: 0; padding: 9px 13px; font-size: .88rem; }
.lesson6-overview { margin: 24px 0 20px; text-align: left; line-height: 1.6; color: var(--text); }
.lesson6-overview p { margin: 0 0 10px; }
.lesson6-overview ol { margin: 0; padding-left: 1.6em; list-style: decimal; }
.lesson6-overview li + li { margin-top: 5px; }
.lesson6-tides { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 14px; margin: 16px 0; }
.lesson6-tides figure { margin: 0; border: 1px solid var(--charcoal); border-radius: 12px; overflow: hidden; background: white; }
.lesson6-tides img { display: block; width: 100%; height: auto; }
.lesson6-tides figcaption { padding: 10px 12px; line-height: 1.45; }
.lesson6-tide-details { margin: 8px 0 16px; } .lesson6-tide-details summary { cursor:pointer; font-weight:700; }
.lesson6-survey-method { display:flex; align-items:center; gap:20px; border:1px solid var(--charcoal); border-radius:12px; padding:14px; background:#f5f9f5; }
.lesson6-survey-method p { margin:5px 0 0; }
.lesson6-quadrat-diagram { flex:0 0 auto; padding:24px 26px 5px 4px; }
.lesson6-square { position:relative; width:88px; aspect-ratio:1; border:3px solid #607d6e; background:repeating-linear-gradient(45deg,#edf3e9,#edf3e9 9px,#e5eee1 9px,#e5eee1 18px); display:grid; place-items:center; }
.lesson6-dim-top,.lesson6-dim-side { position:absolute; font-size:.82rem; font-weight:700; }
.lesson6-dim-top { bottom:100%; left:0; width:100%; text-align:center; margin-bottom:4px; border-bottom:1px solid #607d6e; }
.lesson6-dim-side { left:100%; top:50%; margin-left:5px; transform:translateY(-50%); white-space:nowrap; }
.lesson6-procedure { margin: 14px 0; }
.lesson6-survey-section :deep(.section-title) { display: none; }
@media(max-width:600px){ .lesson6-tides{grid-template-columns:1fr;} .lesson6-survey-method{gap:12px;} }

</style>
