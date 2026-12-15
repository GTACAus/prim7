<script setup>
import { onMounted } from "vue";
import { asset } from "@/utils/asset.js";
import LessonIntro from "@/components/content/LessonIntro.vue";
import DraftExpedition from "@/components/lessons/lesson7-draft/DraftExpedition.vue";

// Independently accessible alternative lesson, not the main Lesson7View.vue.
const glossary = {
  "Scientific Diagram": "A clear picture showing equipment or an idea.",
  Rust: "The orange-brown layer that forms on iron or steel when it reacts with water and oxygen.",
  "Main Feature": "A feature you can see or feel.",
  "Scientific Drawing": "A careful drawing that shows important things you observed.",
  Species: "One kind of living thing, like a clownfish.",
  "Biological Taxonomist": "A scientist who finds, names and describes living things.",
  "Fair Test": "A test that changes one thing while keeping other important conditions the same.",
  "ROV (Remotely Operated Vehicle)": "An underwater robot controlled from far away.",
  Observation: "Information you gather by looking closely and recording what you see.",
};
const objective = "We are learning to share experiments and observations using <strong>scientific drawings</strong>.";
const criteria = [
  "I can explain why clear drawings and labels help scientists.",
  "I can use simple symbols to show an experiment.",
  "I can draw and label important features of an animal.",
];
onMounted(() => (document.title = "Lesson 7 – Drawing Scientifically"));
</script>

<template>
  <div class="draft-root" data-page="lesson7-draft">
  <main class="page expedition-page">
    <div class="expedition-intro">
      <LessonIntro
        label="Lesson 7"
        title="Drawing Scientifically"
        :worksheet="asset('worksheets/l7-worksheet.pdf')"
        :objective="objective"
        :criteria="criteria"
      >
        Scientists use drawings to share what they observe and help others repeat experiments.
        First, explore an example. Then practise and make your own drawings.
        <template #observation>
          <h2>Meet the species hunters</h2>
          <p><strong>Biological taxonomists</strong> describe living things. Clear drawings can show features that help identify a species.</p>
        </template>
      </LessonIntro>
    </div>
    <DraftExpedition :glossary="glossary" />
  </main>
  </div>
</template>

<style scoped>
.expedition-intro { width: min(1180px, 94%); margin: 0 auto; }
</style>
