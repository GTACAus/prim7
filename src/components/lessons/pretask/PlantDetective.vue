<script setup>
/*
  Plant Detective (shown in an iframe on the pre-task page): eight unhealthy
  plants in a random order. For each one, choose more or less water,
  sunlight, CO2 or nutrients. The right choice fades in the healthy plant
  and moves on after a moment; a wrong one shakes its button.
*/
import { asset } from "@/utils/asset.js";
import { computed, onBeforeUnmount, ref } from "vue";
import Card from "@/components/ui/Card.vue";
import Pill from "@/components/ui/Pill.vue";

const IMG = asset("images/pretask/plant_detective/");

const SCENARIOS = [
  {
    answer: "water-more",
    hint: "This plant is wilting — it looks thirsty!",
    image: "not_enough_water_plant.png",
    alt: "A wilted plant that needs more water",
  },
  {
    answer: "water-less",
    hint: "The leaves are turning yellow and soggy!",
    image: "too_much_water_plant.png",
    alt: "An overwatered plant with yellow soggy leaves",
  },
  {
    answer: "sunlight-more",
    hint: "This plant is pale and stretching toward light!",
    image: "not_enough_sunlight_plant.png",
    alt: "A pale plant stretching toward light needing more sunlight",
  },
  {
    answer: "sunlight-less",
    hint: "The leaves look scorched and brown!",
    image: "too_much_sunlight_plant.png",
    alt: "A plant with scorched brown leaves from too much sun",
  },
  {
    answer: "co2-more",
    hint: "This plant is growing very slowly and looks stunted!",
    image: "not_enough_co2_plant.png",
    alt: "A small stunted plant growing slowly needing more CO2",
  },
  {
    answer: "co2-less",
    hint: "The leaves are curling up and closing!",
    image: "too_much_co2_plant.png",
    alt: "A plant with curling leaves needing less carbon dioxide",
  },
  {
    answer: "nutrients-more",
    hint: "The leaves are turning yellow at the edges!",
    image: "not_enough_nutrients_plant.png",
    alt: "A plant with yellow leaves showing nutrient deficiency",
  },
  {
    answer: "nutrients-less",
    hint: "The leaf tips are brown and burnt-looking!",
    image: "too_much_nutrients_plant.png",
    alt: "A plant with brown burnt leaf tips from too much fertilizer",
  },
];

const CONTROLS = [
  {
    key: "water",
    label: "💧 Water",
    name: "Water",
    className: "water-control",
  },
  {
    key: "sunlight",
    label: "☀️ Sunlight",
    name: "Sunlight",
    className: "sunlight-control",
  },
  {
    key: "co2",
    label: "🌬️ CO₂",
    name: "Carbon Dioxide",
    className: "co2-control",
  },
  {
    key: "nutrients",
    label: "🧪 Nutrients",
    name: "Nutrients",
    className: "nutrient-control",
  },
];

function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const order = ref([]);
const current = ref(0);
const score = ref(0);
const solved = ref(false);
const finished = ref(false);
const shaking = ref(null); // the action of a wrong button, while it shakes
let nextTimer = null;
let shakeTimer = null;

const scenario = computed(() => SCENARIOS[order.value[current.value]]);
const scoreText = computed(
  () =>
    `Question ${Math.min(current.value + 1, 8)} of 8 · Score: ${score.value}`,
);

function startGame() {
  clearTimeout(nextTimer);
  order.value = shuffle(SCENARIOS.map((_, i) => i));
  current.value = 0;
  score.value = 0;
  solved.value = false;
  finished.value = false;
}

function choose(action) {
  if (solved.value) return;
  if (action !== scenario.value.answer) {
    clearTimeout(shakeTimer);
    shaking.value = null;
    requestAnimationFrame(() => (shaking.value = action));
    shakeTimer = setTimeout(() => (shaking.value = null), 350);
    return;
  }
  solved.value = true;
  score.value++;
  nextTimer = setTimeout(() => {
    if (current.value < SCENARIOS.length - 1) {
      current.value++;
      solved.value = false;
    } else {
      finished.value = true;
    }
  }, 1500);
}

startGame();

onBeforeUnmount(() => {
  clearTimeout(nextTimer);
  clearTimeout(shakeTimer);
});
</script>

<template>
  <div class="plant-detective-page">
    <main v-if="!finished" id="game-area" class="game-area">
      <Card
        class="detective-question-card"
        :background="{ color: 'bg--highlight--strong' }"
        :border="{ radius: 'sm' }"
        :shadow="{ size: 'sm' }"
        padding="md lg"
        margin="0 auto md"
      >
        <p class="detective-question">What does this plant need?</p>
        <p class="detective-hint">{{ scenario.hint }}</p>
      </Card>

      <div id="plant-comparison" class="plant-comparison">
        <div id="left-frame" class="left-frame">
          <!-- keyed so a new plant starts without the last one's fade -->
          <img
            :key="current"
            class="scenario-img"
            :class="{ 'fade-out': solved }"
            :src="IMG + scenario.image"
            :alt="scenario.alt"
          />
          <img
            :key="'healthy' + current"
            id="healthy-overlay"
            class="healthy-overlay scenario-img"
            :class="{ revealed: solved }"
            :src="IMG + 'healthy_plant.png'"
            alt="Vibrant healthy green houseplant"
          />
        </div>
        <div id="arrow-separator" class="arrow-separator"></div>
        <div id="right-frame" class="right-frame">
          <img
            :src="IMG + 'healthy_plant.png'"
            alt="Vibrant healthy green houseplant goal"
          />
        </div>
      </div>

      <div class="detective-controls">
        <Card
          v-for="control in CONTROLS"
          :key="control.key"
          class="detective-control-group"
          :class="control.className"
          :background="{ color: 'bg--card' }"
          :border="{ radius: 'md' }"
          :shadow="{ size: 'sm' }"
          padding="md"
          margin="0"
        >
          <button
            type="button"
            class="control-btn control-more"
            :class="{ shake: shaking === control.key + '-more' }"
            :aria-label="'More ' + control.name"
            @click="choose(control.key + '-more')"
          >
            ▲
          </button>
          <span class="control-label">{{ control.label }}</span>
          <button
            type="button"
            class="control-btn control-less"
            :class="{ shake: shaking === control.key + '-less' }"
            :aria-label="'Less ' + control.name"
            @click="choose(control.key + '-less')"
          >
            ▼
          </button>
        </Card>

        <div class="detective-header">
          <Pill
            tag="p"
            class="detective-score"
            :background="{ color: 'bg--highlight--alt' }"
            :text="{ color: 'text', size: 'sm' }"
            :shadow="{ size: 'none' }"
            padding="sm md"
            >{{ scoreText }}</Pill
          >
        </div>
      </div>

      <div
        id="feedback"
        class="detective-feedback"
        role="status"
        aria-live="polite"
      >
        <p v-if="solved" id="feedback-text" class="detective-feedback-text">
          🌟 Correct! Great job!
        </p>
      </div>
    </main>

    <Card
      v-else
      class="detective-complete-screen"
      :background="{ color: 'bg--highlight--strong' }"
      margin="auto"
    >
      <p class="detective-complete-icon">🎉</p>
      <Pill
        tag="span"
        class="detective-label"
        :text="{ size: 'xs' }"
        padding="sm md"
        >Investigation complete</Pill
      >
      <h2>Well done! You helped all the plants.</h2>
      <p class="detective-final-score">You got {{ score }} out of 8 correct!</p>
      <button type="button" class="detective-replay-button" @click="startGame">
        Play again
      </button>
    </Card>
  </div>
</template>

<style scoped>
/* ==================================================
   PLANT DETECTIVE GAME
   (moved here from styles/pretask_styles/plant_detective.css)
   ================================================== */

.plant-detective-page {
  min-height: 100%;
  height: auto;

  margin: 0;
  padding: var(--padding--lg);

  background: var(--bg--card);
  color: var(--text);

  font-family: var(--font-family);
}

.detective-header {
  display: grid;
  grid-column: 1 / -1;

  width: min(780px, 100%);
  margin: 0 auto var(--margin--md);
  text-align: center;
}

.detective-label {
  display: inline-block;

  margin-bottom: var(--margin--sm);
}

.detective-header h1 {
  margin: var(--space--xs) 0 var(--space--xs);

  color: var(--text);

  font-size: var(--font-size--2xl);
  font-weight: var(--font-weight--bold);
  line-height: 1.1;
}

.detective-score {
  display: grid;
  margin: var(--space--xs) 30%;

  letter-spacing: normal;
  text-transform: none;
}

.plant-detective-page .game-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  width: min(900px, 100%);
  margin: 0 auto;

  padding: var(--padding--lg) var(--padding--lg) var(--padding--lg);

  background: transparent;
  border: none;
  border-radius: 0;
  box-shadow: none;
}

.detective-question-card {
  width: min(620px, 100%);

  text-align: center;
}

.detective-question {
  margin: 0;

  color: var(--text);

  font-size: var(--font-size--base);
  font-weight: var(--font-weight--bold);
}

.detective-hint {
  min-height: 1.3rem;
  margin: var(--space--xs) 0 0;

  color: var(--text);

  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--medium);
}

.plant-detective-page .plant-comparison {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;

  gap: var(--space--xl);
  margin: var(--margin--sm) 0 var(--margin--md);
}

.plant-detective-page .left-frame,
.plant-detective-page .right-frame {
  width: clamp(150px, 28vw, 255px);
  aspect-ratio: 1;

  position: relative;
  overflow: hidden;

  background: var(--bg--card);
  border: var(--border--lg);
  border-radius: var(--radius--md);

  box-shadow: var(--shadow--md);
}

.plant-detective-page .left-frame {
  border-top: 12px solid var(--line--danger);
}

.plant-detective-page .right-frame {
  border-top: 12px solid var(--line--success);
}

/* Keep every plant image inside the same frame during the fade */
.plant-detective-page .left-frame .scenario-img,
.plant-detective-page .right-frame img {
  position: absolute;
  inset: 0;

  display: block;

  width: 100%;
  height: 100%;

  max-width: none;
  max-height: none;

  object-fit: contain;
  object-position: center bottom;
}

.plant-detective-page .healthy-overlay {
  z-index: 2;
  opacity: 0;
  pointer-events: none;
}

.plant-detective-page .healthy-overlay.revealed {
  opacity: 1;
  transition: opacity 0.8s;
}

.plant-detective-page .left-frame::before,
.plant-detective-page .right-frame::before {
  display: none;
  position: absolute;
  top: 8px;
  left: 10px;

  z-index: 5;

  padding: var(--space--xs) var(--padding--sm);

  background: var(--bg--card);
  border: var(--border--md);
  border-radius: var(--radius--pill);

  color: var(--text);

  font-size: var(--font-size--2xs);
  font-weight: var(--font-weight--bold);
  text-transform: uppercase;
}

.plant-detective-page .left-frame::before {
  content: "Investigate";
}

.plant-detective-page .right-frame::before {
  content: "Healthy plant";
}

.plant-detective-page .arrow-separator {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 48px;
  height: 48px;

  background: var(--bg--danger--strong);
  border: var(--border--lg);
  border-radius: var(--radius--round);

  color: var(--text--on-accent);

  box-shadow: var(--shadow--sm);
}

.plant-detective-page .arrow-separator::before {
  content: "→";

  color: var(--text--on-accent);

  font-size: var(--font-size--xl);
  font-weight: var(--font-weight--bold);
}

.detective-controls {
  display: grid;
  grid-template-columns: repeat(4, minmax(110px, 1fr));

  width: min(760px, 100%);
  margin: var(--margin--md) auto var(--space--xs);
  gap: var(--space--md);
}

.detective-control-group {
  display: grid;
  grid-template-rows: auto auto auto;
  justify-items: center;
  gap: var(--space--sm);
}

.water-control {
  border-top: var(--border-width--xl--bold) solid var(--line--info);
}

.sunlight-control {
  border-top: var(--border-width--xl--bold) solid var(--line--highlight);
}

.co2-control {
  border-top: var(--border-width--xl--bold) solid var(--line--accent--alt--1);
}

.nutrient-control {
  border-top: var(--border-width--xl--bold) solid var(--line--danger);
}

.control-label {
  color: var(--text);

  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
}

.control-btn {
  width: 100%;
  min-width: 76px;
  height: 34px;

  display: flex;
  align-items: center;
  justify-content: center;

  border: var(--border--md);
  border-radius: var(--radius--sm);

  color: var(--text);

  font-family: inherit;
  font-size: var(--font-size--base);
  font-weight: var(--font-weight--bold);
  cursor: pointer;

  box-shadow: var(--shadow--sm);

  transition:
    transform 0.12s ease,
    box-shadow 0.12s ease,
    background 0.12s ease;
}

.control-more {
  background: var(--bg--success--strong);
  color: var(--text--on-accent);
}

.control-less {
  background: var(--bg--card);
}

.control-btn:hover {
  background: var(--bg--accent--strong);
  color: var(--text--on-accent);

  transform: translateY(-2px);
  box-shadow: var(--shadow--md);
}

.control-btn:active {
  transform: translateY(2px);
  box-shadow: var(--shadow--sm);
}

.control-btn:focus-visible {
  outline: 3px solid var(--line--highlight);
  outline-offset: 3px;
}

.plant-detective-page .detective-feedback {
  min-height: 38px;
  margin-top: var(--margin--sm);
}

.plant-detective-page .detective-feedback-text {
  margin: 0;
  padding: var(--padding--sm) var(--padding--md);

  background: var(--bg--highlight--alt);
  border: var(--border--md);
  border-radius: var(--radius--pill);

  color: var(--text);

  font-size: var(--font-size--base);
  font-weight: var(--font-weight--bold);

  box-shadow: var(--shadow--sm);
}

.detective-complete-screen {
  width: min(520px, 92%);

  text-align: center;
}

.detective-complete-icon {
  margin: 0 0 var(--margin--sm);
  font-size: 3rem;
}

.detective-complete-screen h2 {
  margin: var(--margin--md) 0 var(--margin--sm);

  color: var(--text);

  font-size: var(--font-size--xl);
  font-weight: var(--font-weight--bold);
}

.detective-final-score {
  margin: 0 0 var(--margin--lg);

  color: var(--text);

  font-size: var(--font-size--base);
  font-weight: var(--font-weight--semibold);
}

.detective-replay-button {
  padding: var(--padding--md) var(--padding--xl);

  background: var(--bg--danger--strong);
  color: var(--text--on-accent);

  border: var(--border--md);
  border-radius: var(--radius--sm);

  box-shadow: var(--shadow--sm);

  font-family: inherit;
  font-size: var(--font-size--base);
  font-weight: var(--font-weight--bold);
  cursor: pointer;
}

.detective-replay-button:hover {
  background: var(--bg--accent--strong);
}

@media (max-width: 700px) {
  .plant-detective-page {
    padding: var(--padding--md);
  }

  .plant-detective-page .game-area {
    padding: var(--padding--md);
  }

  .plant-detective-page .plant-comparison {
    flex-direction: column;
    gap: var(--space--md);
  }

  .plant-detective-page .arrow-separator::before {
    content: "↓";
  }

  .detective-controls {
    grid-template-columns: repeat(2, minmax(105px, 1fr));
  }

  .plant-detective-page .left-frame,
  .plant-detective-page .right-frame {
    width: min(220px, 66vw);
  }
}

/* Animations */
@keyframes shake {
  0%,
  100% {
    transform: translateX(0);
  }
  20% {
    transform: translateX(-5px);
  }
  40% {
    transform: translateX(5px);
  }
  60% {
    transform: translateX(-3px);
  }
  80% {
    transform: translateX(3px);
  }
}

.shake {
  animation: shake 0.35s ease;
}

@keyframes fadeOut {
  0% {
    opacity: 1;
  }
  100% {
    opacity: 0;
  }
}

.fade-out {
  animation: fadeOut 0.8s ease forwards;
}
</style>
