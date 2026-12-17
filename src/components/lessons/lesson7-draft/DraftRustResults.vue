<script setup>
/**
 * Prediction and reveal, separate from the graded observation.
 * Any of the three predictions is accepted; the reason is never auto-marked.
 * Results remain hidden until the student chooses WAIT 24 HOURS.
 */
import { ref, onBeforeUnmount } from 'vue';
import Feedback from '@/components/ui/Feedback.vue';
import { asset } from '@/utils/asset.js';

const props = defineProps({
  prediction: { type: String, default: '' },
  reason: { type: String, default: '' },
  observation: { type: String, default: '' },
  protection: { type: String, default: '' },
  revealed: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
});
const emit = defineEmits(['update:prediction', 'update:reason', 'update:observation', 'update:revealed', 'update:protection']);
const revealing = ref(false);
let timer = null;
function revealAfterDay() {
  if (props.disabled || props.revealed || revealing.value || !props.prediction || !props.reason.trim()) return;
  revealing.value = true;
  timer = setTimeout(() => {
    emit('update:revealed', true);
    revealing.value = false;
    timer = null;
  }, 1700);
}
onBeforeUnmount(() => { if (timer) clearTimeout(timer); });
const firstPhoto = asset('images/lesson7/mission2/rust-experiment.png');
const afterPhoto = asset('images/lesson7/mission2/rust-experiment-after.png');
</script>

<template>
  <section class="rust-results">
    <div class="rust-prediction">
      <p class="rust-section-label">1. Make a reasoned prediction</p>
      <h4>Which liquid do you think will protect the steel wool best?</h4>
      <div class="prediction-options" role="radiogroup" aria-label="Predict which liquid causes the least rust">
        <label v-for="liquid in ['Water', 'Saltwater', 'Oil']" :key="liquid" class="prediction-choice" data-theme="light" :class="{ chosen: prediction === liquid }">
          <input type="radio" name="draft-rust-prediction" :value="liquid" :checked="prediction === liquid" :disabled="disabled || revealed || revealing" @change="emit('update:prediction', liquid)" />
          {{ liquid }}
        </label>
      </div>
      <label class="reason-label" for="rust-reason">I think this because...</label>
      <textarea id="rust-reason" data-theme="light" :value="reason" :disabled="disabled || revealed || revealing" maxlength="350" rows="2" placeholder="Explain your thinking..." @input="emit('update:reason', $event.target.value)"></textarea>
      <p class="rust-note">Give a reason for your idea before seeing the results.</p>
    </div>

    <div class="rust-photo-row">
      <figure class="rust-photo" data-theme="light">
        <figcaption>BEFORE THE TEST</figcaption>
        <img :src="firstPhoto" alt="Three jars before the test: steel wool in water, saltwater and oil" />
      </figure>
      <figure v-if="revealed" class="rust-photo" data-theme="light">
        <figcaption>24 HOURS LATER</figcaption>
        <img :src="afterPhoto" alt="Three jars after 24 hours showing different amounts of rust" />
      </figure>
    </div>

    <div v-if="!revealed" class="rust-reveal">
      <div v-if="revealing" class="rust-clock" role="status" aria-live="polite">
        <svg viewBox="0 0 90 90" role="img" aria-label="Clock showing time passing">
          <circle cx="45" cy="45" r="36" fill="#fff" stroke="#175d7a" stroke-width="5" />
          <path d="M45 16V45L62 55" fill="none" stroke="#175d7a" stroke-width="5" stroke-linecap="round" class="clock-hand" />
        </svg>
        <strong>24 hours pass...</strong>
      </div>
      <button v-else type="button" class="rust-reveal-btn" :disabled="disabled || !prediction || !reason.trim()" @click="revealAfterDay">WAIT 24 HOURS</button>
      <p v-if="!revealing && (!prediction || !reason.trim())">Choose a prediction and explain why before revealing the results.</p>
    </div>
    <div v-else class="rust-observation">
      <p class="rust-section-label">2. Observe the results</p>
      <label for="rust-observation">Which jar has the least rust after 24 hours?</label>
      <textarea id="rust-observation" data-theme="light" :value="observation" :disabled="disabled" maxlength="350" rows="2" placeholder="Looking at the jars, I notice ..." @input="emit('update:observation', $event.target.value)"></textarea>
      <label class="rust-application-label">Which liquid would you use to help protect a metal surface from water?</label>
      <div class="prediction-options" role="radiogroup" aria-label="Choose the liquid that helped prevent rust">
        <label v-for="liquid in ['Water', 'Saltwater', 'Oil']" :key="liquid" class="prediction-choice" data-theme="light" :class="{ chosen: protection === liquid }">
          <input type="radio" name="draft-rust-protection" :value="liquid" :checked="protection === liquid" :disabled="disabled" @change="emit('update:protection', liquid)" />
          {{ liquid }}
        </label>
      </div>
      <Feedback v-if="protection === 'Oil'" class="rust-answer-feedback" data-theme="light" variant="success">In this test, oil helped keep water and oxygen away from the steel wool, so it rusted least.</Feedback>
      <Feedback v-else-if="protection" class="rust-answer-feedback" data-theme="light" variant="try-again">Look at the jars again. Which liquid slowed rusting the most?</Feedback>
      <details class="rust-fun-fact"><summary>Fun chemistry fact</summary><p>Rust forms when iron reacts with water and oxygen. It contains iron oxides. A protective coating helps stop water and oxygen reaching the metal.</p></details>
      <p class="rust-note">Press CHECK when you've recorded your observation and chosen a liquid.</p>
    </div>
  </section>
</template>

<style scoped>
.rust-results { color: var(--text); display: grid; gap: 17px; }
.rust-prediction,.rust-observation { background: var(--bg--panel); border: var(--border--sm); border-radius: 13px; padding: 17px; }
.rust-section-label { text-transform: uppercase; letter-spacing: .06em; color: var(--text--accent); font-weight: 800; font-size: .81rem; margin: 0 0 5px; }
.rust-prediction h4 { margin: 0 0 12px; font-size: 1.06rem; }
.prediction-options { display: flex; flex-wrap: wrap; gap: 9px; margin: 8px 0 14px; }
.prediction-choice { display: flex; gap: 7px; align-items: center; background: var(--bg--card); color: var(--text); border: 2px solid transparent; border-radius: 9px; padding: 9px 14px; font-weight: 800; cursor: pointer; }
.prediction-choice.chosen { border-color: var(--line--info); background: var(--bg--info); }
.reason-label,.rust-observation label,.rust-application-label { display: block; font-weight: 800; margin: 6px 0 8px; }
.rust-results textarea { width: 100%; box-sizing: border-box; border: 2px solid var(--line--info); border-radius: 9px; padding: 10px; background: var(--bg--card); color: var(--text); font: inherit; resize: vertical; }
.rust-results textarea:focus-visible,.rust-reveal-btn:focus-visible { outline: 3px solid var(--line--highlight); outline-offset: 2px; }
.rust-note { font-size: .85rem; color: var(--text--muted); margin: 8px 0 0; }
.rust-photo-row { display: grid; grid-template-columns: repeat(auto-fit,minmax(240px,1fr)); gap: 14px; }
.rust-photo { min-width: 0; padding: 8px; border-radius: 12px; background: var(--bg--info); color: var(--text); margin: 0; text-align: center; }
.rust-photo figcaption { font-size: .83rem; font-weight: 800; margin: 4px 0 9px; }
.rust-photo img { display: block; width: 100%; height: 240px; object-fit: contain; background: var(--bg--card); }
.rust-reveal { text-align: center; }
.rust-reveal-btn { padding: 13px 24px; background: var(--bg--panel); color: var(--text); border: 2px solid var(--line); border-radius: 11px; font: inherit; font-weight: 850; cursor: pointer; }
.rust-reveal-btn:disabled { opacity: .55; cursor: not-allowed; }
.rust-reveal p { font-size: .84rem; color: var(--text); }
.rust-clock { display: flex; align-items: center; justify-content: center; gap: 10px; color: var(--text); }
.rust-clock svg { width: 62px; height: 62px; }
.clock-hand { transform-origin: 45px 45px; animation: rustClock 1.6s ease-in-out forwards; }
@keyframes rustClock { from { transform: rotate(0deg); } to { transform: rotate(720deg); } }
.rust-answer-feedback { font-weight: var(--font-weight--semibold); }
.rust-fun-fact { margin: 12px 0; padding: 11px; border: var(--border--sm); border-radius: 9px; color: var(--text); }
.rust-fun-fact summary { font-weight: 750; cursor: pointer; }
.rust-fun-fact p { margin: 7px 0 0; line-height: 1.5; }
@media (prefers-reduced-motion: reduce) { .clock-hand { animation: none; } }
</style>
