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
import PlantSetup from "@/components/lessons/lesson6/PlantSetup.vue";
import {
  ELEPHANT,
  CONNIWINKS,
  YEAST,
  PLANT_TIME,
  PLANT_COMPARISON,
} from "@/components/lessons/lesson6/lineGraphs.js";
import Card from "@/components/ui/Card.vue";
import NumberBadge from "@/components/ui/NumberBadge.vue";
import Grid from "@/components/layout/Grid.vue";
import LessonEndCard from "@/components/content/LessonEndCard.vue";
import tideAnimationGif from "@/assets/lesson6/tide-animation-slow.gif";
import highTideImg from "@/assets/lesson6/high-tide.jpg";
import lowTideImg from "@/assets/lesson6/low-tide.jpg";
import quadratCarryImg from "@/assets/lesson6/quadrat-carry.png";
import quadratPlaceImg from "@/assets/lesson6/quadrat-place.png";
import yeastExperimentImg from "@/assets/lesson6/yeast-experiment.png";
import Callout from "@/components/ui/Callout.vue";

// Terms shown in the vocabulary modal: { word: description }
const glossary = {
  Graph: "A visual way to show patterns and relationships in data.",
  "X-axis":
    "The horizontal axis. It often shows the independent variable — what was changed.",
  "Y-axis":
    "The vertical axis. It often shows the dependent variable — what was measured.",
  "Line graph":
    "A graph that uses points and lines to show how a measured value changes across ordered or continuous values.",
  "Graph key":
    "A guide that shows what each colour or symbol on a graph represents.",
  "Continuous variable":
    "A variable that can take any value within a range, such as distance, time or temperature.",
  "Discrete variable":
    "A variable with separate possible values, such as the number of snails in a quadrat.",
  Quadrat:
    "A frame used to study plants or animals in a set area. Here it is 1 m by 1 m.",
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
      "The variable you change or study, such as distance or temperature. Use time to show changes over time.",
    ],
  },
  {
    title: "On the vertical y-axis:",
    points: [
      "The dependent variable — what you measure or count. Use the average for repeated measurements under the same conditions.",
    ],
  },
  {
    title: "Plot and connect the data points",
    points: [
      "Plot each pair of values. Connect the points in order to show the pattern.",
    ],
  },
  {
    title: "Give the graph a title",
    points: ["Tell the reader what the graph shows."],
  },
];

// Sections of the page. Order defines the unlock chain.
const sections = [
  { id: "marine-snail-context", title: "Victorian Marine Snails" },
  { id: "number-line-activity", title: "From counts to a line graph" },
  { id: "line-graph-elephant", title: "Marine Biology Fair Test 1" },
  { id: "line-graph-conniwinks", title: "Marine Biology Fair Test 2" },
  {
    id: "line-graph-yeast",
    title: "Fair Test: Effect of Temperature on Yeast Growth",
  },
  { id: "line-graph-plant-time", title: "Plant Height Over Time" },
  {
    id: "line-graph-plant-comparison",
    title: "Fair Test: Water and Plant Growth Over Time",
  },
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
      "This is because elephant snails can dry out, so they may be more common near the water.",
  },
  conniwinks: {
    aria: "Striped conniwinks fair test question and prediction",
    question:
      "How does the distance from the low tide mark affect the number of striped conniwinks on the rock platform?",
    prediction:
      "Overall, the number of striped conniwinks decreases as distance from the low tide mark increases.",
    reason:
      "This is because striped conniwinks can dry out, so they may be more common near the water.",
  },
  yeast: {
    aria: "Yeast fair test question and prediction",
    question: "How does changing the temperature affect the growth of yeast?",
    prediction: "As the temperature increases, the growth of yeast increases.",
    reason:
      "This is because yeast is a living thing, and warmth can help it grow faster.",
  },
  plants: {
    aria: "Stevia plant fair test question and prediction",
    question:
      "How does changing the amount of water affect the height of Stevia plants over time?",
    prediction:
      "Plants given 300 mL of water will grow taller than plants given 100 mL.",
    reason: "This is because plants need water to grow.",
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
const plantTimeSection = ref(null);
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
              <NumberBadge :background="{ color: 'bg--highlight--alt' }">{{
                i + 1
              }}</NumberBadge>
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
      <Card
        tag="section"
        class="lesson6-overview"
        aria-label="Lesson fair tests"
        :background="{ color: 'bg--surface' }"
      >
        <p>
          In this lesson, you will construct and interpret line graphs for three
          fair tests:
        </p>
        <ol>
          <
          <li>How does changing the temperature affect the growth of yeast?</li>
          <li>
            How does changing the amount of water affect the height of plants
            over time?
          </li>
        </ol>
      </Card>

      <!-- ==================================================
           MARINE-SNAIL CONTEXT
           ================================================== -->
      <Section name="marine-snail-context">
        <p class="lesson6-prose">
          <strong>You are a marine biologist.</strong> Explore how the number of
          each type of snail changes from the low tide mark to the high tide
          mark.
        </p>
        <div class="lesson6-tide-presentation">
          <div class="lesson6-tide-toolbar">
            <h3>Tides on the rock platform</h3>
            <Button
              class="lesson6-tide-switch"
              :class="{ 'is-play': !showTideAnimation }"
              aria-controls="lesson6-tide-media"
              @click="showTideAnimation = !showTideAnimation"
            >
              <template #symbol>
                <svg
                  v-if="!showTideAnimation"
                  viewBox="0 0 16 16"
                  width="14"
                  height="14"
                  aria-hidden="true"
                >
                  <path d="M4 2l10 6-10 6z" fill="currentColor" />
                </svg>
                <svg
                  v-else
                  viewBox="0 0 16 16"
                  width="16"
                  height="16"
                  aria-hidden="true"
                >
                  <rect
                    x="1.5"
                    y="2.5"
                    width="13"
                    height="11"
                    rx="1.5"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.4"
                  />
                  <circle cx="5" cy="6" r="1.3" fill="currentColor" />
                  <path
                    d="M2 12l4-4 3 3 2-2 3 3"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.3"
                  />
                </svg>
              </template>
              {{
                showTideAnimation ? "View still images" : "Play tide animation"
              }}
            </Button>
          </div>
          <div id="lesson6-tide-media">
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
                  <strong>Low tide</strong> · The water is lower, exposing more
                  rock.
                </p>
                <p>
                  <strong>High tide</strong> · The water is higher, covering
                  more rock.
                </p>
              </figcaption>
            </figure>
            <div v-else class="lesson6-tides">
              <figure>
                <img
                  :src="lowTideImg"
                  alt="Rock platform exposed at low tide"
                />
                <figcaption>
                  <strong>Low tide</strong> · The water is lower, exposing more
                  rock.
                </figcaption>
              </figure>
              <figure>
                <img
                  :src="highTideImg"
                  alt="Water covering more of the rock platform at high tide"
                />
                <figcaption>
                  <strong>High tide</strong> · The water is higher, covering
                  more rock.
                </figcaption>
              </figure>
            </div>
          </div>
          <p class="lesson6-tide-note">
            Both high and low tides can occur by day or night.
          </p>
        </div>
        <Callout
          class="lesson6-concept"
          :background="{ color: 'bg--info' }"
          :border="{ width: 'sm', color: 'line--soft', radius: 'sm' }"
          :shadow="{ size: 'none' }"
          :accent="{ color: 'line--info', left: 'md' }"
          padding="lg"
          margin="0 0 lg"
        >
          <Grid gap="lg" cols="auto auto" align="center" wrap-width="650px">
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
                  ><span class="lesson6-dim-side">1 m</span
                  ><strong>1 m²</strong>
                </div>
              </div>
            </div>
            <div class="lesson6-concept-copy">
              <h3>Count in a 1 m² quadrat</h3>
              <p>
                Every 5 m, count the snails in a 1 m × 1 m square (quadrat),
                from the low tide mark towards the high tide mark.
              </p>
            </div>
          </Grid>
        </Callout>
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
          Three students planned a fair test to count elephant snails on the
          rock platform. They developed a testable question and made a reasoned
          prediction.
        </p>
        <Grid
          :cols="2"
          gap="sm"
          class="project-question-grid"
          :aria-label="questions.elephant.aria"
        >
          <Card
            class="project-question-card"
            :background="{ color: 'bg--card' }"
            :border="{ radius: 'sm' }"
            :shadow="{ size: 'none' }"
            :accent="{ color: 'line--highlight', top: 'xl' }"
            padding="lg"
            margin="0"
          >
            <h4>Testable question</h4>
            <p>
              <strong>{{ questions.elephant.question }}</strong>
            </p>
          </Card>
          <Card
            class="project-question-card"
            :background="{ color: 'bg--card' }"
            :border="{ radius: 'sm' }"
            :shadow="{ size: 'none' }"
            :accent="{ color: 'line--accent--alt', top: 'xl' }"
            padding="lg"
            margin="0"
          >
            <h4>Reasoned prediction</h4>
            <p>
              <strong>{{ questions.elephant.prediction }}</strong>
              {{ questions.elephant.reason }}
            </p>
          </Card>
        </Grid>

        <p class="lesson6-prose">
          Each student counted elephant snails in 1 m² quadrats every 5 m along
          a separate line, from the low tide mark towards the high tide mark.
          Table 1 shows their results.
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
          Three students planned a similar fair test to count striped
          conniwinks. They developed a testable question and made a reasoned
          prediction.
        </p>
        <Grid
          :cols="2"
          gap="sm"
          class="project-question-grid"
          :aria-label="questions.conniwinks.aria"
        >
          <Card
            class="project-question-card"
            :background="{ color: 'bg--card' }"
            :border="{ radius: 'sm' }"
            :shadow="{ size: 'none' }"
            :accent="{ color: 'line--highlight', top: 'xl' }"
            padding="lg"
            margin="0"
          >
            <h4>Testable question</h4>
            <p>
              <strong>{{ questions.conniwinks.question }}</strong>
            </p>
          </Card>
          <Card
            class="project-question-card"
            :background="{ color: 'bg--card' }"
            :border="{ radius: 'sm' }"
            :shadow="{ size: 'none' }"
            :accent="{ color: 'line--accent--alt', top: 'xl' }"
            padding="lg"
            margin="0"
          >
            <h4>Reasoned prediction</h4>
            <p>
              <strong>{{ questions.conniwinks.prediction }}</strong>
              {{ questions.conniwinks.reason }}
            </p>
          </Card>
        </Grid>

        <p class="lesson6-prose">
          Each student counted striped conniwinks in 1 m² quadrats every 5 m
          along a separate line. Table 2 shows their results. Follow the same
          steps to draw a line graph.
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
          The students planned a fair test to explore yeast growth at different
          temperatures. They developed a testable question and made a reasoned
          prediction.
        </p>
        <Grid
          :cols="2"
          gap="sm"
          class="project-question-grid"
          :aria-label="questions.yeast.aria"
        >
          <Card
            class="project-question-card"
            :background="{ color: 'bg--surface' }"
            :border="{ radius: 'sm' }"
            :shadow="{ size: 'none' }"
            :accent="{ color: 'line--highlight', top: 'xl' }"
            padding="lg"
            margin="0"
          >
            <h4>Testable question</h4>
            <p>
              <strong>{{ questions.yeast.question }}</strong>
            </p>
          </Card>
          <Card
            class="project-question-card"
            :background="{ color: 'bg--surface' }"
            :border="{ radius: 'sm' }"
            :shadow="{ size: 'none' }"
            :accent="{ color: 'line--accent--alt', top: 'xl' }"
            padding="lg"
            margin="0"
          >
            <h4>Reasoned prediction</h4>
            <p>
              <strong>{{ questions.yeast.prediction }}</strong>
              {{ questions.yeast.reason }}
            </p>
          </Card>
        </Grid>

        <p class="lesson6-prose">
          When yeast uses sugar, it releases
          <strong>carbon dioxide gas</strong>. The amount of gas gives us a clue
          to yeast activity, not a direct measure of growth. Each balloon traps
          the gas.
        </p>

        <Media
          class="lesson6-illustration"
          :src="yeastExperimentImg"
          alt="Fair test setup for the effect of temperature on yeast activity: five flasks with attached balloons"
        />

        <p class="lesson6-prose">
          The students tested five temperatures. Each flask had equal amounts of
          yeast, sugar and water and the same type of balloon. After one hour,
          they measured each balloon’s circumference (distance around it) to
          compare gas production. Table 3 shows the results of three trials.
        </p>

        <LineGraph :graph="YEAST" @reset="yeastSection?.reset()" />
      </Section>

      <!-- First teach time on the x-axis with one line. -->
      <Section
        ref="plantTimeSection"
        name="line-graph-plant-time"
        class="lesson6-fair-test"
      >
        <p class="lesson6-prose">
          A group of students measured how the height of three Stevia plants
          changed over time. They watered each plant twice a week and measured
          its height every 10 days for 60 days.
        </p>
        <PlantSetup :groups="[1]" />
        <p class="lesson6-prose">
          Table 4 shows the results for the three plants. As time is
          <strong>continuous data</strong>, draw a line graph to show how plant
          height changes over time.
        </p>
        <LineGraph :graph="PLANT_TIME" @reset="plantTimeSection?.reset()" />
      </Section>

      <!-- Compare a second group on a copy of the first graph. -->
      <Section
        ref="plantsSection"
        name="line-graph-plant-comparison"
        class="lesson6-fair-test"
      >
        <p class="lesson6-prose">
          The teacher asked the groups to compare their results. Two groups
          noticed that their plants grew differently. When they compared their
          setups, they found that they had used different amounts of water.
        </p>
        <PlantSetup :groups="[1, 2]" />
        <p class="lesson6-prose">They came up with a new fair test question.</p>
        <Grid
          :cols="2"
          gap="sm"
          class="project-question-grid"
          :aria-label="questions.plants.aria"
        >
          <Card
            class="project-question-card"
            :background="{ color: 'bg--card' }"
            :border="{ radius: 'sm' }"
            :shadow="{ size: 'none' }"
            :accent="{ color: 'line--highlight', top: 'xl' }"
            padding="lg"
            margin="0"
          >
            <h4>Testable question</h4>
            <p>
              <strong>{{ questions.plants.question }}</strong>
            </p>
          </Card>
          <Card
            class="project-question-card"
            :background="{ color: 'bg--card' }"
            :border="{ radius: 'sm' }"
            :shadow="{ size: 'none' }"
            :accent="{ color: 'line--accent--alt', top: 'xl' }"
            padding="lg"
            margin="0"
          >
            <h4>Reasoned prediction</h4>
            <p>
              <strong>{{ questions.plants.prediction }}</strong>
              {{ questions.plants.reason }}
            </p>
          </Card>
        </Grid>
        <p class="lesson6-prose">
          Group 2 measured plant height at the same times as Group 1. Use Table
          5 to add a second line to your graph.
        </p>
        <Card
          tag="aside"
          class="lesson6-concept"
          :background="{ color: 'bg--info' }"
          :border="{ width: 'sm', color: 'line--soft', radius: 'sm' }"
          :shadow="{ size: 'none' }"
          :accent="{ color: 'line--info', left: 'md' }"
          padding="lg"
          margin="0 0 lg"
        >
          <h3>Comparing two lines</h3>
          <p>
            The amount of water is the <strong>independent variable</strong>.
            Plant height is the <strong>dependent variable</strong>. Time stays
            on the x-axis so we can compare growth over time. A
            <strong>key</strong> identifies each line.
          </p>
        </Card>
        <LineGraph
          ref="plants"
          :graph="PLANT_COMPARISON"
          @reset="plantsSection?.reset()"
        />

        <LessonEndCard
          v-if="plants?.predictionComplete"
          :lesson-number="6"
          :practiced="[
            'Plotting and joining points on a line graph',
            'Describing trends as a variable changes over time',
            'Comparing two lines using a graph key',
          ]"
        />
      </Section>
    </template>
  </Page>
</template>

<style>
[data-page="lesson6"] {
  /* Keep all line-graph data tables compact and easy to scan. */
  :is(
      #line-graph-elephant,
      #line-graph-conniwinks,
      #line-graph-yeast,
      #line-graph-plant-time,
      #line-graph-plant-comparison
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
      #line-graph-plant-time,
      #line-graph-plant-comparison
    )
    .linegraph-data-table
    th:first-child,
  :is(
      #line-graph-elephant,
      #line-graph-conniwinks,
      #line-graph-yeast,
      #line-graph-plant-time,
      #line-graph-plant-comparison
    )
    .linegraph-data-table
    td:first-child {
    width: 28%;
    text-align: center;
    vertical-align: middle;
  }

  /* The survey is one integrated workspace, already inside a Section. Remove its
     redundant outer frame, without altering the rock/quadrat/graph layout. Keep
     data and graph cards as distinct work surfaces, but not full-section shadows.
     These page-scoped rules stay local to Lesson 6. */
  #number-line-activity .number-line-workspace {
    background: transparent;
    border-color: transparent;
    box-shadow: none;
    padding: var(--padding--xl);
    margin: 0;
    border-width: var(--border-width--md);
  }
  #number-line-activity .number-line-workspace > .activity-instruction {
    margin: -20px -20px var(--margin--lg);
    font-size: var(--font-size--base);
    line-height: 1.55;
    color: var(--text--muted);
  }
  .lesson6-fair-test .linegraph-data-card,
  .lesson6-fair-test .graph-control-card,
  .lesson6-fair-test .graph-plot-card {
    box-shadow: none;
    border-width: var(--border-width--md);
    border-radius: var(--radius--sm);
  }
  .lesson6-fair-test .graph-construction-stage {
    margin-top: var(--margin--lg);
  }
  .lesson6-fair-test .graph-construction-grid {
    gap: var(--space--lg);
  }
  .lesson6-fair-test .linegraph-data-card > p,
  .lesson6-fair-test .linegraph-axis-instruction {
    font-size: var(--font-size--base);
    line-height: 1.55;
  }
  .lesson6-fair-test .linegraph-data-card > p {
    margin: 0 0 var(--margin--md);
  }
  .lesson6-fair-test .linegraph-table-title,
  .lesson6-fair-test .graph-stage-heading h3 {
    color: var(--text);
  }
  .lesson6-fair-test .linegraph-data-card .linegraph-table-title {
    margin: 0 0 var(--margin--sm);
    font-size: 1.1rem;
    line-height: 1.35;
  }
  .lesson6-fair-test .prediction-check {
    box-shadow: none;
    border-width: var(--border-width--md);
    border-top-width: 7px;
    border-radius: var(--radius--sm);
  }

  /* Question and prediction cards are intentionally retained: their different
     accent colours identify different parts of the scientific inquiry process. */
  .lesson6-fair-test .project-question-grid {
    margin: 0 0 var(--margin--lg);
  }
  .lesson6-fair-test .project-question-card {
    color: var(--text--muted);
  }
  .lesson6-fair-test .project-question-card h4 {
    color: var(--text);
    font-size: var(--font-size--base);
    line-height: 1.35;
  }
  .lesson6-fair-test .project-question-card p {
    font-size: var(--font-size--base);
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
      padding: var(--padding--sm) 2px;
      font-size: var(--font-size--sm);
      line-height: 1.3;
    }
  }
}
</style>

<style scoped>
/* Lesson 6 visual hierarchy. Main section and intro cards are the shared PRIM7
   Cards. Narrative is not another card. Concept callouts, illustrations,
   and workspaces are lighter inset surfaces. Keep the existing interactive
   graph geometry, cue colours, and controls. */
.lesson6-variables-resource {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space--sm);
  max-width: 100%;
  margin: 0;
  --ui-padding: 10px 16px;
  font-size: var(--font-size--base);
  line-height: 1.35;
  text-align: center;
}
.lesson6-overview,
.lesson6-prose,
.lesson6-concept,
.lesson6-tides figcaption {
  font-size: var(--font-size--base);
  line-height: 1.55;
  color: var(--text--muted);
  text-align: left;
}
.lesson6-overview {
  margin: var(--margin--xl) 0 var(--margin--xl);
}
.lesson6-overview p {
  margin: 0 0 var(--margin--md);
}
.lesson6-overview ol {
  margin: 0;
  padding-left: 1.6em;
  list-style: decimal;
}
.lesson6-overview li + li {
  margin-top: var(--space--xs);
}
.lesson6-prose {
  margin: 0 0 var(--margin--lg);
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
  gap: var(--space--lg);
  margin: 0 0 var(--margin--lg);
}
.lesson6-tides figure {
  margin: 0;
  border: var(--border--md);
  border-radius: var(--radius--sm);
  overflow: hidden;
  background: var(--bg--surface);
}
.lesson6-tides img {
  display: block;
  width: 100%;
  height: auto;
}
.lesson6-tides figcaption {
  padding: var(--padding--md) var(--padding--lg);
}
.lesson6-tide-presentation {
  margin: 0 0 var(--margin--lg);
}
.lesson6-tide-presentation .lesson6-tides {
  margin: 0 0 var(--margin--sm);
}
.lesson6-tide-animation {
  margin: 0 auto var(--margin--sm);
  border: var(--border--md);
  border-radius: var(--radius--sm);
  overflow: hidden;
  background: var(--bg--surface);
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
  gap: var(--space--sm);
  pointer-events: none;
}
.lesson6-tide-marks span {
  padding: var(--space--xs) var(--padding--sm);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.94);
  color: #30332f;
  font-weight: var(--font-weight--bold);
  font-size: clamp(0.7rem, 1.4vw, 0.92rem);
}
.lesson6-tide-captions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space--md);
  padding: var(--padding--md) var(--padding--lg);
  color: var(--text--muted);
  font-size: var(--font-size--base);
  line-height: 1.55;
}
.lesson6-tide-captions p {
  margin: 0;
}
.lesson6-tide-captions strong {
  color: var(--text);
}
.lesson6-tide-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space--sm) var(--space--lg);
  margin-bottom: var(--margin--md);
}
.lesson6-tide-note {
  margin: var(--margin--sm) 0 0;
  color: var(--text--muted);
  font-size: var(--font-size--sm);
  line-height: 1.4;
}
.lesson6-tide-toolbar h3 {
  margin: 0;
  font-size: var(--font-size--base);
  line-height: 1.35;
  color: var(--text);
}
.lesson6-tide-switch {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space--sm);
  --ui-padding: 9px 14px;
  --ui-bg: var(--soft-blue);
  --ui-color: var(--text);
  --button-bg-hover: var(--bg--highlight--alt);
  --ui-font-size: 0.9rem;
  min-height: 42px;
  max-width: 100%;
  margin: 0;
  font-weight: var(--font-weight--bold);
}
.lesson6-tide-switch.is-play {
  --ui-bg: #176447;
  --ui-color: var(--text--on-accent);
  --button-bg-hover: var(--bg--accent--strong);
  --button-bg-active: #176447;
  --button-color-active: var(--bg--surface);
}
@media (max-width: 480px) {
  .lesson6-tide-toolbar {
    align-items: flex-start;
  }
  .lesson6-tide-switch {
    width: 100%;
  }
}
.lesson6-tide-switch:focus-visible {
  outline: 2px solid var(--line--accent);
  outline-offset: 3px;
}
.lesson6-fair-test .lesson6-illustration {
  margin: 0 auto var(--margin--lg);
  border: var(--border--md);
  border-radius: var(--radius--sm);
  box-shadow: none;
  width: min(880px, 100%);
}
@media (max-width: 650px) {
  .lesson6-tide-captions {
    grid-template-columns: 1fr;
    gap: var(--space--sm);
    padding: var(--padding--md);
  }
  .lesson6-tide-marks {
    top: 5px;
    left: 5px;
    right: 5px;
  }
  .lesson6-tide-marks span {
    padding: var(--space--xs);
  }
}

/* The same pale blue treatment marks a scientific idea needed for the next task. */
.lesson6-concept h3 {
  margin: 0 0 var(--space--xs);
  color: var(--text);
  font-size: var(--font-size--base);
  line-height: 1.35;
  font-weight: var(--font-weight--bold);
}
.lesson6-concept p {
  margin: 0;
}
.lesson6-concept p + p {
  margin-top: var(--margin--sm);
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
  gap: var(--space--xs);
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
  padding: var(--padding--xl) var(--padding--xl) var(--space--xs) 0;
}
.lesson6-square {
  position: relative;
  width: min(76px, 100%);
  min-width: 0;
  aspect-ratio: 1;
  border: var(--border-width--lg) solid #607d6e;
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
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
}
.lesson6-dim-top {
  bottom: 100%;
  left: 0;
  width: 100%;
  text-align: center;
  margin-bottom: var(--space--xs);
  border-bottom: var(--border-width--sm) solid #607d6e;
}
.lesson6-dim-side {
  left: 100%;
  top: 50%;
  margin-left: var(--space--xs);
  transform: translateY(-50%);
  white-space: nowrap;
}

/* Keep the existing reset spacing, graph scales, responsive chart labels, and
   action feedback; they are purposeful and have already been tuned. */
@media (max-width: 650px) {
  .lesson6-tides {
    grid-template-columns: 1fr;
    gap: var(--space--md);
  }
  .lesson6-quadrat-sequence {
    flex: none;
    align-self: center;
  }
  .lesson6-concept {
    padding: var(--padding--md);
  }
  .lesson6-overview {
    margin-top: var(--margin--lg);
  }
}
@media (max-width: 380px) {
  .lesson6-quadrat-sequence {
    grid-template-columns: minmax(0, 0.8fr) 13px minmax(0, 1fr) 13px minmax(
        0,
        1.14fr
      );
    gap: var(--space--xs);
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
    padding-right: var(--padding--xl);
  }
  .lesson6-dim-top,
  .lesson6-dim-side {
    font-size: var(--font-size--xs);
  }
  .lesson6-square strong {
    font-size: var(--font-size--sm);
  }
}
</style>
