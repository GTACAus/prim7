<script setup>
import Card from "@/components/ui/Card.vue";
/*
  The Deep-Sea Field Guide: every animal of the expedition, grouped by
  depth. Clicking one opens its species file below its group (one fact per
  bullet); clicking it again closes the file.

    <FieldGuide v-model:selected="openFish" />   (a species id, or null)
*/
import { computed } from "vue";
import { guideGroups, staticSrc } from "./expedition.js";
import Grid from "@/components/layout/Grid.vue";

const props = defineProps({
  selected: { type: String, default: null },
});
const emit = defineEmits(["update:selected"]);

const fish = computed(() =>
  guideGroups.flatMap((g) => g.species).find((f) => f.id === props.selected),
);

const facts = computed(() => {
  const text =
    fish.value?.guideText || fish.value?.note || "Information coming soon.";
  if (Array.isArray(text)) return text;
  return text.split(/(?<=[.!?])\s+/).filter(Boolean);
});

// clicking the open animal again closes its file
const toggle = (id) =>
  emit("update:selected", props.selected === id ? null : id);

const inGroup = (group) => group.species.some((f) => f.id === props.selected);
</script>

<template>
  <div id="creatureGrid" class="creature-grid">
    <template v-for="group in guideGroups" :key="group.title">
      <Card tag="section" class="creature-zone">
        <h4>{{ group.title }}</h4>
        <Grid cols="5" gap="md" min="110px" class="creature-zone-grid">
          <button
            v-for="item in group.species"
            :key="item.id"
            type="button"
            :class="{ open: item.id === selected }"
            :aria-pressed="item.id === selected"
            @click="toggle(item.id)"
          >
            <img :src="staticSrc(item)" alt="" />
            <span>{{ item.name }}</span>
            <em v-if="item.scientificName">{{ item.scientificName }}</em>
          </button>
        </Grid>
      </Card>

      <!-- one information panel, under the group of the chosen animal -->
      <Card v-if="fish && inGroup(group)" id="creaturePanel" class="creature-panel">
        <img :src="staticSrc(fish)" :alt="fish.name" />
        <div class="creature-info">
          <span class="creature-info-kicker">Species file // Field notes</span>
          <h4>{{ fish.name }}</h4>
          <p v-if="fish.scientificName" class="creature-scientific-name">
            {{ fish.scientificName }}
          </p>
          <ul class="creature-facts">
            <li v-for="fact in facts" :key="fact">{{ fact }}</li>
          </ul>
        </div>
      </Card>
    </template>
  </div>
</template>

<style scoped>
/* Lesson 7 (Expedition Log). Colours come from the "dark" theme in
   src/styles/themes.css (--exp-* variables). */

/* POKEDEX ELEMENTS */

/* Main gallery container */
.creature-grid {
  display: block;
  margin: var(--margin--lg) 0;
}

/* Three habitat sections */
.creature-zone {
  --ui-bg: rgba(57, 211, 255, 0.05);
  --ui-border-color: rgba(57, 211, 255, 0.4);
  --ui-border-width: var(--border-width--sm);
  --ui-radius: var(--radius--md);
  --ui-shadow: none;
  --ui-padding: var(--padding--lg);
  --ui-margin: 0 0 var(--margin--lg);
}

.creature-zone :deep(h4) {
  color: #d8f7ff;
  margin: 0 0 var(--margin--lg);
}

.creature-grid .creature-zone-grid :deep(button) {
  background: #0d3157;
  border: var(--border-width--md) solid #39d3ff;
  border-radius: var(--radius--sm);
  color: var(--text--on-accent);
  padding: var(--padding--md);
  cursor: pointer;
}

.creature-grid .creature-zone-grid :deep(button > span),
.creature-grid .creature-zone-grid :deep(button > em) {
  display: block;
}

.creature-grid .creature-zone-grid :deep(button > em) {
  margin-top: var(--space--xs);
  color: #aee9ff;
  font-size: var(--font-size--xs);
  line-height: 1.25;
}

.creature-grid .creature-zone-grid :deep(button.open) {
  border-color: #ffcd1d;
  background: #16476a;
}

.creature-grid .creature-zone-grid :deep(button:hover) {
  border-color: #ffcd1d;
  background: #16476a;
}

/* Circular creature images */
.creature-grid .creature-zone-grid :deep(button img) {
  display: block;
  width: 88px;
  height: 88px;
  object-fit: contain;
  border: var(--border-width--md) solid #39d3ff;
  border-radius: var(--radius--round);
  margin: 0 auto var(--margin--sm);
}

/* Shared information panel: larger image + easy-to-scan facts */
.creature-panel {
  --ui-bg: #0d3157;
  --ui-border-color: #39d3ff;
  --ui-border-width: var(--border-width--md);
  --ui-radius: var(--radius--sm);
  --ui-shadow: none;
  --ui-padding: var(--padding--xl);
  --ui-margin: 0 0 var(--margin--lg);
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  align-items: center;
  gap: var(--space--xl);
}

.creature-panel[hidden] {
  display: none !important;
}

.creature-panel > :deep(img) {
  display: block;
  width: 220px;
  height: 230px;
  max-width: 100%;
  object-fit: contain;
  border-radius: var(--radius--sm);
  background: radial-gradient(circle, rgba(57, 211, 255, 0.1), transparent 70%);
}

.creature-panel .creature-info {
  min-width: 0;
}

.creature-panel .creature-info-kicker {
  display: block;
  margin-bottom: var(--margin--sm);
  font-size: var(--font-size--xs);
  font-weight: var(--font-weight--bold);
  letter-spacing: var(--letter-spacing--sm);
  text-transform: uppercase;
  color: #39d3ff;
}

.creature-panel .creature-scientific-name {
  margin: -8px 0 var(--margin--md);
  color: #aee9ff;
  font-style: italic;
}

.creature-panel :deep(h4) {
  margin: 0 0 var(--margin--md);
  color: #ffffff;
  font-size: var(--font-size--lg);
}

.creature-panel .creature-facts {
  margin: 0;
  padding-left: 1.4rem;
  list-style: disc;
  color: #d8f7ff;
  font-size: var(--font-size--sm);
  line-height: 1.5;
}

.creature-panel .creature-facts :deep(li) {
  margin-bottom: var(--margin--sm);
  padding-left: var(--space--xs);
}

.creature-panel .creature-facts :deep(li:last-child) {
  margin-bottom: 0;
}

.creature-panel .creature-facts :deep(li::marker) {
  color: #39d3ff;
}

@media (max-width: 850px) {
  .creature-panel {
    grid-template-columns: 1fr;
  }
  .creature-panel > :deep(img) {
    width: min(100%, 240px);
    height: 210px;
    margin: 0 auto;
  }
}
</style>
