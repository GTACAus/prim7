<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import Button from "@/components/ui/Button.vue";
import Activity from "@/components/activities/Activity.vue";
import Card from "@/components/ui/Card.vue";

const FLY_DELAY = 400;
const BOUNCE_DELAY = 600;

const DEFAULT_QUESTIONS = [
  {
    text: "Does the height of a ramp affect how far a toy car travels?",
    answer: "left",
  },
  { text: "Which toy car has the best design?", answer: "right" },
  {
    text: "Does the ramp surface affect how fast a toy car rolls?",
    answer: "left",
  },
  { text: "Is it more fun to race cars on a steep ramp?", answer: "right" },
  {
    text: "Does the weight of a toy car affect how far it travels?",
    answer: "left",
  },
  { text: "Which ramp colour looks the nicest?", answer: "right" },
  {
    text: "Does the steepness of a ramp affect the speed of a toy car?",
    answer: "left",
  },
  {
    text: "Is racing toy cars more exciting than racing bikes?",
    answer: "right",
  },
];

const props = defineProps({
  questions: { type: Array, default: null },
  labels: {
    type: Object,
    default: () => ({ left: "Testable", right: "Non-testable" }),
  },
});

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const deck = ref(shuffle(props.questions ?? DEFAULT_QUESTIONS));
const piles = ref({ left: [], right: [] });
const started = ref(false);
const flying = ref("");
const locked = ref(false);
let timer = null;

// Saved by <Activity> and restored when the page loads.
const state = { deck, piles, started };

const total = computed(() => (props.questions ?? DEFAULT_QUESTIONS).length);
const sortedCount = computed(
  () => piles.value.left.length + piles.value.right.length,
);

const isComplete = computed(
  () => total.value > 0 && sortedCount.value === total.value,
);

const done = isComplete;
const currentText = computed(() => deck.value[0]?.text ?? "");
const progress = computed(() =>
  done.value ? "All sorted!" : `${sortedCount.value + 1} of ${total.value}`,
);

// Saved refs are already restored; just make sure no animation is half-done.
function onRestore() {
  flying.value = "";
  locked.value = false;
}

function shortText(text) {
  return text.length > 25 ? text.slice(0, 25) + "…" : text;
}

function reset() {
  clearTimeout(timer);
  timer = null;
  deck.value = shuffle(props.questions ?? DEFAULT_QUESTIONS);
  piles.value = { left: [], right: [] };
  flying.value = "";
  locked.value = false;
  started.value = false;
}

function sort(direction) {
  if (locked.value || done.value || !deck.value.length) return;

  const card = deck.value[0];
  const correct = card.answer === direction;
  locked.value = true;
  started.value = true;
  flying.value = correct ? direction : "up";

  timer = setTimeout(
    () => {
      if (correct) {
        piles.value[direction].push(card.text);
        deck.value = deck.value.slice(1);
      } else {
        deck.value = [...deck.value.slice(1), card];
      }
      flying.value = "";
      locked.value = false;
      timer = null;
    },
    correct ? FLY_DELAY : BOUNCE_DELAY,
  );
}

watch(() => props.questions, reset);
onBeforeUnmount(() => clearTimeout(timer));
defineExpose({ reset });
</script>

<template>
  <Activity
    :state="state"
    :complete="isComplete"
    @reset="reset"
    @restore="onRestore"
  >
    <Card :background="{ color: 'bg--info' }" class="flashcard-content">
      <div class="layout">
        <div class="pile-section">
          <h2>{{ labels.left }}</h2>
          <div class="pile-container left-pile">
            <Card
              v-for="(text, i) in piles.left"
              :key="i"
              class="pile-card pop-in"
              :background="{ color: 'bg--surface' }"
              :text="{ size: 'xs' }"
              :border="{ radius: 'sm' }"
              :shadow="{ size: 'sm' }"
              padding="sm"
              margin="0"
            >
              <span class="pdf-exclude">{{ shortText(text) }}</span>
              <span class="pdf-only">{{ text }}</span>
            </Card>
          </div>
          <p class="card-count left-count">{{ piles.left.length }}</p>
        </div>

        <div class="center-section pdf-exclude">
          <div class="card-area">
            <Card
              v-if="!done"
              class="current-card"
              :accent="{ top: 'xl', color: 'line--success' }"
              :border="{ width: 'md', radius: 'sm' }"
              :shadow="{ size: 'sm' }"
              :class="{
                'card-fly-left': flying === 'left',
                'card-fly-right': flying === 'right',
                'card-fly-up': flying === 'up',
              }"
              :style="{ opacity: flying === 'up' ? 0.5 : 1 }"
            >
              {{ currentText }}
            </Card>

            <div v-if="done" class="done-message visible">
              <p>All Sorted!</p>
            </div>
          </div>

          <p class="flashcard-progress">{{ progress }}</p>

          <div class="btn-row">
            <Button
              class="btn-investigable"
              :disabled="done || locked"
              @click="sort('left')"
            >
              Testable
            </Button>
            <Button
              class="btn-uninvestigable"
              :disabled="done || locked"
              @click="sort('right')"
            >
              Non-Testable
            </Button>
          </div>

          <Button v-if="started" :is-reset="true" @click="reset" />
        </div>

        <div class="pile-section">
          <h2 class="mb-3">{{ labels.right }}</h2>
          <div class="pile-container right-pile">
            <Card
              v-for="(text, i) in piles.right"
              :key="i"
              class="pile-card pop-in"
              :background="{ color: 'bg--surface' }"
              :text="{ size: 'xs' }"
              :border="{ radius: 'sm' }"
              :shadow="{ size: 'sm' }"
              padding="sm"
              margin="0"
            >
              <span class="pdf-exclude">{{ shortText(text) }}</span>
              <span class="pdf-only">{{ text }}</span>
            </Card>
          </div>
          <p class="card-count right-count">{{ piles.right.length }}</p>
        </div>
      </div>
    </Card>
  </Activity>
</template>

<style scoped>
.layout {
  width: 100%;
  max-width: 72rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2vw;
}

.pile-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
  min-height: 300px;
}

.pile-container {
  position: relative;
  width: 8rem;
  aspect-ratio: 2 / 3;
  border-radius: var(--radius--sm);
  border: var(--border-width--md) dashed;
  padding: var(--padding--sm);
  display: flex;
  flex-direction: column;
  gap: var(--space--xs);
  overflow-y: auto;
}

.left-pile {
  border-color: var(--line--highlight--alt);
  background: var(--bg--success);
}

.right-pile {
  border-color: var(--line--highlight);
  background: var(--bg--highlight);
}

.card-count {
  font-size: var(--font-size--sm);
  margin-top: var(--margin--md);
  font-weight: var(--font-weight--semibold);
}

.left-count {
  color: var(--text--success);
}

.right-count {
  color: var(--text--danger);
}

.center-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
}

@media (max-width: 960px) {
  .left-count,
  .right-count {
    display: none;
  }

  .pile-section,
  .pile-container {
    width: 12rem;
    aspect-ratio: 3 / 2;
    justify-content: flex-start;
  }

  .pile-section {
    flex: 0;
  }

  .center-section {
    font-size: var(--font-size--xl);
  }
}

.card-area {
  position: relative;
  width: 18rem;
  height: 14rem;
  margin-bottom: var(--margin--lg);
}

.current-card {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-weight: var(--font-weight--semibold);
  font-size: var(--font-size--lg);
  line-height: 1.6;
}

.done-message {
  display: none;
  position: absolute;
  inset: 0;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space--md);
}

.done-message.visible {
  display: flex;
}

.done-message p {
  font-size: var(--font-size--xl);
  font-weight: var(--font-weight--bold);
  color: var(--text--success);
}

.flashcard-progress {
  font-size: var(--font-size--base);
  margin-bottom: var(--margin--md);
  font-weight: var(--font-weight--medium);
}

.btn-row {
  display: flex;
  gap: var(--space--lg);
  margin-bottom: var(--margin--md);
}

.btn-investigable {
  --ui-bg: var(--bg--success--strong);
}

.btn-uninvestigable {
  --ui-color: var(--text);
  --ui-bg: var(--bg--highlight--strong);
}

.btn-investigable,
.btn-uninvestigable {
  --button-bg-hover: var(--button--hover);
  --button-color-hover: var(--bg--card);
}

.card-fly-left {
  animation: flyLeft 0.4s ease forwards;
}

.card-fly-right {
  animation: flyRight 0.4s ease forwards;
}

.card-fly-up {
  animation: flyUp 0.4s ease forwards;
}

@keyframes flyLeft {
  to {
    transform: translateX(-300px) rotate(-10deg);
    opacity: 0;
  }
}

@keyframes flyRight {
  to {
    transform: translateX(300px) rotate(10deg);
    opacity: 0;
  }
}

@keyframes flyUp {
  to {
    transform: translateY(-300px) rotate(10deg);
    opacity: 0;
  }
}

.pile-card {
  flex-shrink: 0;
}

/* ---------- Save my work (PDF) ----------
   just the two piles, side by side, with each card's full text */
.pdf-export .flashcard-content {
  height: auto;
  min-height: 0;
  flex: none;
}

.pdf-export .flashcard-content {
  padding: var(--padding--sm);
  align-items: flex-start;
}

/* each pile (and so the box) is only as tall as its cards */
.pdf-export .layout {
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  gap: var(--space--md);
  height: auto;
}

.pdf-export .pile-section {
  flex: 1;
  width: auto;
  height: auto;
  aspect-ratio: auto;
  min-height: 0;
}

.pdf-export .pile-container {
  flex: none;
  width: 100%;
  height: auto;
  aspect-ratio: auto;
  min-height: 3rem;
  overflow: visible;
}

.pdf-export .left-count,
.pdf-export .right-count {
  display: none;
}

@media (max-width: 960px) {
  .layout {
    flex-direction: column;
    gap: 1vw;
  }

  @keyframes flyLeft {
    to {
      transform: translateY(-300px) rotate(-10deg);
      opacity: 0;
    }
  }

  @keyframes flyRight {
    to {
      transform: translateY(300px) rotate(10deg);
      opacity: 0;
    }
  }

  @keyframes flyUp {
    to {
      transform: translateX(-300px) rotate(10deg);
      opacity: 0;
    }
  }
}
</style>
