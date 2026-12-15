<script setup>
import { computed, ref, watch } from "vue";
import { useTilt } from "@/composables/useTilt.js";
import Card from "../ui/Card.vue";
import Pill from "../ui/Pill.vue";

// Everything that isn't a prop below (accent, background, class, style...) goes
// to the Card, so callers can style it with Card's own props:
//   <HoverCard :accent="{ color: 'purple', top: 'xl' }" />
defineOptions({ inheritAttrs: false });

const props = defineProps({
  // position relative to the selected lesson: 0 = current, -1 = previous, 1 = next
  offset: { type: Number, default: 0 },
  // locked lessons look greyed out and are selected rather than opened
  locked: { type: Boolean, default: false },
  // grid mode: every card is shown normally instead of as a carousel
  grid: { type: Boolean, default: false },
  // route to open, e.g. "/lesson1"
  to: { type: String, required: true },
  // Legacy illustration path; kept for compatibility, but no longer displayed.
  img: { type: String, required: true },
  stage: { type: Number, required: true },
  // overview under the title: what the lesson is about and its experiment
  description: { type: String, default: "" },
  experiment: { type: String, default: "" },
  lessonComplete: { type: Boolean, default: false },
});

// Fired on click so the carousel can choose to select the card instead of opening it
// (it calls preventDefault on the event).
const emit = defineEmits(["select"]);

const card = ref(null);

// Only the selected card tilts, and never when locked.
const active = computed(() => props.offset === 0 && !props.grid);
const { reset } = useTilt(card, () => active.value && !props.locked);

// Ease back to rest when another lesson is selected.
watch(active, (isActive) => {
  if (!isActive) reset();
});

// Cards more than one step from the selected one are hidden in the carousel.
const isHidden = computed(() => !props.grid && Math.abs(props.offset) > 1);

function onClick(event, navigate) {
  emit("select", event);
  if (!event.defaultPrevented) navigate(event);
}
</script>

<template>
  <RouterLink :to="to" custom v-slot="{ href, navigate }">
    <Card
      ref="card"
      tag="a"
      v-bind="$attrs"
      class="lesson-card"
      :class="{
        'is-current': !grid && offset === 0,
        'is-previous': !grid && offset === -1,
        'is-next': !grid && offset === 1,
        'is-hidden': isHidden,
        unavailable: locked,
      }"
      :href="href"
      :tabindex="isHidden ? -1 : 0"
      :aria-hidden="isHidden"
      :aria-current="!grid && offset === 0 ? 'true' : undefined"
      :aria-disabled="locked"
      :data-stage="stage"
      @click="onClick($event, navigate)"
    >
      <Pill
        v-if="lessonComplete"
        class="lesson-badge lesson-complete"
        :background="{ color: 'bg--success' }"
        :text="{ color: 'text' }"
        padding="xs md"
        >Complete</Pill
      >
      <Pill
        v-if="locked"
        class="lesson-badge"
        :background="{ color: 'bg--danger--strong' }"
        padding="xs md"
        >Locked</Pill
      >
      <span class="lesson-number"><slot name="number" /></span>
      <span class="lesson-subtitle"><slot name="subtitle" /></span>
      <Card
        v-if="description || experiment"
        class="overview"
        :aria-label="`Overview of lesson ${stage}`"
      >
        <p class="description">{{ description }}</p>
        <div class="experiment">
          <h2 class="experiment-heading">Experiment:</h2>
          <Pill
            class="experiment-content"
            :background="{ color: 'bg--success--strong' }"
            :border="{ radius: 'sm' }"
            padding="xs md"
            >{{ experiment }}</Pill
          >
        </div>
      </Card>
    </Card>
  </RouterLink>
</template>

<style scoped>
/* Card defaults are re-pointed through its --ui-* variables, so the props a
   caller passes (accent, background...) still win. The accent's colour
   (--ui-border-top-color) also tints the card on hover. */
.lesson-card {
  --ui-bg: var(--bg--surface);
  --ui-padding: var(--space--xl);
  --ui-margin: 0;
  --ui-border-top-width: var(--border-width--xl--bold);
  --ui-border-top-color: var(--bg--accent--strong);
  --ui-shadow:
    0 16px 36px rgb(0 0 0 / 40%), var(--tilt-shadow, 0 0 0 transparent);
  /* The carousel positions cards with transform, which pop-in would fight. */
  --ui-animation: none;

  position: absolute;
  top: 50%;
  left: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space--lg);
  box-sizing: border-box;
  /* Grow on large monitors, but stay proportional on narrower screens. */
  width: clamp(320px, 43vw, 660px);
  /* Minimum only: the card grows if a description needs more lines. */
  min-height: min(clamp(240px, 44vh, 490px), 100%);
  max-height: 100%;
  overflow: hidden;

  font-weight: var(--font-weight--bold);
  text-align: center;
  text-decoration: none;
  text-transform: uppercase;

  transform: translate(-50%, -50%);
  rotate: var(--tilt-angle, 0deg);
  scale: var(--tilt-scale, 1);
  transition:
    box-shadow 0.2s ease,
    background 0.45s ease;
  will-change: transform;
}
.lesson-card.is-current {
  --ui-shadow:
    0 24px 54px rgb(0 0 0 / 40%), var(--tilt-shadow, 0 0 0 transparent);
}
.lesson-card.is-current:not(.unavailable):hover {
  --ui-bg: color-mix(
    in srgb,
    var(--ui-border-top-color) 20%,
    var(--bg--surface)
  );
}
.lesson-card.is-previous,
.lesson-card.is-next {
  cursor: pointer;
}
/* Cards round the back of the carousel can't be clicked. */
.lesson-card.is-hidden {
  pointer-events: none;
}
.lesson-card:focus-visible {
  outline: var(--border-width--xl) solid var(--line--accent);
  outline-offset: 5px;
}

.lesson-badge {
  --ui-shadow: none;
  position: absolute;
  top: var(--space--md);
  right: var(--space--md);
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
}
.lesson-card.is-current:not(.unavailable):hover .lesson-complete {
  --ui-shadow: var(--shadow--md);
  transform: scale(1.1) translateY(-5px);
}
.lesson-complete::before {
  content: "✓ ";
}

.lesson-number {
  color: var(--text--accent);
  font-size: var(--font-size--xl);
}
.lesson-subtitle {
  max-width: 40ch;
  overflow-wrap: break-word;
  font-size: var(--font-size--xl);
  line-height: 1.35;
}

/* ---------- overview: description + experiment ---------- */
/* .lesson-card prefix: beats Card's own ".card .card" nested background. */
.lesson-card .overview {
  --ui-bg: transparent;
  --ui-radius: var(--radius--md);
  --ui-padding: var(--space--lg);
  /* Pinned to the bottom of the card, under the title. */
  --ui-margin: auto 0 0;

  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space--md);
  box-sizing: border-box;
  width: 100%;
  font-weight: var(--font-weight--regular);
  text-transform: none;
  transition: background 0.25s ease;
}
.lesson-card:not(.unavailable):hover .overview {
  --ui-bg: var(--bg--surface);
}
.description {
  margin: 0;
  overflow-wrap: break-word;
  font-size: var(--font-size--lg);
  line-height: 1.4;
}
.experiment {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--space--sm);
}
.experiment-heading {
  margin: 0;
  font-size: var(--font-size--base);
  text-transform: uppercase;
}
.experiment-content {
  max-width: 100%;
  overflow-wrap: break-word;
  font-size: var(--font-size--base);
  line-height: 1.3;
  text-transform: none;
}

@media (max-width: 700px) {
  .lesson-card {
    --ui-padding: var(--space--lg);
    width: min(78vw, 380px);
    gap: var(--space--md);
  }
  .lesson-card .overview {
    --ui-padding: var(--space--md);
  }
  .description {
    font-size: var(--font-size--base);
  }
  .experiment {
    flex-direction: column;
  }
}

/* Large screens: bigger cards. */
@media (min-width: 1600px) {
  .lesson-card {
    --ui-padding: var(--space--2xl);
    width: max(660px, 28vw);
    min-height: min(max(490px, 50vh), 100%);
  }
}
</style>
