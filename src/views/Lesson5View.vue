<script setup>
import { asset } from "@/utils/asset.js";
import "@/styles/pages/lesson5.css";
import { ref } from "vue";
import Page from "@/components/layout/Page.vue";
import Section from "@/components/layout/Section.vue";
import LessonIntro from "@/components/content/LessonIntro.vue";
import Button from "@/components/ui/Button.vue";
import StopAndCheck from "@/components/content/StopAndCheck.vue";
import SpotlightSurvey from "@/components/lessons/lesson5/SpotlightSurvey.vue";
import SiteOneBarGraph from "@/components/lessons/lesson5/SiteOneBarGraph.vue";
import SiteTwoBarGraph from "@/components/lessons/lesson5/SiteTwoBarGraph.vue";
import CompareSites from "@/components/lessons/lesson5/CompareSites.vue";
import Media from "@/components/ui/Media.vue";
import { openPDF } from "@/composables/useModal.js";
import Card from "@/components/ui/Card.vue";
import NumberBadge from "@/components/ui/NumberBadge.vue";
import Pill from "@/components/ui/Pill.vue";
import Callout from "@/components/ui/Callout.vue";
import Grid from "@/components/layout/Grid.vue";
import LessonCard from "@/components/content/LessonCard.vue";

// Learning objective and success criteria shown in the lesson intro
const objective =
  "We are learning how to represent <strong>fair test data</strong> in a <strong>bar graph</strong>.";
const criteria = [
  "I am learning how to <strong>collect and visualise data</strong>.",
  "I can <strong>label axes</strong> and <strong>plot data points</strong> as bars on a bar graph.",
  "I can use a bar graph to <strong>analyse the results of a fair test</strong>.",
];

// The four steps in the intro's "Constructing a bar graph" card
const graphSteps = [
  {
    title: "On the horizontal x-axis:",
    points: ["The categories or groups you are changing or comparing."],
  },
  {
    title: "On the vertical y-axis:",
    points: [
      "The dependent variable - the thing you measure.",
      "If the test is repeated, use the average value.",
    ],
  },
  {
    title: "Draw a bar for each category",
    points: [
      "The height of the bar shows the y-axis value for each group or category.",
      "Keep all bars the same width.",
    ],
  },
  {
    title: "Give your graph a title",
    points: ["The title shows what your fair test is investigating."],
  },
];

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
  "Bar graph":
    "A graph that uses separate bars to compare amounts across different categories.",
};

// Sections of the page. Order defines the unlock chain.
const sections = [
  {
    id: "bar-practice",
    title: "Part A: Help save Leadbeater's possum",
  },
  {
    id: "bar-construction",
    title: "Part B: Draw a bar graph to view Site 1 results",
  },
  {
    id: "bar-follow-up",
    title: "Part C : Draw a bar graph to view Site 2 results",
  },
  {
    id: "bar-compare",
    title: "Part D : Compare Site 1 and Site 2 on One Graph",
  },
];

// What to look for in the example graphs (a prompt, not checked)
const graphChecklist = [
  {
    title: "A clear title",
    text: "Explains what the fair test is investigating.",
  },
  {
    title: "An x-axis label and the groups or categories compared",
    text: "Shows the categories or groups being compared.",
  },
  {
    title: "A y-axis label and units",
    text: "Shows what was measured or counted and the units used.",
  },
];

const IMG = asset("images/lesson5/");
const animals = [
  { name: "Leadbeater's Possum", image: "leadbeaters_possum_1.png" },
  { name: "Yellow-bellied Glider", image: "YBGlider_2.png" },
  { name: "Ringtail Possum", image: "ringtail_1.png" },
  { name: "Powerful Owl", image: "powerful_owl_1.png" },
  { name: "Feral deer", image: "male_deer_1.png" },
];

// Each part's reset button clears everything in its section; Parts B-D also
// put state classes on their section (lesson5.css lays them out from those).
const practiceSection = ref(null);
const constructionSection = ref(null);
const followUpSection = ref(null);
const compareSection = ref(null);
const survey = ref(null);
const partB = ref(null);
const partC = ref(null);
const partD = ref(null);
</script>

<template>
  <!-- Page renders the vocabulary modal and the hidden teacher menu
       (opened by clicking the lesson title five times). -->
  <Page
    lessonId="lesson5"
    title="Lesson 5 - Using Bar Graphs to Visualise Data"
    :sections="sections"
    :glossary="glossary"
  >
    <!-- ==================================================
         LESSON INTRODUCTION
         ================================================== -->
    <template #lesson-intro>
      <LessonIntro
        label="Lesson 5"
        title="Using Bar Graphs to Visualise Data"
        :worksheet="asset('worksheets/l5-worksheet.pdf')"
        :objective="objective"
        :criteria="criteria"
      >
        <template #actions>
          <Button
            class="project-resource-button bar-data-resource-button"
            symbol="📄"
            @click="
              openPDF(
                asset('downloads/lesson5/visualising-data.pdf'),
                'Visualising Data',
              )
            "
          >
            Visualising Data
          </Button>
        </template>

        <template #observation>
          <h2>Drawing a bar graph</h2>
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
      <!-- ==================================================
           PART A - PROJECT POSSUM AND THE SITE 1 SURVEY
           ================================================== -->
      <Section
        ref="practiceSection"
        name="bar-practice"
        class="student-challenge"
      >
        <div class="project-possum-flow">
          <Card
            tag="article"
            class="project-step-card"
            :background="{ color: 'bg--surface' }"
            :border="{ width: 'lg', radius: 'md' }"
            :shadow="{ size: 'sm' }"
            margin="0"
          >
            <div class="project-step-heading">
              <NumberBadge size="lg" :text="{ weight: 'extrabold' }"
                >1</NumberBadge
              >
              <div>
                <h3>Project Possum</h3>
              </div>
            </div>

            <div class="project-species-layout">
              <div class="project-species-copy">
                <Callout
                  class="project-species-lead"
                  :accent="{ color: 'line--highlight', left: 'xl' }"
                  padding="lg"
                  margin="0"
                >
                  <p>
                    Leadbeater's possums live in forests in Victoria, Australia.
                    They are <strong>critically endangered</strong>. We want to
                    learn more about where they live and what they need to
                    survive.
                  </p>
                  <div class="project-flyer-row">
                    <p>Learn more about these possums:</p>
                    <Button
                      class="project-resource-button project-possum-flyer-button"
                      @click="
                        openPDF(
                          asset(
                            'downloads/lesson5/leadbeaters-possum-flyer.pdf',
                          ),
                          'Meet the Leadbeater\'s Possum',
                        )
                      "
                    >
                      Read possum flyer
                    </Button>
                  </div>
                  <div class="project-mission">
                    <p>
                      <strong>Your mission:</strong> You work for Parks Victoria
                      as a ranger in the Toolangi State Forest. You plan a fair
                      test comparing two forest areas —
                      <strong>Site 1 and Site 2</strong>. Count five different
                      animal species living at each site.
                    </p>
                    <p>
                      <strong>Interesting fact:</strong> The year before, a
                      family of Leadbeater's possums was seen at each site.
                    </p>
                  </div>
                </Callout>
              </div>

              <Card
                tag="aside"
                class="project-species-portrait"
                aria-label="Leadbeater's Possum"
                :border="{ radius: 'md' }"
                :shadow="{ size: 'none' }"
                padding="lg"
                margin="0"
              >
                <Pill
                  class="project-status-chip"
                  :background="{ color: 'bg--danger' }"
                  :text="{ color: 'text', size: 'xs', weight: 'extrabold' }"
                  :shadow="{ size: 'none' }"
                  padding="xs sm"
                  >Critically endangered</Pill
                >
                <img
                  :src="IMG + 'leadbeaters_possum_1.png'"
                  alt="Leadbeater's Possum"
                />
                <strong>Leadbeater's Possum</strong>
                <small>Species that Project Possum wants to protect</small>
              </Card>
            </div>
          </Card>

          <Card
            tag="article"
            class="project-step-card"
            :background="{ color: 'bg--surface' }"
            :border="{ width: 'lg', radius: 'md' }"
            :shadow="{ size: 'sm' }"
            margin="0"
          >
            <div class="project-step-heading">
              <NumberBadge
                size="lg"
                :text="{ weight: 'extrabold' }"
                :background="{ color: 'bg--accent' }"
                >2</NumberBadge
              >
              <div>
                <h3>Compare Site 1 with Site 2</h3>
                <p>List any differences you can see</p>
              </div>
            </div>

            <!-- Site 1 is designed to contain more Leadbeater's Possums than
                 Site 2. Do not reveal that result before students collect
                 the evidence. -->
            <div
              class="project-site-rail"
              aria-label="Two-site Project Possum investigation"
            >
              <Card
                class="project-site-card current"
                :background="{ color: 'bg--success' }"
                :border="{ radius: 'sm' }"
                :shadow="{ size: 'none' }"
                :accent="{ color: 'line--success', top: 'xl' }"
                padding="lg"
                margin="0"
              >
                <div class="project-site-copy">
                  <h4>Site 1: Thick Understory</h4>
                </div>
                <div class="project-site-image">
                  <img :src="IMG + 'site_1_day.png'" alt="Site 1" />
                </div>
              </Card>

              <div class="project-site-arrow" aria-hidden="true">→</div>

              <Card
                class="project-site-card future"
                :background="{ color: 'bg--accent' }"
                :border="{ radius: 'sm' }"
                :shadow="{ size: 'none' }"
                :accent="{ color: 'line--accent', top: 'xl' }"
                padding="lg"
                margin="0"
              >
                <div class="project-site-copy">
                  <h4>Site 2: Thin Understory</h4>
                </div>
                <div class="project-site-image">
                  <img :src="IMG + 'site_2_day.png'" alt="Site 2" />
                </div>
              </Card>
            </div>

            <Grid :cols="2" gap="sm" class="project-question-grid">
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
                  Does a <strong>change in the understory</strong> affect the
                  <strong>number of Leadbeater's possums</strong> in the forest?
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
                  When there is <strong>more understory</strong> the
                  <strong>number of Leadbeaters possums</strong> will
                  <strong>increase.</strong>
                </p>
              </Card>
            </Grid>
          </Card>

          <Card
            tag="article"
            class="project-step-card"
            :background="{ color: 'bg--surface' }"
            :border="{ width: 'lg', radius: 'md' }"
            :shadow="{ size: 'sm' }"
            margin="0"
          >
            <div class="project-step-heading">
              <NumberBadge
                size="lg"
                :text="{ weight: 'extrabold' }"
                :background="{ color: 'bg--info--strong' }"
                >3</NumberBadge
              >
              <h3>The fair test plan</h3>
            </div>

            <Grid
              :cols="2"
              gap="lg"
              class="variable-type-grid"
              aria-label="Variables in the Site 1 and Site 2 fair test"
            >
              <Card class="variable-type-card independent">
                <template #eyebrow>Change</template>
                <h3>Independent variable</h3>
                <p>Compare forest Site 1 and Site 2.</p>
              </Card>

              <Card class="variable-type-card dependent">
                <template #eyebrow>Measure</template>
                <h3>Dependent variable</h3>
                <p>Count the number of each animal.</p>
              </Card>

              <Card class="variable-type-card controlled">
                <template #eyebrow>Keep the same</template>
                <h3>Controlled variables</h3>
                <ul>
                  <li>
                    Controlled size: Each site is the size of the Melbourne
                    Cricket Ground. This is the size of the territory of a
                    family of Leadbeater's possums.
                  </li>
                  <li>
                    Controlled time: You will count animals between 7pm and 9pm
                    at night.
                  </li>
                  <li>
                    Controlled equipment: You will use the same equipment to
                    count the animals.
                  </li>
                  <li>
                    Controlled people: You will have the same team carry out the
                    count at each site.
                  </li>
                </ul>
              </Card>
            </Grid>

            <Card>
              <p>
                You start by training your team to recognise these 5 animals at
                night:
              </p>
            </Card>

            <div
              class="project-animal-grid"
              aria-label="Animals to count at Site 1"
            >
              <Card
                v-for="animal in animals"
                :key="animal.name"
                class="project-animal-card"
                :background="{ color: 'bg--card' }"
                :border="{ radius: 'sm' }"
                :shadow="{ size: 'none' }"
                padding="lg md"
                margin="0"
              >
                <div class="project-animal-picture">
                  <img :src="IMG + animal.image" alt="" />
                </div>
                <strong>{{ animal.name }}</strong>
              </Card>
            </div>

            <Callout
              class="project-survey-tip"
              :accent="{ color: 'line--highlight', left: 'xl' }"
              margin="md 0 0"
            >
              <strong>Remember:</strong> When counting animals, zero is still
              data. If you do not observe one of the target animals, record
              <strong>0</strong>.
            </Callout>
          </Card>
        </div>

        <div>
          <Card
            class="project-spotlight-intro"
            :background="{ color: 'bg--info' }"
            :border="{ width: 'lg', radius: 'md' }"
            :shadow="{ size: 'sm' }"
            padding="lg"
          >
            <NumberBadge
              size="lg"
              :text="{ weight: 'extrabold' }"
              :background="{ color: 'bg--highlight--alt' }"
              >4</NumberBadge
            >
            <div>
              <h3>
                Spotlighting activity - Count the number of animals at site 1
              </h3>
              <div>
                <ul>
                  <li>Click on the “Wait until night” button.</li>
                  <li>
                    Move the spotlight and click to select animals as you find
                    them.
                  </li>
                  <li>
                    Use the "Check my count" button. Have you found all the
                    animals? If not, keep searching.
                  </li>
                </ul>
              </div>
            </div>
            <Pill
              class="project-site-one-badge"
              :background="{ color: 'bg--highlight--alt' }"
              :text="{ color: 'text', weight: 'extrabold' }"
              :shadow="{ size: 'none' }"
              padding="sm md"
              >Site 1</Pill
            >
          </Card>

          <SpotlightSurvey ref="survey" name="spotlight-survey" />
        </div>

        <StopAndCheck v-if="survey?.countsCorrect" name="visualising-check">
          <template #content>
            <p>
              Which one most clearly shows the difference between numbers of
              each animal?
            </p>
          </template>
          <template #answer>
            You can easily see differences between the numbers of each animal
            when the counters are laid out in a flat line. This looks like a
            <strong>bar graph</strong>. It is useful for comparing the numbers
            of each group of animals counted.
          </template>
        </StopAndCheck>

        <div class="reset-button-container">
          <Button :is-reset="true" @click="practiceSection?.reset()" />
        </div>
      </Section>

      <!-- ==================================================
           PART B - CONSTRUCT THE SITE 1 BAR GRAPH
           ================================================== -->
      <Section
        ref="constructionSection"
        name="bar-construction"
        :class="{ 'partb-build-active': partB?.buildActive }"
      >
        <!-- The section title comes from the sections array above.
             Keep this PDF button OUTSIDE the title pill. -->
        <Button
          class="project-resource-button partb-header-guide-button"
          symbol="📄"
          @click="
            openPDF(
              asset('downloads/lesson5/visualising-data.pdf'),
              'How to make a bar graph',
            )
          "
        >
          How to make a bar graph
        </Button>
        <SiteOneBarGraph ref="partB" @reset="constructionSection?.reset()" />
      </Section>

      <!-- ==================================================
           PART C - SITE 2 BAR GRAPH PRACTICE
           ================================================== -->
      <Section
        ref="followUpSection"
        name="bar-follow-up"
        class="student-challenge partc-site2-workbench"
        :class="{ 'partc-bars-active': partC?.barsActive }"
      >
        <Card
          class="partc-story-card partc-site2-story"
          :background="{ color: 'bg--accent' }"
          :border="{ width: 'lg', radius: 'md' }"
          :shadow="{ size: 'sm' }"
          padding="lg xl"
          margin="0 0 lg"
        >
          <div class="partc-site2-story-copy">
            <p>
              You counted the number of each animal at
              <strong>Site 2</strong>.
            </p>
            <p>
              An example of what you found on night 1 is shown in the picture.
            </p>
          </div>
        </Card>

        <Card
            class="partc-site-image-stage"
            :border="{ width: 'lg', radius: 'md' }"
            :shadow="{ size: 'sm' }"
            padding="md"
            margin="0 0 lg"
          >
          <div class="partc-site-image">
            <img
              :src="IMG + 'site_2_night.png'"
              alt="Nighttime forest at Site 2"
            />
          </div>
        </Card>

        <SiteTwoBarGraph ref="partC" @reset="followUpSection?.reset()" />
      </Section>

      <!-- ==================================================
           PART D - BOTH SITES ON ONE GRAPH
           ================================================== -->
      <Section
        ref="compareSection"
        name="bar-compare"
        class="student-challenge partd-site-compare-workbench"
        :class="partD?.sectionClass"
      >
        <Card
          class="partd-intro-card"
          :background="{ color: 'bg--accent' }"
          :border="{ width: 'lg', radius: 'md' }"
          :shadow="{ size: 'sm' }"
          padding="md"
          margin="0 0 lg"
        >
          <div>
            <p>
              It is easier to compare site 1 and 2 if results are on one
              <strong>graph</strong>. This helps you to look for differences.
            </p>
          </div>
        </Card>

        <CompareSites ref="partD" @reset="compareSection?.reset()" />
      </Section>
    </template>
  </Page>
</template>
