<script setup>
import { reactive } from "vue";
import group1Img from "@/assets/lesson6/plant-group-1.png";
import group2Img from "@/assets/lesson6/plant-group-2.png";

// Only the requested groups are rendered: the first task introduces Group 1,
// and the comparison task shows both setups without revealing their results.
defineProps({ groups: { type: Array, required: true } });
const setups = {
  1: { image: group1Img, water: 100 },
  2: { image: group2Img, water: 300 },
};

// The current Canva PNGs are full 16:9 pages. Their artwork occupies a
// shared smaller rectangle. Crop only these full-page exports on screen;
// already-cropped replacements retain their natural aspect ratio.
const fullCanvas = reactive({ 1: true, 2: true });
function checkCanvas(group, event) {
  const { naturalWidth, naturalHeight } = event.target;
  if (naturalWidth && naturalHeight) {
    fullCanvas[group] = Math.abs(naturalWidth / naturalHeight - 16 / 9) < 0.025;
  }
}
</script>

<template>
  <div
    class="plant-setup"
    :class="{ 'plant-setup-comparison': groups.length > 1 }"
    aria-label="Plant growing setups"
  >
    <figure v-for="group in groups" :key="group" class="plant-setup-card">
      <div
        class="plant-setup-image"
        :class="{ 'plant-setup-image--full-canvas': fullCanvas[group] }"
      >
        <img
          :src="setups[group].image"
          :alt="`Group ${group}: three plants of the same starting size, a ruler to measure plant height in centimetres, and ${setups[group].water} mL of water per plant, twice a week.`"
          loading="lazy"
          decoding="async"
          @load="checkCanvas(group, $event)"
        />
      </div>
      <figcaption class="plant-setup-small-caption">
        <strong>Group {{ group }}</strong> · {{ setups[group].water }} mL per
        plant, twice a week
      </figcaption>
    </figure>
  </div>
</template>

<style scoped>
.plant-setup {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space--md);
  width: 100%;
  max-width: 500px;
  margin: 0 auto var(--margin--lg);
}
.plant-setup-comparison {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  max-width: 1000px;
}
.plant-setup-card {
  margin: 0;
  min-width: 0;
  overflow: hidden;
  border: var(--border-width--sm) solid var(--line, #bfc7c2);
  border-radius: var(--radius--sm);
  background: #fff;
}
/* Crop the same window in both full Canva pages: x 410-1490,
   y 125-1040 on the 2048 x 1152 reference. Keep all labels and padding. */
.plant-setup-image {
  position: relative;
  overflow: hidden;
  background: #fff;
}
.plant-setup-image img {
  display: block;
  width: 100%;
  height: auto;
  max-width: none;
  max-height: none;
  aspect-ratio: auto;
  object-fit: contain;
}
.plant-setup-image--full-canvas {
  aspect-ratio: 1080 / 915;
}
.plant-setup-image--full-canvas img {
  position: absolute;
  width: 189.62963%; /* 2048 / 1080 */
  left: -37.96296%; /* 410 / 1080 */
  top: -13.6612%; /* 125 / 915 */
}
.plant-setup-small-caption {
  display: none;
}
@media (max-width: 740px) {
  .plant-setup-comparison {
    grid-template-columns: minmax(0, 1fr);
    max-width: 500px;
  }
}
@media (max-width: 480px) {
  /* The key quantities remain readable even when the artwork is scaled down. */
  .plant-setup-small-caption {
    display: block;
    padding: 0 var(--padding--md) var(--padding--md);
    color: var(--text, #30332f);
    font-size: var(--font-size--sm);
    line-height: 1.4;
    text-align: center;
  }
}

/* PDF Export */
/* pdf.css caps every img at max-width: 100% !important, which shrinks the
   oversized full-canvas crop while its offset stays, leaving it off-centre. */
.pdf-export .plant-setup-image img {
  max-width: none !important;
}
.pdf-export .plant-setup-image:not(.plant-setup-image--full-canvas) img {
  width: 100%;
}
</style>
