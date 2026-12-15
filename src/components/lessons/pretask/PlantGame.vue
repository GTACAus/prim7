<script setup>
// "Build a Plant" / "Label the Plant" drag and drop activity (pre-task, part C).
// Labelling opens once the plant is built.
import { computed, ref } from "vue";
import Button from "@/components/ui/Button.vue";
import DragDrop from "@/components/activities/DragDrop.vue";
import DropSlot from "@/components/activities/DropSlot.vue";
import DragItem from "@/components/activities/DragItem.vue";
import flowerImg from "@/assets/pretask/flower.png";
import leftLeafImg from "@/assets/pretask/left-leaf.png";
import rootsImg from "@/assets/pretask/roots.png";
import stemImg from "@/assets/pretask/stem.png";
import sunflowerImg from "@/assets/pretask/sunflower.png";
import Card from "@/components/ui/Card.vue";

const plantGame = ref("parts");
const plantParts = ref(null);
const partsDone = computed(() => plantParts.value?.done ?? false);
function switchGame(game) {
  if (game === "labels" && !partsDone.value) return;
  plantGame.value = game;
}
</script>

<template>
  <div class="plant-game">
    <div class="plant-canvas">
      <div class="plant-game-container">
        <Card
          class="tab-button-container"
          padding="md"
          margin="md md xl"
          :background="{ color: 'bg--accent--strong' }"
          :border="{ width: 'lg', radius: 'md' }"
          :shadow="{ size: 'sm' }"
        >
          <Button
            class="tab option-button"
            :class="{ active: plantGame === 'parts' }"
            @click="switchGame('parts')"
          >
            Build a Plant
          </Button>
          <Button
            class="tab option-button"
            :disabled="!partsDone"
            :class="{ active: plantGame === 'labels' }"
            @click="switchGame('labels')"
          >
            Label the Plant
          </Button>
        </Card>
        <main v-show="plantGame === 'parts'">
          <DragDrop
            id="plantPartsActivity"
            ref="plantParts"
            class="plant-parts-activity plant-activity"
            strict
            v-slot="{ done, trayEmpty, reset }"
          >
            <div class="plant-area">
              <div class="plant-image-container">
                <img class="plant-image" :src="sunflowerImg" alt="Sunflower" />
              </div>
              <DropSlot
                class="slot slot-flower"
                name="flower"
                answer="flower"
              />
              <DropSlot
                class="slot slot-left-leaf"
                name="left-leaf"
                answer="left-leaf"
              />
              <DropSlot class="slot slot-stem" name="stem" answer="stem" />
              <DropSlot class="slot slot-roots" name="roots" answer="roots" />
            </div>

            <div id="success-1" class="success-1" v-if="done">
              <p class="success-text">Beautiful! Your plant is complete!</p>
              <span class="success-icon">🌻</span>
            </div>

            <div data-dd-tray class="parts-tray" v-show="!trayEmpty">
              <DragItem class="part" name="flower">
                <img class="flower-image" :src="flowerImg" alt="Flower" />
              </DragItem>
              <DragItem class="part" name="left-leaf">
                <img
                  class="left-leaf-image"
                  :src="leftLeafImg"
                  alt="Left Leaf"
                />
              </DragItem>
              <DragItem class="part" name="stem">
                <img class="stem-image" :src="stemImg" alt="Stem" />
              </DragItem>
              <DragItem class="part" name="roots">
                <img class="roots-image" :src="rootsImg" alt="Roots" />
              </DragItem>
            </div>

            <div class="option-button-container">
              <Button class="option-button reset" @click="reset">
                Start Over
              </Button>
              <Button
                v-if="done"
                class="option-button"
                @click="switchGame('labels')"
              >
                Continue →
              </Button>
            </div>
          </DragDrop>
        </main>
        <main v-show="plantGame === 'labels'">
          <DragDrop
            id="plantLabelsActivity"
            class="plant-labels-activity plant-activity"
            strict
            v-slot="{ done, trayEmpty, reset }"
          >
            <div class="plant-area">
              <div class="plant-image-container">
                <img class="plant-image" :src="sunflowerImg" alt="Sunflower" />
              </div>

              <DropSlot
                class="label-slot label-flower-slot"
                name="flower"
                answer="flower"
              />
              <DropSlot
                class="label-slot label-leaf-slot"
                name="leaf"
                answer="leaf"
              />
              <DropSlot
                class="label-slot label-stem-slot"
                name="stem"
                answer="stem"
              />
              <DropSlot
                class="label-slot label-roots-slot"
                name="roots"
                answer="roots"
              />
            </div>

            <div id="success-2" class="success-2 success-message" v-if="done">
              <p class="success-text">Well done! All labels are correct! 🎉</p>
              <span class="success-icon">🌻</span>
            </div>

            <div data-dd-tray class="parts-tray" v-show="!trayEmpty">
              <DragItem class="part" name="flower">Flower</DragItem>
              <DragItem class="part" name="leaf">Leaf</DragItem>
              <DragItem class="part" name="stem">Stem</DragItem>
              <DragItem class="part" name="roots">Roots</DragItem>
            </div>

            <Button class="option-button reset" @click="reset">
              Start Over
            </Button>
          </DragDrop>
        </main>
      </div>
    </div>
  </div>
</template>

<style scoped>
.plant-canvas {
  min-height: 280px;
  background:
    radial-gradient(circle, rgba(78, 50, 232, 0.1) 1.5px, transparent 1.5px),
    var(--bg--card);
  background-size: 22px 22px;
  border: var(--border--lg);
  border-radius: var(--radius--md);
}

.plant-game-container {
  width: 100%;
  margin: 0;
  padding-bottom: var(--padding--md);
}

:deep(.reset) {
  background: var(--bg--danger--strong);
}

.plant-area {
  position: relative;
  width: 280px;
  height: 400px;
}

.plant-image {
  max-width: 99%;
  max-height: 99%;
  border: 20px solid white;
  border-radius: var(--radius--md);
}

.plant-parts-activity,
.plant-labels-activity {
  --dd-accent: var(--line--highlight);
  --dd-slot-hover-bg: var(--bg--highlight);
  --dd-reject: var(--line--danger);
}

.slot-flower {
  top: 20px;
  left: 80px;
  width: 110px;
  height: 85px;
}

.slot-left-leaf {
  top: 115px;
  left: 50px;
  width: 75px;
  height: 55px;
}

.slot-roots {
  bottom: 60px;
  left: 85px;
  width: 100px;
  height: 80px;
}

.label-slot {
  width: 70px;
  height: 30px;
}

.label-flower-slot {
  top: 30px;
  right: 40px;
}

.label-leaf-slot {
  top: 120px;
  left: 5px;
}

.label-stem-slot {
  top: 175px;
  right: 60px;
}

.label-roots-slot {
  bottom: 50px;
  right: 110px;
}

.option-button.tab {
  padding: var(--padding--sm) var(--padding--lg);
}

.option-button.tab:not(.active) {
  --background-hover: var(--bg--info);
  --color-hover: var(--text);
}

.tab-button-container .option-button {
  border: var(--border-width--md) solid var(--line) !important;
  border-radius: var(--radius--sm) !important;

  background: var(--bg--accent);
  color: var(--text);

  font-family: inherit;
  font-weight: var(--font-weight--bold);
}

/*
  Tray holding the draggable plant parts and labels.
  Was ".canva-section" with an inline background from the Canva export;
  the inline value never applied because this rule used !important.
*/
.parts-tray {
  display: flex;
  gap: var(--space--md);
  border: var(--border--md);
  border-radius: var(--radius--md);

  background: var(--bg--card);
  min-height: 100px;
  padding: var(--padding--md);
}

.plant-activity {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space--md);
}

.success-1,
.success-2 {
  display: flex;
  flex-direction: column;
  gap: var(--space--md);
  align-items: center;
}

/* The display rules above and on .parts-tray would otherwise override the
   hidden attribute. */
.success-1[hidden],
.success-2[hidden],
.parts-tray[hidden] {
  display: none;
}

/* Success message shown when a drag-and-drop activity is finished. */
.success-text {
  color: rgb(45, 80, 22);

  font-size: var(--font-size--xl);
  font-weight: var(--font-weight--bold);
  font-style: normal;
}

.success-icon {
  display: inline-block;
  font-size: var(--font-size--xl);
  line-height: 2.25rem;
  animation: confetti 1s 5 ease-out;
}

.success-message {
  text-align: center;
}

@keyframes confetti {
  0% {
    transform: translateY(0) rotate(0);
    opacity: 1;
  }
  100% {
    transform: translateY(-60px) rotate(360deg);
    opacity: 0;
  }
}
</style>
