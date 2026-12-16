<script setup>
/**
 * Mission 2: four short, visual decisions about how diagrams communicate.
 * The experiment photo stays on the left throughout. An answer gives
 * immediate feedback; only a correct choice unlocks the next decision.
 * Progress belongs to the draft's own saved state, not to Lesson 7.
 */
import { computed, ref, watch } from 'vue';
import { asset } from '@/utils/asset.js';
import { DIAGRAM_DECISIONS } from './draftExpedition.js';

const props = defineProps({ index: { type: Number, default: 0 } });
const emit = defineEmits(['update:index']);
const photo = asset('images/lesson7/mission2/rust-experiment.png');

const current = computed(() => DIAGRAM_DECISIONS[props.index] ?? null);
const finished = computed(() => props.index >= DIAGRAM_DECISIONS.length);
const picked = ref('');
const chosen = computed(() => current.value?.options.find(option => option.id === picked.value));

watch(() => props.index, () => { picked.value = ''; });

function choose(id) { picked.value = id; }
function continueRound() {
  if (!chosen.value?.correct) return;
  emit('update:index', props.index + 1);
}
</script>

<template>
  <div class="diagram-decisions">
    <div class="decision-grid">
      <figure class="experiment-reference">
        <figcaption>THE EXPERIMENT</figcaption>
        <img :src="photo" alt="Three jars containing steel wool: one in water, one in saltwater and one in oil" />
        <p>Three jars. Three liquids. One fair test.</p>
      </figure>
      <section class="diagram-decision" aria-live="polite">
        <template v-if="!finished">
          <p class="decision-progress">PART {{ index + 1 }} / {{ DIAGRAM_DECISIONS.length }}</p>
          <h4>{{ current.question }}</h4>
          <p class="decision-cue">{{ current.cue }}</p>
          <div class="visual-options" role="group" :aria-label="current.question">
            <button
              v-for="option in current.options"
              :key="option.id"
              type="button"
              class="visual-option"
              :class="{ chosen: picked === option.id, right: picked === option.id && option.correct, wrong: picked === option.id && !option.correct }"
              :aria-pressed="picked === option.id"
              :aria-label="option.name"
              @click="choose(option.id)"
            >
              <span class="option-picture" v-html="option.svg" aria-hidden="true"></span>
              <span class="option-name">{{ option.name }}</span>
            </button>
          </div>
          <div v-if="chosen" class="decision-feedback" :class="chosen.correct ? 'is-right' : 'is-wrong'" role="status">
            <strong>{{ chosen.correct ? 'Yes!' : 'Think again' }}</strong>
            <span>{{ chosen.correct ? current.success : current.tryAgain }}</span>
          </div>
          <button v-if="chosen?.correct" type="button" class="decision-continue" @click="continueRound">
            {{ index === DIAGRAM_DECISIONS.length - 1 ? 'FINISH EXAMPLES' : 'NEXT EXAMPLE' }}
          </button>
        </template>
        <div v-else class="decision-finished" role="status">
          <strong>Scientific diagram complete!</strong>
          <p>Simple shapes are fine. Clear labels tell other scientists what each part means.</p>
          <p>Press <strong>CHECK</strong> to continue.</p>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.diagram-decisions { margin-top: var(--margin--lg); color: #183449; }
.decision-grid { display: grid; grid-template-columns: minmax(0, 0.88fr) minmax(0, 1.3fr); gap: var(--space--lg); align-items: start; }
.experiment-reference, .diagram-decision { box-sizing: border-box; margin: 0; overflow: hidden; border: var(--border-width--md) solid #6bccea; border-radius: var(--radius--sm); background: #f8fcff; box-shadow: 0 4px 0 #061e35; }
.experiment-reference figcaption { padding: var(--padding--md); background: #d5eff8; font-size: var(--font-size--sm); font-weight: var(--font-weight--extrabold); letter-spacing: var(--letter-spacing--sm); }
.experiment-reference img { display: block; width: 100%; max-height: 375px; aspect-ratio: 5 / 4; object-fit: contain; background: #fff; }
.experiment-reference p { margin: 0; padding: var(--padding--md); font-size: var(--font-size--sm); line-height: 1.45; font-weight: 650; }
.diagram-decision { padding: var(--padding--lg); }
.decision-progress { display: inline-block; margin: 0 0 var(--margin--sm); padding: var(--space--xs) var(--padding--sm); border-radius: var(--radius--lg); background: #d8f6ec; font-size: var(--font-size--xs); font-weight: var(--font-weight--black); }
.diagram-decision h4 { margin: var(--space--xs) 0 var(--margin--sm); font-size: clamp(1.08rem, 1.9vw, 1.3rem); color: #12374f; line-height: 1.3; }
.decision-cue { margin: 0 0 var(--margin--md); font-size: var(--font-size--sm); line-height: 1.4; color: #375064; }
.visual-options { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space--sm); }
.visual-option { min-width: 0; display: grid; grid-template-rows: auto min-content; gap: var(--space--sm); align-items: center; justify-items: center; padding: var(--padding--sm) var(--space--xs) var(--padding--md); border: var(--border-width--md) solid #9bbdcc; border-radius: var(--radius--sm); background: #fff; color: #15384e; cursor: pointer; font: inherit; }
.visual-option:hover { border-color: #078bb7; }
.visual-option:focus-visible, .decision-continue:focus-visible { outline: 3px solid #056b93; outline-offset: 3px; }
.visual-option.chosen { border-color: #0779a1; box-shadow: inset 0 0 0 1px #0779a1; }
.visual-option.right { background: #e3f9ed; border-color: #168250; }
.visual-option.wrong { background: #fff0e8; border-color: #b44f29; }
.option-picture { display: block; width: 100%; color: #17394e; }
.option-picture :deep(svg) { display: block; width: 100%; height: auto; max-height: 120px; }
.option-name { display: block; text-align: center; font-weight: var(--font-weight--extrabold); font-size: var(--font-size--xs); line-height: 1.3; }
.decision-feedback { display: grid; gap: var(--space--xs); margin: var(--margin--md) 0; padding: var(--padding--md); border-radius: var(--radius--sm); font-size: var(--font-size--sm); line-height: 1.45; }
.decision-feedback.is-right { background: #ddf8e9; color: #173c2b; border-left: var(--border-width--lg--bold) solid #168250; }
.decision-feedback.is-wrong { background: #fff1df; color: #53341d; border-left: var(--border-width--lg--bold) solid #bd6924; }
.decision-continue { display: block; margin: var(--margin--md) 0 0 auto; padding: var(--padding--md) var(--padding--lg); border: var(--border-width--md) solid #4db8dc; border-radius: var(--radius--sm); background: #103651; color: var(--text--on-accent); font: inherit; font-weight: 850; cursor: pointer; }
.decision-finished { padding: var(--padding--xl) var(--padding--md); text-align: center; }
.decision-finished strong { font-size: 1.15rem; }
.decision-finished p { font-size: var(--font-size--base); line-height: 1.5; }
@media (max-width: 960px) { .decision-grid { grid-template-columns: 1fr; } .experiment-reference img { max-height: 280px; aspect-ratio: auto; } }
@media (max-width: 500px) { .visual-options { grid-template-columns: 1fr; } .visual-option { grid-template-columns: 85px 1fr; grid-template-rows: auto; text-align: left; padding: var(--padding--sm); } .option-picture :deep(svg) { max-height: 72px; } .option-name { text-align: left; } }
</style>
