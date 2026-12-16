<script setup>
import { onMounted } from "vue";
import { asset } from "@/utils/asset.js";
import LessonIntro from "@/components/content/LessonIntro.vue";
import DraftExpedition from "@/components/lessons/lesson7-draft/DraftExpedition.vue";
import marineScientistIllustration from "@/components/lessons/lesson7-draft/assets/DraftMarineScientists.svg";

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
const objective = "We are learning to draw <strong>scientific diagrams</strong>.";
const criteria = [
  "I can explain why scientists use clear, labelled diagrams.",
  "I can use simple symbols to draw a fair-test setup.",
  "I can draw and label the features of an animal.",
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
        <strong>Think like a scientist.</strong>
        Scientists use drawings to share what they observe and help others repeat experiments.
        You'll practise making scientific diagrams and drawing living things.
        <template #observation>
          <div class="draft-scientist-intro">
            <div class="draft-scientist-copy">
              <h2>Meet the ocean scientists</h2>
              <p><strong>Marine biologists</strong> study ocean life and how animals behave. <strong>Biological taxonomists</strong> describe and name living things. Sometimes, they discover species new to science.</p>
            </div>
            <figure class="draft-scientist-image">
              <img :src="marineScientistIllustration" alt="Illustration of a scientist studying a fish and recording its features in a notebook" />
              <figcaption>Look closely. Record what you notice.</figcaption>
            </figure>
          </div>
        </template>
      </LessonIntro>
    </div>
    <DraftExpedition :glossary="glossary" />
  </main>
  </div>
</template>

<style scoped>
.expedition-intro { width: min(1180px, 94%); margin: 0 auto; }
.draft-scientist-intro { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(220px, .9fr); gap: 18px; align-items: center; }
.draft-scientist-copy h2 { margin: 0 0 12px; font-size: 1.25rem; }
.draft-scientist-copy p { margin: 0; line-height: 1.65; }
.draft-scientist-image { margin: 0; border: 1px solid #9ecbda; border-radius: 14px; overflow: hidden; background: #e7f7ff; }
.draft-scientist-image img { display: block; width: 100%; height: auto; }
.draft-scientist-image figcaption { padding: 8px 12px; color: #163c55; background: #dcf1f8; font-size: .8rem; font-weight: 700; text-align: center; }
@media (max-width: 720px) { .draft-scientist-intro { grid-template-columns: 1fr; } }
</style>
