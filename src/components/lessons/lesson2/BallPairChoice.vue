<script setup>
/*
  Lesson 2 "select the picture showing a fair test": four pairs of balls, one
  of which changes only the ball size. Each card shows its own feedback once
  picked. Built on <MultipleChoice> (live: only the latest pick counts).

    <BallPairChoice />
*/
import MultipleChoice from "@/components/activities/MultipleChoice.vue";
import McQuestion from "@/components/activities/McQuestion.vue";
import McChoice from "@/components/activities/McChoice.vue";
import Button from "@/components/ui/Button.vue";
import Grid from "@/components/layout/Grid.vue";
import Card from "@/components/ui/Card.vue";
import l2Mcq1Img from "@/assets/lesson2/l2-mcq1.png";
import l2Mcq2Img from "@/assets/lesson2/l2-mcq2.png";
import l2Mcq3Img from "@/assets/lesson2/l2-mcq3.png";
import l2Mcq4Img from "@/assets/lesson2/l2-mcq4.png";

const pairs = [
  {
    // Correct: different size, same material and shape
    value: "basketballs",
    image: l2Mcq1Img,
    alt: "A large basketball beside a small basketball",
    title: "Yes — this pair can be used for a fair test experiment",
    text: "These basketballs are different sizes, but they have the same shape and are made from the same material. Ball size is the only variable changed, so this pair can be used in a <strong>fair test</strong>.",
  },
  {
    // Incorrect: material also changes
    value: "basketball-tennis",
    image: l2Mcq2Img,
    alt: "A basketball beside a tennis ball",
    title: "Not a fair test experiment - two variables are changed",
    text: "These balls are different sizes, but they are also made of different materials. You could not know whether the height of the bounce changes because of size or material. Try again.",
  },
  {
    // Incorrect: shape also changes
    value: "soccer-football",
    image: l2Mcq3Img,
    alt: "A soccer ball beside an oval football",
    title: "Not a fair test experiment - two variables are changed",
    text: "These balls are different sizes and have different shapes. The size and shape could both affect the bounce height. Try again.",
  },
  {
    // Incorrect: no size change
    value: "same-size",
    image: l2Mcq4Img,
    alt: "Two basketballs of the same size",
    title: "Not a fair test experiment - no variables are changed",
    text: "These balls have the same size, shape, and they are made of the same material. This investigation is testing the effect of ball size, so the balls must be different sizes. Try again.",
  },
];

const classes = {
  selected: "selected",
  correct: "correct-selection",
  incorrect: "incorrect-selection",
};
</script>

<template>
  <MultipleChoice completion-mode="live" :classes="classes" v-slot="{ reset }">
    <McQuestion name="ball-pair" answer="basketballs">
      <Grid :cols="2" gap="lg" align="start" class="ball-pair-grid">
        <McChoice
          v-for="pair in pairs"
          :key="pair.value"
          :value="pair.value"
          class="ball-pair-card pdf-include"
          v-slot="{ selected, correct }"
        >
          <span class="ball-pair-images">
            <img class="ball-pair-image" :src="pair.image" :alt="pair.alt" />
          </span>
          <Card
            tag="span"
            class="ball-pair-card-feedback"
            :class="
              selected
                ? correct
                  ? 'feedback-success'
                  : 'feedback-try-again'
                : null
            "
            :background="{ color: correct ? 'bg--success' : 'bg--danger' }"
            :border="{ radius: 'sm' }"
            :shadow="{ size: 'none' }"
            padding="lg"
            margin="0"
            role="status"
            aria-live="polite"
          >
            <template v-if="selected">
              <strong class="ball-pair-feedback-title">{{ pair.title }}</strong>
              <span class="ball-pair-feedback-text" v-html="pair.text"></span>
            </template>
          </Card>
        </McChoice>
      </Grid>
    </McQuestion>

    <div class="reset-button-container">
      <Button :is-reset="true" @click="reset" />
    </div>
  </MultipleChoice>
</template>

<style scoped>
.ball-pair-grid {
  margin-top: var(--margin--xl);
}

.ball-pair-card {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: var(--space--md);

  min-height: 0;
  padding: var(--padding--lg);

  background: var(--bg--card);
  color: var(--text);

  border: var(--border--lg);
  border-radius: var(--radius--md);

  box-shadow: var(--shadow--sm);

  font: inherit;
  text-align: left;

  cursor: pointer;

  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease,
    background 0.18s ease;
}

.ball-pair-card:not(.selected):hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow--md);
}

.ball-pair-card.selected {
  outline: none;
  transform: translateY(0);
  box-shadow: none;
}

.ball-pair-card.correct-selection {
  background: var(--bg--success);
}

.ball-pair-card.incorrect-selection {
  background: var(--bg--danger);
}

.ball-pair-images {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 100%;
  min-height: 180px;
  padding: var(--padding--sm);

  overflow: hidden;

  background: var(--bg--card);

  border: var(--border--md);
  border-radius: var(--radius--md);
}

.ball-pair-image {
  display: block;

  width: 100%;
  height: 180px;

  object-fit: contain;
}

.ball-pair-card-feedback {
  display: none;
}

.ball-pair-card-feedback.feedback-success,
.ball-pair-card-feedback.feedback-try-again {
  display: block;

  text-align: center;
  line-height: 1.5;
}

.ball-pair-feedback-title {
  display: block;
  margin-bottom: var(--margin--sm);

  font-size: var(--font-size--base);
  font-weight: var(--font-weight--bold);
}

.ball-pair-feedback-text {
  display: block;

  font-weight: var(--font-weight--medium);
  line-height: 1.55;
}
</style>
