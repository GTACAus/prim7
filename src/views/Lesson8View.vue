<script setup>
import { computed, reactive, ref } from "vue";
import { asset } from "@/utils/asset.js";
import Page from "@/components/layout/Page.vue";
import Section from "@/components/layout/Section.vue";
import Grid from "@/components/layout/Grid.vue";
import VariableSummary from "@/components/content/VariableSummary.vue";
import LessonIntro from "@/components/content/LessonIntro.vue";
import LessonEndCard from "@/components/content/LessonEndCard.vue";
import Card from "@/components/ui/Card.vue";
import Button from "@/components/ui/Button.vue";
import Media from "@/components/ui/Media.vue";
import Callout from "@/components/ui/Callout.vue";
import HighlightText from "@/components/activities/HighlightText.vue";
import InvestigationQuestion from "@/components/activities/InvestigationQuestion.vue";
import PredictionTable from "@/components/activities/PredictionTable.vue";
import InputResponse from "@/components/activities/InputResponse.vue";
import ResponseBox from "@/components/activities/ResponseBox.vue";
import SelectItems from "@/components/activities/SelectItems.vue";
import NerveImpulse from "@/components/lessons/lesson8/NerveImpulse.vue";
import ReactionTimeTest from "@/components/lessons/lesson8/ReactionTimeTest.vue";
import ReactionGraph from "@/components/lessons/lesson8/ReactionGraph.vue";
import ReactionChart from "@/components/lessons/lesson8/ReactionChart.vue";
import {
  EXAMPLE_RESULTS,
  emptyResults,
} from "@/components/lessons/lesson8/reactionTime.js";
import posterGuideImg from "@/assets/lesson8/poster-guide.png";

// Learning objective and success criteria shown in the lesson intro
const objective =
  "We are learning to share what we found in a <strong>fair test</strong> as a poster or report.";
const criteria = [
  "I can use my results to write a conclusion about my <strong>fair test</strong>.",
  "I can explain how to make my results more trustworthy.",
  "I can share my findings in a report or poster.",
];

// Terms shown in the vocabulary modal: { word: description }
const glossary = {
  Neuroscientist: "A scientist that studies how the brain works.",
  "Nervous System":
    "Is your body's message network that helps you sense the world, think and move. It has three main parts: the brain, the spinal cord and nerves.",
  "Reaction Time":
    "How long it takes you to start moving after you notice something.",
  "Independent Variable":
    "The one variable changed during a fair test experiment.",
  "Dependent Variable":
    "The result that is observed or measured during a fair test experiment.",
  "Controlled Variable":
    "The variables kept the same so the experiment is fair.",
  "Testable Question":
    "A question that can be answered by doing an experiment where you change something and measure the effect it has on something else.",
  "Reasoned Prediction":
    "A prediction that is based on scientific knowledge and evidence, explaining why a particular outcome is expected.",
  "Line Graph":
    "A graph that uses points and lines to show how a measured value changes across ordered or continuous values.",
  "Bar Graph":
    "A graph that uses separate bars to compare amounts across different categories.",
  Observation:
    "Something you notice happening by using your senses, such as seeing, hearing, or feeling. In science, observations help you ask questions and understand what is happening.",
  "Fair Test":
    "An experiment where one variable is changed, one is measured, and all others are kept the same.",
};

// Sections of the page. Order defines the unlock chain.
const sections = [
  { id: "nervous-system", title: "The Nervous System" },
  { id: "reaction-time", title: "Reaction Time" },
  { id: "animal-reaction-times", title: "Other Animals and Reaction Time" },
  { id: "fair-test-plan", title: "Fair Test Time" },
  { id: "reaction-test", title: "Reaction Time Test" },
  { id: "results-graph", title: "The Results Are In" },
  { id: "observations", title: "Let's Write Our Observations" },
  { id: "conclusion", title: "Putting It All Together" },
  { id: "poster", title: "Scientific Poster or Report" },
];

/* ---------- Highlighting passages ----------
   A part is a phrase to highlight; { done: true } is the worked example,
   { plain: true } can't be highlighted (see HighlightText.vue). */
const nervousSystemText = [
  {
    tag: "p",
    parts: [
      { html: "Your", plain: true },
      {
        html: "<strong>nervous system</strong> is your body's message network. It helps you sense the world, think and move.",
        done: true,
      },
      "It has three main parts:",
    ],
  },
  {
    tag: "ul",
    items: [
      [
        "<strong>Brain:</strong> the control centre.",
        "It gets messages, decides what to do and sends out orders.",
      ],
      [
        "<strong>Spinal cord:</strong> a long, thick cord of nerve cells inside your backbone.",
        "It carries messages between your brain and the rest of your body.",
      ],
      [
        "<strong>Nerves:</strong> thin, stringy branches that reach all over your body.",
        "They carry messages as tiny electrical signals called nerve signals.",
      ],
    ],
  },
  { tag: "h3", parts: [{ html: "How does it work?", plain: true }] },
  {
    tag: "ol",
    items: [
      ["Your senses, like your eyes, ears and skin, notice something."],
      ["Nerves send a signal to your brain."],
      ["Your brain decides what to do."],
      ["Nerves send a new signal to your muscles, and you move!"],
    ],
  },
  {
    tag: "p",
    parts: [
      "All this happens so fast that you can catch a ball in less than a second.",
    ],
  },
];

const howFastText = [
  {
    tag: "p",
    parts: [
      { html: "<strong>Reaction time</strong> is", plain: true },
      { html: "measured in milliseconds (ms).", done: true },
      "There are 1,000 milliseconds in one second.",
      "Most young adults take about 218 ms to react to something they see.",
      "That's about one-fifth of a second!",
    ],
  },
];

const whyDifferentText = [
  {
    tag: "p",
    parts: [
      "<strong>Reaction times</strong> change from person to person,",
      "and they can change from one try to the next.",
      { html: "Things like:", plain: true },
    ],
  },
  {
    tag: "ul",
    items: [
      ["how awake you are"],
      ["how much you are concentrating"],
      ["practice"],
    ],
  },
  {
    tag: "p",
    parts: [
      "All of this can make a difference.",
      "That is why scientists do an experiment many times and use an average.",
    ],
  },
];

/* ---------- Fair test planning ---------- */
const variableIdentify = ref([]);
const fairTestVariables = reactive(["Independent", "Dependent", "Controlled"]);
const questionActivity = ref(null);

// The student's testable question fills in the prediction table's change / measure.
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

/* ---------- Reaction test results, shared with the graph ---------- */
const results = ref(emptyResults());

/* ---------- Observations ---------- */
const completedSoFar = [
  "Background information about the nervous system",
  "Identified the independent, dependent and controlled variables",
  "Written a testable question",
  "Written a reasoned prediction",
  "Completed the reaction time test and collected real data in a table",
  "Turned your data into a graph of your choosing",
];

/* ---------- Conclusion: one box per colour ---------- */
const conclusionParts = [
  {
    key: "supported",
    colour: "pink",
    prompt:
      "Is your reasoned prediction supported, not supported or partially supported?",
    placeholder: "My prediction that … was …",
  },
  {
    key: "data",
    colour: "blue",
    prompt: "Use the data in your graph to explain the results.",
    placeholder: "My average reaction time with … was … ms, which was …",
  },
  {
    key: "why",
    colour: "orange",
    prompt: "Explain why you think you got this result.",
    placeholder: "I think this is because …",
  },
];

/* ---------- Poster ---------- */
const posterTemplate = asset(
  "downloads/lesson8/scientific-poster-template.pdf",
);
const reportTemplate = asset(
  "downloads/lesson8/scientific-report-template.pdf",
);

const posterChecklist = [
  { id: "question", label: "Testable question - across the top" },
  {
    id: "background",
    label:
      "Background information - the nervous system, reaction time, what the experiment is and your reasoned prediction",
  },
  { id: "design", label: "Experimental design - draw the experiment" },
  { id: "variables", label: "Variables - under your drawing" },
  { id: "results", label: "Tables and graphs - your results table and graph" },
  { id: "observations", label: "Our observations" },
  { id: "conclusion", label: "Conclusion" },
];
const posterCheck = ref(null);
</script>

<template>
  <!-- Page renders the vocabulary modal and the hidden teacher menu
       (opened by clicking the lesson title five times). -->
  <Page
    lessonId="lesson8"
    title="Lesson 8 - Communicating Science"
    :sections="sections"
    :glossary="glossary"
  >
    <template #lesson-intro>
      <LessonIntro
        label="Lesson 8"
        title="Communicating Science"
        :objective="objective"
        :criteria="criteria"
      >
        <template #observation>
          <h2>How fast can you react?</h2>
          <p>
            <strong>Neuroscientists</strong> study the brain and the signals
            that zoom along your nerves. Your <strong>reaction time</strong> is
            how long it takes you to move on purpose after you notice something,
            like catching a ball.
          </p>
          <p>
            In this lesson, you will test your own
            <strong>reaction time</strong> and find out how animals do it, from
            the fastest to the slowest!
          </p>
        </template>
      </LessonIntro>
    </template>

    <template #sections>
      <!-- ==================================================
           1. THE NERVOUS SYSTEM
           ================================================== -->
      <Section name="nervous-system">
        <NerveImpulse />

        <Card class="l8-card">
          <Callout
            tag="p"
            class="l8-activity-instruction"
            margin="0 0 md"
            :border="{ width: 'md' }"
          >
            <strong>Activity:</strong> Click on the information you think is
            most important to highlight it. The first one has been done for you.
          </Callout>
          <HighlightText
            name="nervous-system-highlight"
            :blocks="nervousSystemText"
            :required="3"
          />
        </Card>
      </Section>

      <!-- ==================================================
           2. REACTION TIME
           ================================================== -->
      <Section name="reaction-time">
        <Card class="l8-card">
          <p>
            <strong>Reaction time</strong> is how long it takes you to start
            moving after you notice something.
          </p>
          <p>
            Imagine you are riding your bike when a ball rolls onto the path.
            First your eyes see the ball. Next, nerve signals zoom to your
            brain. Your brain decides to start braking. Then more signals zoom
            to your hand, and your fingers squeeze the brake.
            <strong>Reaction time</strong> is the time from the moment you see
            the ball to the moment your fingers start to squeeze.
          </p>
        </Card>

        <Callout
          tag="p"
          class="l8-activity-instruction"
          margin="0 0 md"
          :border="{ width: 'md' }"
        >
          <strong>Activity:</strong> Click on the information you think is most
          important to highlight it. The first one has been done for you.
        </Callout>
        <Grid :cols="2" gap="lg" class="l8-bubbles">
          <Card
            class="l8-bubble"
            :accent="{ color: 'line--accent', top: 'xl' }"
          >
            <h3>How fast is it?</h3>
            <HighlightText name="how-fast-highlight" :blocks="howFastText" />
          </Card>
          <Card
            class="l8-bubble"
            :accent="{ color: 'line--danger', top: 'xl' }"
          >
            <h3>Why is it different for everyone?</h3>
            <HighlightText
              name="why-different-highlight"
              :blocks="whyDifferentText"
            />
          </Card>
        </Grid>
      </Section>

      <!-- ==================================================
           3. OTHER ANIMALS (content still being written)
           ================================================== -->
      <Section name="animal-reaction-times">
        <!-- TODO: information about different animals, lots of animal photos,
             and a sorting activity (slowest to fastest, compared with an
             average human). -->
        <Card
          class="l8-placeholder"
          padding="xl"
          margin="0 0 lg"
          :background="{ color: 'bg--info' }"
          :border="{ width: 'lg', style: 'dashed', radius: 'md' }"
          :shadow="{ size: 'none' }"
        >
          <span aria-hidden="true">🐆🐢🪰</span>
          <p>
            Which animals react the fastest? Which are the slowest? Find out how
            you compare.
          </p>
          <small>Coming soon</small>
        </Card>
      </Section>

      <!-- ==================================================
           4. FAIR TEST TIME: VARIABLES, QUESTION, PREDICTION
           ================================================== -->
      <Section name="fair-test-plan">
        <Card class="l8-card">
          <h3>Reaction Time Test</h3>
          <p>
            You will be using your sense of sight to measure how quickly you
            react to a traffic light changing. In this
            <strong>fair test</strong>, every time you see a green light, you
            will click the mouse as fast as you can. You will do this in 3
            different conditions:
          </p>
          <ul>
            <li>using both eyes</li>
            <li>your left eye only</li>
            <li>your right eye only.</li>
          </ul>
        </Card>

        <h3 class="l8-step-heading">
          What are the variables in this <strong>fair test</strong>?
        </h3>
        <VariableSummary />
        <InputResponse ref="variableIdentify" class="l8-variable-identify">
          <ResponseBox
            v-for="variable of fairTestVariables"
            :group-key="variable"
            type="textarea"
            :min="1"
            :max="1"
            :aria-label="variable + 'variable'"
            add-label="Save"
          >
            <p>{{ variable }}</p>
          </ResponseBox>
        </InputResponse>

        <template v-if="variableIdentify.complete">
          <h3 class="l8-step-heading pop-in">
            Use this information to write a
            <strong>testable question</strong>.
          </h3>
          <InvestigationQuestion
            ref="questionActivity"
            name="reaction-question"
            class="pop-in"
            steps
            :first-options="[
              'eyes used',
              'hand used to click',
              'number of tests',
            ]"
            :second-options="['reaction time', 'distance from the screen']"
            @change="question = $event"
          />
        </template>

        <PredictionTable
          v-if="questionActivity?.isComplete"
          name="reaction-prediction"
          class="pop-in"
          :context="predictionContext"
          :conditions="['one eye only', 'both eyes']"
        >
          <template #before>
            <h3 class="l8-step-heading">
              Now make a <strong>reasoned prediction</strong>. What do you think
              is going to be the end result?
            </h3>
          </template>
        </PredictionTable>
      </Section>

      <!-- ==================================================
           5. THE REACTION TIME TEST
           ================================================== -->
      <Section name="reaction-test">
        <Callout
          tag="p"
          class="l8-callout"
          :background="{ color: 'bg--success' }"
        >
          Now it's time to put your own <strong>reaction time</strong> to the
          test! Make sure you are in an area without distractions.
        </Callout>
        <ReactionTimeTest
          name="reaction-time-test"
          @change="results = $event"
        />
      </Section>

      <!-- ==================================================
           6. GRAPH THE RESULTS
           ================================================== -->
      <Section name="results-graph">
        <Card class="l8-card">
          <p>
            Now that you have your data from your reaction time test, you need
            to make a graph to visualise your results. Select either the bar
            graph or line graph to start building.
          </p>
          <ul>
            <li>
              A <strong>line graph</strong> will show a trend between all 3
              conditions and each test.
            </li>
            <li>
              A <strong>bar graph</strong> will show the difference between each
              condition's average.
            </li>
          </ul>
          <p>You decide what you want to share.</p>
        </Card>
        <ReactionGraph name="reaction-graph" :results="results" />
      </Section>

      <!-- ==================================================
           7. OBSERVATIONS
           ================================================== -->
      <Section name="observations">
        <Grid :cols="2" gap="lg">
          <Card class="l8-card">
            <h3>Here is what you have completed so far:</h3>
            <ul class="l8-done-list">
              <li v-for="item in completedSoFar" :key="item">{{ item }}</li>
            </ul>
          </Card>
          <Card class="l8-card">
            <h3>What did you notice about how the experiment went?</h3>
            <p>Here you can mention:</p>
            <ul>
              <li>How did you do the experiment?</li>
              <li>Were the instructions clear?</li>
              <li>Did you make any mistakes?</li>
              <li>Did you do extra steps?</li>
              <li>What was easy or hard?</li>
            </ul>
          </Card>
        </Grid>

        <InputResponse class="l8-written">
          <ResponseBox
            group-key="observations"
            type="textarea"
            :min="1"
            :max="1"
            placeholder="During the reaction time experiment I observed…"
            aria-label="Your observations"
            add-label="Save"
          >
            <h3>Now it is time to write your observations.</h3>
          </ResponseBox>
        </InputResponse>
      </Section>

      <!-- ==================================================
           8. CONCLUSION
           ================================================== -->
      <Section name="conclusion">
        <p>
          To write a conclusion, go back and look at your
          <strong>reasoned prediction</strong>. Decide if your results
          supported, did not support or partially supported it. Then explain why
          you think you got these results. Here is an example:
        </p>

        <Grid cols="2fr 3fr" gap="lg" align="start">
          <Card class="l8-card" :eyebrow="{ content: 'Example' }">
            <h3>Reasoned prediction</h3>
            <p>
              If I use my right eye only, then my reaction time will be faster.
              This is because I am right-handed, so my right eye will see faster
              than my left eye.
            </p>
            <h3>Conclusion</h3>
            <ul class="l8-conclusion-example">
              <li class="is-pink">
                My prediction that if I use my right eye only, my reaction time
                will be faster was not supported.
              </li>
              <li class="is-blue">
                My average reaction time with my right eye was 323 ms, which was
                77 ms slower than my left eye's reaction time and 58 ms slower
                than using both eyes.
              </li>
              <li class="is-orange">
                I think this is because I was getting distracted while doing the
                test for my right eye only.
              </li>
            </ul>
          </Card>
          <ReactionChart :results="EXAMPLE_RESULTS" />
        </Grid>

        <ul class="l8-colour-key">
          <li class="is-pink">
            <strong>Pink</strong> = Is my reasoned prediction supported, not
            supported or partially supported?
          </li>
          <li class="is-blue">
            <strong>Blue</strong> = Use the data in the graph to explain the
            results
          </li>
          <li class="is-orange">
            <strong>Orange</strong> = Explain why you think you got this result
          </li>
        </ul>

        <InputResponse class="l8-written">
          <h3>
            Now you try. Use the colour coding from the example to help you.
          </h3>
          <ResponseBox
            v-for="part in conclusionParts"
            :key="part.key"
            :group-key="part.key"
            :class="['l8-conclusion-box', `is-${part.colour}`]"
            type="textarea"
            :min="1"
            :max="1"
            :placeholder="part.placeholder"
            :aria-label="part.prompt"
            add-label="Save"
          >
            <p class="l8-conclusion-prompt">{{ part.prompt }}</p>
          </ResponseBox>
        </InputResponse>
      </Section>

      <!-- ==================================================
           9. POSTER OR REPORT
           ================================================== -->
      <Section name="poster">
        <Card class="l8-card">
          <p>
            Now you are ready to put this all together as a
            <strong>SCIENTIFIC POSTER</strong> or <strong>REPORT</strong>!
          </p>
          <Button
            class="l8-template-button"
            :href="posterTemplate"
            target="_blank"
            rel="noopener"
            symbol="📄"
          >
            Open the poster template
          </Button>
          <Button
            class="l8-template-button"
            :href="reportTemplate"
            target="_blank"
            rel="noopener"
            symbol="📄"
          >
            Open the report template
          </Button>
        </Card>

        <h3 class="l8-step-heading">
          Here is what you need to put where in the poster:
        </h3>
        <Media
          :src="posterGuideImg"
          alt="Poster template layout. The testable question goes across the top. Background information (the nervous system, reaction time, what the experiment is and your reasoned prediction) goes top left. Draw the experiment in the experimental design box, with the variables underneath. Your results table and graph go top right, your observations in the middle right, and your conclusion bottom right."
        />

        <SelectItems
          ref="posterCheck"
          name="poster-checklist"
          :items="posterChecklist"
          list-class="l8-checklist"
          item-class="l8-checklist-item"
        >
          <h3>Tick each part once it is on your poster:</h3>
        </SelectItems>

        <LessonEndCard
          v-if="posterCheck?.complete"
          :lesson-number="8"
          :practiced="[
            'Testing your reaction time in a fair test',
            'Turning your results into a graph',
            'Writing observations and a conclusion',
            'Sharing your findings as a scientific poster or report',
          ]"
        />
      </Section>
    </template>
  </Page>
</template>

<style>
[data-page="lesson8"] {
  --l8-pink: #f6c9de;
  --l8-blue: var(--blue--soft);
  --l8-orange: var(--orange--soft);

  .l8-card h3 {
    margin-top: 0;
  }

  .l8-card p,
  .l8-card li {
    line-height: 1.6;
  }

  .l8-step-heading {
    margin: var(--margin--xl) 0 var(--margin--md);
    color: var(--text);
    font-size: 1.15rem;
  }

  .l8-callout {
    font-weight: var(--font-weight--semibold);
  }

  /* ---------- Placeholders for content still being made ---------- */

  .l8-placeholder {
    display: grid;
    justify-items: center;
    gap: var(--space--sm);

    text-align: center;
  }

  .l8-placeholder span {
    font-size: 2.4rem;
  }

  .l8-placeholder p {
    margin: 0;
    font-weight: var(--font-weight--bold);
  }

  .l8-placeholder small {
    color: var(--text--muted);
    font-weight: var(--font-weight--bold);
    text-transform: uppercase;
    letter-spacing: var(--letter-spacing--sm);
  }

  /* ---------- Reaction time bubbles ---------- */

  .l8-bubble h3 {
    margin: 0 0 var(--margin--sm);
    color: var(--text--accent);
  }

  /* ---------- Observations ---------- */

  .l8-done-list {
    padding: 0;
    list-style: none;
  }

  .l8-done-list li {
    position: relative;
    margin-bottom: var(--margin--sm);
    padding-left: 32px;
  }

  .l8-done-list li::before {
    content: "✓";
    position: absolute;
    left: 0;
    top: 0;

    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;

    background: var(--bg--success);
    border: var(--border--md);
    border-radius: 6px;

    font-size: var(--font-size--sm);
    font-weight: var(--font-weight--bold);
  }

  .l8-written {
    display: grid;
    gap: var(--space--lg);
    margin-top: var(--margin--lg);
  }

  .l8-written h3 {
    margin: 0 0 var(--margin--sm);
  }

  .l8-written textarea {
    width: 100%;
    min-height: 110px;
    padding: var(--padding--md);
    font-family: inherit;
    text-align: left;
  }

  /* Button's display rule beats [hidden]: hide Save once the answer is saved */
  .l8-written [data-tr-add][hidden] {
    display: none;
  }

  .l8-written .ir-answer {
    text-align: left;
    line-height: 1.5;
  }

  /* ---------- Variables: label, box and button in one row ---------- */

  .l8-variable-identify {
    display: grid;
    gap: var(--space--md);
  }

  .l8-variable-identify [data-tr-group],
  .l8-variable-identify .student-entry {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space--md);
  }

  .l8-variable-identify [data-tr-group] > p {
    flex: 0 0 8em;
    margin: 0;
    font-weight: var(--font-weight--bold);
    text-align: left;
  }

  .l8-variable-identify .student-entry {
    flex: 1 1 16em;
    min-width: 0;
  }

  .l8-variable-identify textarea {
    flex: 1 1 12em;
    width: auto;
    min-width: 0;
    min-height: 0;
    padding: var(--padding--sm) var(--padding--md);
    font-family: inherit;
    text-align: left;
  }

  .l8-variable-identify [data-tr-add][hidden] {
    display: none;
  }

  /* the saved answer and its delete button sit on one line too */
  .l8-variable-identify [data-tr-list] {
    flex: 1 1 12em;
    min-width: 0;
  }

  /* boxed like the text box it replaces, delete button at the end */
  .ir-answer {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: space-between;
    gap: var(--space--md);
    min-height: 48px;
    padding: var(--padding--sm) var(--padding--sm) var(--padding--sm)
      var(--padding--md);
    border: var(--border--md);
    border-radius: var(--radius--sm);
    background: #fff;
    text-align: left;
    line-height: 1.4;
  }

  .ir-answer span {
    overflow-wrap: anywhere;
  }

  .ir-answer .delete-answer {
    flex: none;
  }

  /* ---------- Conclusion colour coding ---------- */

  .is-pink {
    --l8-colour: var(--l8-pink);
  }

  .is-blue {
    --l8-colour: var(--l8-blue);
  }

  .is-orange {
    --l8-colour: var(--l8-orange);
  }

  .l8-conclusion-example {
    display: grid;
    gap: var(--space--sm);
    padding: 0;
    list-style: none;
  }

  .l8-conclusion-example li,
  .l8-colour-key li {
    padding: var(--padding--sm) var(--padding--md);
    background: var(--l8-colour);
    border-radius: var(--radius--sm);
    border: var(--border--md);
  }

  .l8-colour-key {
    display: grid;
    gap: var(--space--sm);
    margin: var(--margin--lg) 0 0;
    padding: 0;
    list-style: none;
  }

  .l8-conclusion-box {
    padding: var(--padding--lg);

    background: var(--l8-colour);
    border: var(--border--md);
    border-radius: var(--radius--md);
  }

  .l8-conclusion-prompt {
    margin: 0 0 var(--margin--sm);
    font-weight: var(--font-weight--bold);
  }

  /* ---------- Poster ---------- */

  .l8-template-button {
    display: inline-block;
    --ui-bg: var(--bg--highlight--strong);
    --ui-color: var(--text--on-highlight);
    --button-bg-hover: var(--bg--highlight--alt);
  }

  .l8-checklist {
    display: grid;
    gap: var(--space--sm);
    margin-top: var(--margin--md);
  }

  .l8-checklist-item {
    display: flex;
    align-items: center;
    gap: var(--space--md);
    padding: var(--padding--md) var(--padding--lg);
    cursor: pointer;

    background: var(--bg--card);
    border: var(--border--md);
    border-radius: var(--radius--sm);
  }
}
</style>
