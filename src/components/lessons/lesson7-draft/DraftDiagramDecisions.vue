<script setup>
/**
 * Mission 2: guided scientific diagram builder (alternative lesson only).
 * Each correct decision immediately adds a piece to the notebook below.
 * `index` is the number of confirmed decisions and is persisted by
 * DraftExpedition.vue. Do not import components from the original lesson7/.
 */
import { computed, ref, watch } from 'vue';
import { asset } from '@/utils/asset.js';
import { DIAGRAM_DECISIONS } from './draftExpedition.js';

const props = defineProps({ index: { type: Number, default: 0 }, bonus: { type: String, default: '' } });
const emit = defineEmits(['update:index', 'update:bonus']);
const photo = asset('images/lesson7/mission2/rust-experiment.png');
const jars = [110, 332, 554];
const liquids = ['Water', 'Saltwater', 'Oil'];

const current = computed(() => DIAGRAM_DECISIONS[props.index] ?? null);
const finished = computed(() => props.index >= DIAGRAM_DECISIONS.length);
const picked = ref('');
const chosen = computed(() => current.value?.options.find(o => o.id === picked.value));
// Preview the new piece as soon as the correct answer is clicked. When NEXT
// EXAMPLE is clicked, that same piece becomes a confirmed/saved part.
const pieces = computed(() => Math.min(DIAGRAM_DECISIONS.length, props.index + (chosen.value?.correct ? 1 : 0)));

watch(() => props.index, () => { picked.value = ''; });
function choose(id) { picked.value = id; }
function continueRound() {
  if (!chosen.value?.correct || finished.value) return;
  // Clear the previous round before switching: both wool and lid rounds use
  // option id 'label', so stale selection must never reveal the next part.
  picked.value = '';
  emit('update:index', props.index + 1);
}
</script>

<template>
  <div class="diagram-builder">
    <div class="builder-top">
      <figure class="builder-reference">
        <figcaption>OUR EXPERIMENT</figcaption>
        <img :src="photo" alt="Three jars with steel wool in water, saltwater and oil" />
        <p>Use this fair-test setup as a reference for your diagram.</p>
      </figure>

      <section class="builder-question" aria-label="Diagram decisions">
        <template v-if="!finished">
          <p class="builder-progress">STEP {{ index + 1 }} OF {{ DIAGRAM_DECISIONS.length }}</p>
          <h4>{{ current.question }}</h4>
          <p class="builder-cue">{{ current.cue }}</p>
          <div class="builder-options" role="group" :aria-label="current.question">
            <button
              v-for="option in current.options"
              :key="option.id"
              type="button"
              class="builder-option"
              :class="{ selected: picked === option.id, right: picked === option.id && option.correct, wrong: picked === option.id && !option.correct }"
              :aria-pressed="picked === option.id"
              :aria-label="option.name"
              @click="choose(option.id)"
            >
              <span class="builder-option-art" v-html="option.svg" aria-hidden="true"></span>
              <span class="builder-option-name">{{ option.name }}</span>
            </button>
          </div>
          <div v-if="chosen" class="builder-feedback" :class="chosen.correct ? 'is-right' : 'is-wrong'" role="status" aria-live="polite">
            <strong>{{ chosen.correct ? 'That works!' : 'Look again' }}</strong>
            <span>{{ chosen.correct ? current.success : (chosen.feedback || current.tryAgain) }}</span>
          </div>
          <button v-if="chosen?.correct" type="button" class="builder-continue" @click="continueRound">
            {{ index === DIAGRAM_DECISIONS.length - 1 ? 'COMPLETE DIAGRAM' : 'NEXT PART' }}
          </button>
        </template>
        <div v-else class="builder-finished" role="status">
          <strong>Your diagram is ready.</strong>
          <p>Simple drawings plus clear labels show the materials and setup.</p>
          <label class="bonus-question" for="draft-diagram-bonus">Bonus: One object is missing a label. What is it?</label>
          <input id="draft-diagram-bonus" type="text" :value="bonus" maxlength="100" placeholder="One more thing we could label..." @input="emit('update:bonus', $event.target.value)" />
          <details class="bonus-hint"><summary>Show an example</summary><p>We haven't labelled the <strong>jar</strong>.</p></details>
          <p>Press <strong>CHECK</strong> to continue.</p>
        </div>
      </section>
    </div>

    <!-- Restores the original 'build a diagram as you click' interaction. -->
    <section class="builder-notebook" aria-label="Your growing scientific diagram">
      <div class="builder-rings" aria-hidden="true"><span v-for="n in 22" :key="n"></span></div>
      <div class="builder-notebook-heading">
        <strong>YOUR SCIENTIFIC DIAGRAM</strong>
        <span>{{ pieces }} / {{ DIAGRAM_DECISIONS.length }} parts added</span>
      </div>
      <svg viewBox="0 0 800 275" role="img" :aria-label="`Diagram showing ${pieces} of 4 steps completed: jars, liquids, steel wool and lids`">
        <text x="400" y="20" text-anchor="middle" class="builder-svg-title">How different liquids affect rusting</text>
        <template v-if="pieces >= 1">
          <g v-for="(x, i) in jars" :key="'jar-' + i" stroke="#243b49" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <path :d="`M${x} 61V201H${x + 118}V61`" />
          </g>
        </template>
        <template v-if="pieces >= 2">
          <g v-for="(x, i) in jars" :key="'liquid-' + i">
            <path :d="`M${x + 3} 126H${x + 115}`" stroke="#357da0" stroke-width="3" fill="none" />
            <text :x="x + 59" y="224" text-anchor="middle" class="builder-svg-label">{{ liquids[i] }}</text>
          </g>
        </template>
        <template v-if="pieces >= 3">
          <g v-for="(x, i) in jars" :key="'wool-' + i" fill="none" stroke="#263a48" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
            <path :d="`M${x+27} 171 Q${x+35} 139 ${x+50} 172 Q${x+58} 143 ${x+69} 174 Q${x+85} 143 ${x+92} 177 Q${x+90} 194 ${x+72} 189 Q${x+48} 207 ${x+31} 190 Q${x+18} 186 ${x+27} 171 Z`" />
          </g>
          <path d="M643 172L692 151H702" stroke="#54687c" stroke-width="1.5" fill="none" />
          <text x="705" y="145" text-anchor="start" class="builder-svg-detail">Steel wool</text>
        </template>
        <template v-if="pieces >= 4">
          <rect v-for="(x, i) in jars" :key="'lid-' + i" :x="x - 5" y="49" width="128" height="10" stroke="#243b49" stroke-width="3" fill="none" />
          <text x="673" y="42" text-anchor="middle" class="builder-svg-detail">Lids</text>
          <path d="M642 44 L613 52" stroke="#54687c" stroke-width="1.5" fill="none" />
        </template>
        <text v-if="pieces === 0" x="400" y="148" text-anchor="middle" class="builder-svg-placeholder">Choose a diagram to begin.</text>
      </svg>
      <p class="builder-notebook-help" v-if="pieces < DIAGRAM_DECISIONS.length">Each correct choice adds to your drawing.</p>
      <p class="builder-notebook-help" v-else>Our simple shapes and labels show the jars, liquids, steel wool and lids. We will compare the orange-brown rust after 24 hours.</p>
    </section>
  </div>
</template>

<style scoped>
.diagram-builder { margin-top: 18px; color: #19384a; }
.builder-top { display: grid; grid-template-columns: minmax(0, .86fr) minmax(0, 1.25fr); gap: 15px; align-items: start; }
.builder-reference,.builder-question { min-width: 0; margin: 0; border: 2px solid #63c5df; border-radius: 14px; overflow: hidden; background: #f6fbfd; box-shadow: 0 3px 0 #061e35; }
.builder-reference figcaption { padding: 10px 13px; background: #d6f0f8; font-size: .85rem; font-weight: 800; letter-spacing: .05em; color: #18384e; }
.builder-reference img { display: block; width: 100%; max-height: 320px; aspect-ratio: 5 / 4; object-fit: contain; background: white; }
.builder-reference p { margin: 0; padding: 10px 13px; font-size: .85rem; font-weight: 600; color: #274459; }
.builder-question { padding: 14px; }
.builder-progress { display: inline-block; margin: 0 0 9px; padding: 4px 10px; border-radius: 50px; background: #d8f5e9; color: #194b3b; font-size: .78rem; font-weight: 800; }
.builder-question h4 { margin: 0 0 7px; font-size: clamp(1.05rem, 1.7vw, 1.3rem); color: #16364b; line-height: 1.35; }
.builder-cue { margin: 0 0 13px; font-size: .89rem; line-height: 1.45; color: #365466; }
.builder-options { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.builder-option { display: flex; flex-direction: column; align-items: center; justify-content: center; min-width: 0; gap: 7px; padding: 7px 5px 10px; border: 2px solid #a1bcc9; border-radius: 10px; background: #fff; color: #19384a; cursor: pointer; font: inherit; }
.builder-option:hover { border-color: #187c9b; }
.builder-option:focus-visible,.builder-continue:focus-visible { outline: 3px solid #065c83; outline-offset: 3px; }
.builder-option.selected { border-color: #197da0; }
.builder-option.right { border-color: #16865c; background: #def8ea; }
.builder-option.wrong { border-color: #bd562f; background: #fff0e6; }
.builder-option-art { display: block; width: 100%; }
.builder-option-art :deep(svg) { display: block; width: 100%; height: auto; max-height: 124px; }
.builder-option-name { text-align: center; font-size: .77rem; font-weight: 750; line-height: 1.35; }
.builder-feedback { display: grid; gap: 4px; padding: 10px 13px; margin: 13px 0 0; border-radius: 9px; font-size: .88rem; line-height: 1.4; }
.builder-feedback.is-right { background: #dff8e9; border-left: 5px solid #15805a; color: #193c2e; }
.builder-feedback.is-wrong { background: #fff0df; border-left: 5px solid #b5692f; color: #563a1f; }
.builder-continue { display: block; margin: 13px 0 0 auto; padding: 10px 16px; border: 2px solid #61c8e7; border-radius: 9px; background: #11364f; color: white; font: inherit; font-weight: 850; cursor: pointer; }
.builder-finished { padding: 25px 8px; text-align: center; }
.builder-finished strong { font-size: 1.2rem; }
.builder-finished p { font-size: .91rem; line-height: 1.45; }
.builder-notebook { position: relative; margin-top: 27px; padding: 23px 19px 12px; border: 3px solid #2b414d; border-radius: 15px; background: #fff; color: #263b49; box-shadow: 0 4px 0 rgba(0,0,0,.3); }
.builder-rings { position: absolute; display: flex; justify-content: space-between; left: 13px; right: 13px; top: -15px; height: 23px; overflow: hidden; pointer-events: none; }
.builder-rings span { width: 9px; height: 21px; border: 3px solid #34444a; border-bottom: none; border-radius: 6px 6px 0 0; }
.builder-notebook-heading { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; align-items: baseline; padding: 0 3px; color: #253e4a; font-weight: 750; font-size: .79rem; }
.builder-notebook-heading span { font-weight: 500; }
.builder-notebook svg { display: block; max-width: 100%; width: 100%; max-height: 310px; margin: 0 auto; }
.builder-svg-title { fill: #263f4e; font: 17px monospace; }
.builder-svg-label { fill: #263f4e; font: 17px monospace; }
.builder-svg-detail { fill: #263f4e; font: 15px monospace; }
.builder-svg-placeholder { fill: #61788b; font: 17px monospace; }
.builder-notebook-help { margin: 0; text-align: center; color: #486171; font-size: .82rem; }
@media (max-width: 960px) { .builder-top { grid-template-columns: 1fr; } .builder-reference img { max-height: 280px; aspect-ratio: auto; } }
@media (max-width: 500px) { .builder-options { grid-template-columns: 1fr; } .builder-option { flex-direction: row; padding: 5px 10px; justify-content: flex-start; gap: 14px; } .builder-option-art { width: 110px; flex: 0 0 110px; } .builder-option-art :deep(svg) { max-height: 70px; } .builder-option-name { text-align: left; } .builder-notebook { padding: 24px 7px 10px; } }

.bonus-question { display: block; margin: 16px 0 8px; font-size: .87rem; font-weight: 750; text-align: left; }
.builder-finished input { width: 100%; box-sizing: border-box; padding: 10px; border: 2px solid #83b2c3; border-radius: 8px; background: white; color: #19384a; font: inherit; }
.bonus-hint { margin: 7px 0 14px; text-align: left; font-size: .86rem; }
.bonus-hint summary { cursor: pointer; font-weight: 750; }
.bonus-hint p { margin: 6px 0; }
</style>
