<script setup>
import { asset } from "@/utils/asset.js";
import LessonIntro from "@/components/content/LessonIntro.vue";
import Expedition from "@/components/lessons/lesson7/Expedition.vue";

// Terms shown in the vocabulary modal ("Field guide"): { word: description }
const glossary = {
  "Scientific diagram":
    "A simplified representation of an experimental set-up using clear conventions and equipment symbols.",
  "Scientific drawing":
    "A clear, accurate line drawing used to record an observation.",
  "Fair test":
    "An investigation where the variable being tested is changed while relevant conditions are kept the same.",
  Observation:
    "Information collected by carefully noticing and recording features or changes.",
};

// Learning objective and success criteria shown in the lesson intro
const objective =
  "We are learning to record experiment setups and observations using <strong>scientific drawings</strong>.";
const criteria = [
  "I can identify the features of a good scientific drawing.",
  "I can draw an experiment setup using the correct equipment symbols.",
  "I can make a scientific drawing to record what I observe.",
];

document.title = "Lesson 7 - Drawing Scientifically";
</script>

<template>
  <main class="page expedition-page">
    <div class="expedition-intro">
      <LessonIntro
        label="Lesson 7"
        title="Drawing Scientifically"
        :worksheet="asset('worksheets/l7-worksheet.pdf')"
        :objective="objective"
        :criteria="criteria"
      >
        Scientists use drawings to share what they see. In this lesson, you
        will learn two drawing skills. First, you will draw a diagram of an
        experiment set-up. Then, you will draw what you observe.

        <template #observation>
          <h2>Meet the species hunters</h2>
          <p>
            <strong>Biological taxonomists</strong> are scientists who find and
            name new species. They use drawings to show the key features that
            make each species different. A drawing can even show how an animal
            looked in life.
          </p>
        </template>
      </LessonIntro>
    </div>

    <!-- The game, with the vocabulary modal and the hidden teacher menu
         (opened by clicking the lesson title five times). -->
    <Expedition :glossary="glossary" />
  </main>
</template>

<style scoped>
/* Same width as the intro on the other lessons (Page.vue); the game below stays full-width. */
.expedition-intro {
  width: min(1180px, 94%);
  margin: 0 auto;
}
</style>
