<script setup>
/*
  "Stop and think" box: a question (#content) and an answer (#answer) shown
  once the button is pressed. Exposes `pressed` so the page can show more
  once it has been checked (<StopAndCheck ref="check"> ... v-if="check?.pressed").
*/
import { computed, ref } from "vue";
import ButtonReveal from "@/components/activities/ButtonReveal.vue";
import Button from "@/components/ui/Button.vue";
import FloatingTitleBox from "@/components/ui/FloatingTitleBox.vue";
import stopIcon from "@/assets/stopandthinkicon.png";

const reveal = ref(null);
const pressed = computed(() => reveal.value?.pressed ?? false);

defineExpose({ pressed });
</script>

<template>
  <ButtonReveal ref="reveal" class="stop-and-check" v-slot="{ pressed, press }">
    <FloatingTitleBox
      title="STOP AND THINK"
      color="info"
      class="stop-and-check-box"
    >
      <div class="stop-and-check-content">
        <slot name="content" />
        <p class="pdf-exclude">Click the button below to check your answer.</p>
      </div>
      <img :src="stopIcon" alt="Stop and think icon" />
      <FloatingTitleBox
        v-if="pressed"
        title="Answer"
        color="success"
        title-color="text--inverse"
        class="stop-and-check-answer"
      >
        <slot name="answer" />
      </FloatingTitleBox>
      <Button v-else class="stop-and-check-button" symbol="✓" @click="press">
        Check Your Answer
      </Button>
    </FloatingTitleBox>
  </ButtonReveal>
</template>

<style scoped>
/* The box itself is the grid: question on the left, icon on the right, and
   the answer / button on a full-width row underneath. */
.stop-and-check-box {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(150px, 1fr);
  align-items: center;
  column-gap: var(--space--lg);
  margin: 0;
  font-weight: var(--font-weight--medium);
}

.stop-and-check-answer {
  grid-column: 1 / -1;
  margin: var(--margin--xl) 0 0;
  padding: var(--padding--lg) var(--padding--lg) var(--padding--md);
  background-color: var(--bg--success);
  font-weight: var(--font-weight--medium);
}

.stop-and-check-button {
  width: fit-content;
  margin: 0 auto;
  margin-top: var(--margin--xl);
  background: var(--bg--highlight--alt);
  --ui-color: var(--text);
  font-weight: var(--font-weight--semibold);
  grid-column: 1 / -1;

  --button-color-hover: var(--text--on-accent);
}

.stop-and-check-button[hidden] {
  display: none;
}

.stop-and-check {
  container-type: inline-size;

  margin: var(--margin--xl) 0;
}

.stop-and-check[hidden] {
  display: none;
}

.stop-and-check img {
  justify-self: center;
  width: clamp(150px, 20vw, 250px);
  max-width: 100%;
}

@container (max-width: 500px) {
  .stop-and-check-box {
    grid-template-columns: auto;
    grid-template-rows: auto auto;
  }
}

/* ---------- Save my work (PDF): a compact box ---------- */
.pdf-export .stop-and-check {
  margin: var(--margin--lg) 0 var(--margin--sm);
}

.pdf-export .stop-and-check-box {
  grid-template-columns: minmax(0, 1fr) 90px;
  padding: var(--padding--lg) var(--padding--lg) var(--padding--md);
  line-height: 1.3;
}

.pdf-export .stop-and-check-content :deep(p) {
  margin: 0 0 var(--space--xs);
}

.pdf-export .stop-and-check img {
  width: 90px;
}

.pdf-export .stop-and-check-answer {
  margin-top: var(--margin--md);
  padding: var(--padding--md) var(--padding--md) var(--padding--sm);
  line-height: 1.3;
}
</style>
