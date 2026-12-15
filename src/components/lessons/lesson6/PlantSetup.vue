<script setup>
import group1Img from "@/assets/lesson6/plant-group-1.png";
import group2Img from "@/assets/lesson6/plant-group-2.png";

// Only the requested groups are rendered: the first task introduces Group 1,
// and the comparison task shows both setups without revealing their results.
defineProps({ groups: { type: Array, required: true } });
const setups = {
  1: { image: group1Img, water: 100 },
  2: { image: group2Img, water: 300 },
};
</script>

<template>
  <div class="plant-setup" :class="{ 'plant-setup-comparison': groups.length > 1 }" aria-label="Plant growing setups">
    <figure v-for="group in groups" :key="group" class="plant-setup-card">
      <img
        :src="setups[group].image"
        :alt="`Group ${group}: three plants of the same starting size, a ruler to measure plant height in centimetres, and ${setups[group].water} mL of water per plant, twice a week.`"
        loading="lazy"
        decoding="async"
      />
      <figcaption class="plant-setup-small-caption">
        <strong>Group {{ group }}</strong> · {{ setups[group].water }} mL per plant, twice a week
      </figcaption>
    </figure>
  </div>
</template>

<style scoped>
.plant-setup {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  width: 100%;
  max-width: 500px;
  margin: 0 auto 16px;
}
.plant-setup-comparison {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  max-width: 1000px;
}
.plant-setup-card {
  margin: 0;
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--line, #bfc7c2);
  border-radius: 12px;
  background: #fff;
}
.plant-setup-card img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 1076 / 904;
  object-fit: contain;
}
.plant-setup-small-caption { display: none; }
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
    padding: 0 10px 10px;
    color: var(--text, #30332f);
    font-size: .9rem;
    line-height: 1.4;
    text-align: center;
  }
}
</style>
