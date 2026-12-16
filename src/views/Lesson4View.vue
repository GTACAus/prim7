<script setup>
import { asset } from "@/utils/asset.js";
import { computed, ref } from "vue";
import Page from "@/components/layout/Page.vue";
import Section from "@/components/layout/Section.vue";
import LessonIntro from "@/components/content/LessonIntro.vue";
import LessonCard from "@/components/content/LessonCard.vue";
import Grid from "@/components/layout/Grid.vue";
import Card from "@/components/ui/Card.vue";
import NumberBadge from "@/components/ui/NumberBadge.vue";
import Pill from "@/components/ui/Pill.vue";
import Callout from "@/components/ui/Callout.vue";
import StopAndCheck from "@/components/content/StopAndCheck.vue";
import InvestigationQuestion from "@/components/activities/InvestigationQuestion.vue";
import PredictionTable from "@/components/activities/PredictionTable.vue";
import BallBounceVariables from "@/components/lessons/lesson4/BallBounceVariables.vue";
import BallBounceTable from "@/components/lessons/lesson4/BallBounceTable.vue";
import ballBounceImg from "@/assets/lesson4/ball-bounce.png";
import repeatTestsImg from "@/assets/lesson4/repeat-tests.png";

// Terms shown in the vocabulary modal: { word: description }
const glossary = {
  Data: "The observations or measurements you collect during an investigation. Data can be numbers (e.g. temperature, height) or descriptions (e.g. colour, texture).",
  Units:
    "The standard amount or portion of something that is measured, e.g. cm for length, kg for weight, minutes for time.",
  Table: "An organised arrangement of columns and rows used to display data.",
  "Repeat tests":
    "The same test carried out two or more times under exactly the same conditions, to check that your results are consistent.",
  "Independent variable":
    "The one variable changed during a fair test experiment.",
  "Dependent variable":
    "The result that is observed or measured during a fair test experiment.",
};

// Sections of the page. Order defines the unlock chain.
const sections = [
  {
    id: "ball-bounce-variables",
  },
  {
    id: "ball-bounce-planning",
  },
  {
    id: "ball-bounce-tests",
  },
];

// The intro's objectives card
const objective = "Practice planning a fair test and record results in a table";
const criteria = [
  "I can identify variables in a fair test",
  "I can write a testable question and a reasoned prediction",
  "I can record results in a table. Then, I can use the results to check my prediction",
];

// The student's testable question fills in the prediction table's
// change / measure. The prediction appears once the question is done, and
// the "why repeat" block once the prediction is done.
const question = ref({
  structure: "",
  firstAnswer: "",
  secondAnswer: "",
  text: "",
});
const predictionContext = computed(() => ({
  structure: question.value.structure,
  change: question.value.firstAnswer,
  measure: question.value.secondAnswer,
}));
const questionActivity = ref(null);
const predictionActivity = ref(null);
</script>

<template>
  <!-- Page renders the vocabulary modal and the hidden teacher menu
       (opened by clicking the lesson title five times). -->
  <Page
    lessonId="lesson4"
    title="Lesson 4 - Science Inquiry Lab - Skills Check!"
    :sections="sections"
    :glossary="glossary"
  >
    <!-- ==================================================
         LESSON INTRODUCTION
         ================================================== -->
    <template #lesson-intro>
      <LessonIntro
        label="Lesson 4"
        title="Science Inquiry Lab - Skills Check!"
        :worksheet="asset('worksheets/l4-worksheet.pdf')"
      >
        Practice what you have learned by doing a ball bounce experiment

        <template #mission>
          <LessonCard :accent="{ color: 'line--danger' }">
            <template #eyebrow>
              <p>Learning intention</p>
            </template>
            <template #content>
              <Callout
                tag="p"
                class="learning-objective-text"
                :shadow="{ size: 'sm' }"
                margin="md 0 lg"
                >{{ objective }}</Callout
              >

              <p class="success-heading">Success criteria</p>
              <ol class="objective-list">
                <Card
                  v-for="(item, i) in criteria"
                  :key="item"
                  tag="li"
                  class="objective-item"
                  :border="{ radius: 'sm' }"
                  :shadow="{ size: 'soft', color: 'line--soft' }"
                  margin="0 0 md"
                >
                  <NumberBadge size="sm" class="objective-number">{{
                    i + 1
                  }}</NumberBadge>
                  {{ item }}
                </Card>
              </ol>
            </template>
          </LessonCard>

          <Grid :cols="2" gap="lg">
            <LessonCard :accent="{ color: 'line--danger' }">
              <template #eyebrow>
                <p>Think like a scientist</p>
              </template>
              <template #content>
                <h2>The Fair-Test Formula</h2>
                <p>
                  A <strong>fair test</strong> experiment helps us to find out
                  if changing one thing causes a measureable effect in another
                  thing.
                </p>
                <div class="formula-card">
                  <div class="formula-step">
                    <NumberBadge :background="{ color: 'bg--highlight--alt' }"
                      >1</NumberBadge
                    >
                    <div>
                      <strong>Change one factor</strong>
                      <span>Choose the independent variable.</span>
                    </div>
                  </div>
                  <div class="formula-step">
                    <NumberBadge :background="{ color: 'bg--highlight--alt' }"
                      >2</NumberBadge
                    >
                    <div>
                      <strong>Measure the effect this causes</strong>
                      <span>Measure the dependent variable.</span>
                    </div>
                  </div>
                  <div class="formula-step">
                    <NumberBadge :background="{ color: 'bg--highlight--alt' }"
                      >3</NumberBadge
                    >
                    <div>
                      <strong>Keep everything else the same</strong>
                      <span>Control all other variables.</span>
                    </div>
                  </div>
                </div>
              </template>
            </LessonCard>

            <LessonCard :accent="{ color: 'line--accent' }">
              <template #eyebrow>
                <p>Think like a scientist</p>
              </template>
              <template #content>
                <h2>Scientific Table Formula</h2>
                <p>
                  When scientists carry out fair tests, they use tables to
                  record
                  <strong>data</strong>. This helps them to see patterns,
                  trends, and relationships in the <strong>data</strong>.
                </p>
                <div class="formula-card">
                  <div class="formula-step">
                    <NumberBadge :background="{ color: 'bg--highlight--alt' }"
                      >1</NumberBadge
                    >
                    <div>
                      <strong
                        >The independent variable and how you will change
                        it</strong
                      >
                      <span
                        >This goes in the left-hand column of the table</span
                      >
                    </div>
                  </div>
                  <div class="formula-step">
                    <NumberBadge :background="{ color: 'bg--highlight--alt' }"
                      >2</NumberBadge
                    >
                    <div>
                      <strong
                        >The dependent variable and the measurements you
                        make</strong
                      >
                      <span>Put in the column to the right</span>
                    </div>
                  </div>
                  <div class="formula-step">
                    <NumberBadge :background="{ color: 'bg--highlight--alt' }"
                      >3</NumberBadge
                    >
                    <div>
                      <strong>Repeat each test three times</strong>
                      <span>
                        Record each repeat as test 1, test 2, and test 3. This
                        helps you to spot errors should they occur
                      </span>
                    </div>
                  </div>
                </div>
              </template>
            </LessonCard>
          </Grid>
        </template>
      </LessonIntro>
    </template>

    <template #sections>
      <Card
        class="step-sections pdf-page-break"
        :background="{ color: 'bg--surface' }"
      >
        <Pill
          tag="h2"
          class="step-heading-title"
          :background="{ color: 'bg--highlight--strong' }"
          :text="{ color: 'text', size: 'sm' }"
          :border="{ radius: 'sm' }"
          padding="sm lg"
          >Practice planning a fair test</Pill
        >
        <!-- ==================================================
             1. SETUP AND VARIABLES
             ================================================== -->
        <Section name="ball-bounce-variables" :show-complete-note="false">
          <Card
            class="step-card setup-card"
            :background="{ color: 'bg--card' }"
            :border="{ radius: 'md' }"
            :shadow="{ size: 'sm' }"
            :accent="{ color: 'line--info', top: 'xl' }"
          >
            <div class="step-heading">
              <NumberBadge :background="{ color: 'bg--info--strong' }"
                >1</NumberBadge
              >
              <div>
                <h3>Look at the diagram showing a ball bounce fair test</h3>
              </div>
            </div>
            <p class="step-instruction">
              A table tennis ball is dropped from the same height onto two
              different surfaces. The number of bounces is counted until the
              ball stops.
            </p>
            <div class="ball-bounce-setup-image">
              <img :src="ballBounceImg" alt="Ball bounce experiment setup" />
            </div>
          </Card>
          <Card
            class="step-card variables-card"
            :background="{ color: 'bg--card' }"
            :border="{ radius: 'md' }"
            :shadow="{ size: 'sm' }"
            :accent="{ color: 'line--highlight', top: 'xl' }"
          >
            <BallBounceVariables name="ball-bounce-variables">
              <div class="step-heading">
                <NumberBadge :background="{ color: 'bg--info--strong' }"
                  >2</NumberBadge
                >
                <div>
                  <h3>Identify the variables in the ball bounce fair test</h3>
                </div>
              </div>
              <p class="step-instruction">
                Complete the table to identify what is changed, what is
                measured, and what needs to stay the same.
              </p>
            </BallBounceVariables>
          </Card>
        </Section>
        <!-- ==================================================
             2. TESTABLE QUESTION, PREDICTION, WHY REPEAT
             ================================================== -->
        <Section name="ball-bounce-planning" :show-complete-note="false">
          <Card
            class="step-card planning-card"
            :background="{ color: 'bg--card' }"
            :border="{ radius: 'md' }"
            :shadow="{ size: 'sm' }"
            :accent="{ color: 'line--accent', top: 'xl' }"
          >
            <div class="step-heading">
              <NumberBadge :background="{ color: 'bg--info--strong' }"
                >3</NumberBadge
              >
              <div>
                <h3>
                  Write a testable question for this ball bounce experiment
                </h3>
              </div>
            </div>
            <p class="step-instruction">
              Click on one of the four sentence structures, then enter the
              <strong>independent variable</strong> (what is being changed) and
              <strong>dependent variable</strong> (what is being measured) for
              your ball-bounce experiment.
            </p>
            <InvestigationQuestion
              ref="questionActivity"
              name="ball-bounce-question"
              input-type="text"
              :steps="true"
              @change="question = $event"
            />
            <PredictionTable
              v-if="questionActivity?.isComplete"
              ref="predictionActivity"
              name="ball-bounce-prediction"
              class="pop-in"
              :context="predictionContext"
              change-label="What is being changed?"
              measure-label="What is being measured?"
            >
              <template #before>
                <div class="step-heading step-divider prediction-heading">
                  <NumberBadge :background="{ color: 'bg--accent--alt' }"
                    >4</NumberBadge
                  >
                  <div>
                    <h3>Make a reasoned prediction</h3>
                  </div>
                </div>
                <p class="step-instruction">
                  Use this graphic organiser to make a reasoned prediction.
                </p>
              </template>
            </PredictionTable>
            <div
              v-if="predictionActivity?.isComplete"
              class="repeat-tests-inline step-divider pop-in"
            >
              <div class="repeat-tests-card">
                <Card
                  class="repeat-tests-explanation"
                  :background="{ color: 'bg--surface' }"
                  :border="{ radius: 'md' }"
                  :shadow="{ size: 'sm' }"
                  :accent="{ color: 'line--info', top: 'xl' }"
                  margin="0"
                >
                  <h3>Why do we repeat a fair test 3 times?</h3>
                  <p>
                    In a fair test, we repeat each test
                    <strong>3 times</strong> for the soft surface and for the
                    hard surface.
                  </p>
                  <p>We do this to:</p>
                  <ul>
                    <li>Check for mistakes when setting up each test.</li>
                    <li>Check for errors when making measurements.</li>
                    <li>Spot any strange results.</li>
                    <li>Make the results more reliable and trustworthy.</li>
                  </ul>
                </Card>
                <Card
                  class="repeat-tests-example"
                  :background="{ color: 'bg--surface' }"
                  :border="{ radius: 'md' }"
                  :shadow="{ size: 'sm' }"
                  :accent="{ color: 'line--highlight', top: 'xl' }"
                  margin="0"
                >
                  <h3>The student repeated the fair test 3 times.</h3>
                  <p>
                    Look at the results for three repeats on the soft surface.
                    Can you spot any mistakes or strange results?
                  </p>
                  <img
                    class="repeat-tests-image"
                    :src="repeatTestsImg"
                    alt="Diagram showing three table tennis-ball bounce tests on grass, with one unusual result"
                  />
                </Card>
              </div>
              <StopAndCheck name="why-repeat-check">
                <template #content>
                  <p>Look at the diagram above.</p>
                  <p>
                    <strong
                      >Why is it important to repeat a test 3 times?</strong
                    >
                  </p>
                  <p>
                    <strong
                      >What would happen if you only did the first test?</strong
                    >
                  </p>
                </template>
                <template #answer>
                  Repeating a test helps us to spot mistakes or strange results.
                  <br />
                  If we used the first result, it is not accurate. It hit
                  something hard that made it bounce more.
                </template>
              </StopAndCheck>
            </div>
          </Card>
        </Section>
        <!-- ==================================================
             3. OBSERVE, RECORD, INTERPRET
             ================================================== -->
        <Section name="ball-bounce-tests" :show-complete-note="false">
          <Card
            class="step-card tests-card"
            :background="{ color: 'bg--card' }"
            :border="{ radius: 'md' }"
            :shadow="{ size: 'sm' }"
            :accent="{ color: 'line--highlight--alt', top: 'xl' }"
          >
            <BallBounceTable>
              <div class="step-heading observation-heading">
                <NumberBadge :background="{ color: 'bg--success' }"
                  >5</NumberBadge
                >
                <div>
                  <h3>Record results for the ball bounce fair test</h3>
                </div>
              </div>
              <p class="step-instruction">
                Watch both videos and record the number of bounces from each
                test in your data table below.
              </p>
            </BallBounceTable>
          </Card>
        </Section>
      </Card>
    </template>
  </Page>
</template>

<style>
[data-page="lesson4"] {
  /* Lesson 4 layout: numbered step cards inside each section.
     (Page-scoped, not component-scoped: the cards wrap activity components.) */
  .step-sections {
    /* padding: 0; */
    position: relative;

    margin-bottom: var(--space--2xl);
    padding: var(--padding--xl);

    animation: pop-fade-in 0.5s ease;
  }
  /* the sections inside keep the card colour, not the nested-card surface */
  .step-sections > .section {
    background: var(--bg--card);
    border: none;
    box-shadow: none;
    margin: 0;
    padding: 0;
  }

  .step-heading-title {
    margin: -8px 0 var(--margin--xl);
  }

  /* ---------- Step cards ---------- */

  /* separates the stages inside one card */
  .step-divider {
    margin-top: var(--margin--xl);
    padding-top: var(--padding--xl);
    border-top: var(--border-width--md) dashed var(--line);
  }

  /* ---------- Step headings ---------- */

  .step-heading {
    display: flex;
    align-items: center;
    gap: var(--space--md);
    margin-bottom: var(--margin--sm);
  }

  .step-heading h3 {
    margin: 0;
    color: var(--text);
    font-size: var(--font-size--lg);
  }

  .step-instruction {
    margin: 0 0 var(--margin--lg) 50px;
    color: var(--text--muted);
    line-height: 1.5;
  }

  /* ---------- Setup image ---------- */

  .ball-bounce-setup-image {
    margin-top: var(--margin--lg);

    display: flex;
    align-items: center;
    justify-content: center;

    background: var(--bg--info);
    border: var(--border-width--md) dashed var(--line);
    border-radius: var(--radius--md);
  }

  .ball-bounce-setup-image img {
    display: block;
    width: 100%;
    max-width: 700px;
    height: auto;
    border-radius: var(--radius--sm);
  }

  /* ---------- Why repeat each test ---------- */

  .repeat-tests-card {
    display: grid;
    grid-template-columns: 1fr 3fr;
    gap: var(--space--lg);
  }

  .repeat-tests-explanation p,
  .repeat-tests-example p {
    margin: 0 0 var(--margin--md);
    line-height: 1.55;
  }

  .repeat-tests-explanation ul {
    margin: var(--margin--md) 0 0;
    padding-left: var(--padding--xl);
  }

  .repeat-tests-explanation li {
    margin-bottom: var(--margin--sm);
    line-height: 1.45;
  }

  .repeat-tests-example h3 {
    margin: var(--space--xs) 0 var(--margin--md);
  }

  .repeat-tests-image {
    display: block;
    width: 100%;
    margin: var(--margin--lg) auto 0;
    border: var(--border--md);
    border-radius: var(--radius--sm);
  }

  @media (max-width: 900px) {
    .repeat-tests-card {
      grid-template-columns: 1fr;
    }
  }

  @media (max-width: 700px) {
    .step-card {
      padding: var(--padding--lg);
    }

    .step-instruction {
      margin-left: 0;
    }
  }

  /* Save my work (PDF): the whole introduction fits on the first page */
  &.pdf-export .lesson-intro {
    .objective-list > li {
      padding-top: var(--padding--sm);
      padding-bottom: var(--padding--sm);
    }

    /* the number badge, centred in its row */
    .objective-list .objective-number {
      top: calc(50% - 16px);
    }

    .learning-objective-text {
      padding: var(--padding--sm) var(--padding--md);
    }

    .observation-card {
      font-size: var(--font-size--sm);

      h2 {
        font-size: var(--font-size--lg);
      }

      p,
      .formula-step {
        font-size: var(--font-size--sm);
      }
    }

    .formula-step {
      padding: var(--padding--sm) var(--padding--md);
    }
  }
}
</style>
