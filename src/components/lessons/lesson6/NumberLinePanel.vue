<script setup>
/*
  The quadrat photo for one distance on the number line: every animal at that
  distance is hidden in it. Only the selected species can be clicked (the rest
  are distractors); clicking one marks it found (click again to un-find it).

    <NumberLinePanel :distance="10" species="Smooth Limpet" :found="found"
                     :highlighted="highlighted" @find="toggle" @close="close" />

  - found: { [hotspotId]: true } for every found animal.
  - highlighted: hotspot ids suggested by a clue (pulse until found).
  The animals stay hidden until the photo has loaded, so their positions
  can't flash up first.
*/
import { computed, onMounted, onBeforeUnmount, ref } from "vue";
import { PANELS, SPECIES } from "./numberLine.js";

const props = defineProps({
  distance: { type: Number, required: true },
  revealOrigin: { type: Number, default: 50 },
  travellingTo: { type: Number, default: null },
  interactive: { type: Boolean, default: true },
  species: { type: String, default: null },
  found: { type: Object, default: () => ({}) },
  highlighted: { type: Array, default: () => [] },
  clueAvailable: { type: Boolean, default: false },
  cluesUsed: { type: Number, default: 0 },
  searchCoach: { type: Boolean, default: false },
  searchCoachQuiet: { type: Boolean, default: false },
  zeroRecorded: { type: Boolean, default: false },
});

const emit = defineEmits(["find", "close", "clue", "ready", "zero"]);

const panel = computed(() => PANELS[props.distance]);
const colourOf = (name) => SPECIES.find((s) => s.name === name)?.colour;

// "<species>: found 2 of 3" for this quadrat
const progress = computed(() => {
  if (!props.species) return null;
  const mine = panel.value.hotspots.filter((h) => h.species === props.species);
  return {
    found: mine.filter((h) => props.found[h.id]).length,
    total: mine.length,
  };
});

// A clue from a different species/distance must not show a false "glowing"
// message when students switch photographs.
const hasGlowingAnimal = computed(() =>
  panel.value.hotspots.some((spot) =>
    spot.species === props.species &&
    !props.found[spot.id] &&
    props.highlighted.includes(spot.id),
  ),
);

/* ---------- reveal the animals once the photo has loaded ---------- */

const background = ref(null);
const ready = ref(false);
const revealComplete = ref(false);
const failed = ref(false);
let disposed = false;
let readyFrame = null;
let revealTimer = null;
onBeforeUnmount(() => {
  disposed = true;
  if (readyFrame !== null) cancelAnimationFrame(readyFrame);
  clearTimeout(revealTimer);
});

// The entire composition (background and every hotspot) reveals together.
// Keep searching disabled until the short animation completes, so neither
// clue clock runs while parts of the new photograph are still hidden.
function finishReveal() {
  if (disposed || !ready.value || revealComplete.value) return;
  clearTimeout(revealTimer);
  revealTimer = null;
  revealComplete.value = true;
  emit("ready", props.distance);
}

function onLoad() {
  const img = background.value;
  const finish = () => {
    if (disposed || img !== background.value || ready.value || readyFrame !== null) return;
    readyFrame = requestAnimationFrame(() => {
      readyFrame = null;
      if (disposed || img !== background.value || ready.value) return;
      failed.value = false;
      ready.value = true;
      if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        finishReveal();
      } else {
        // Animationend normally finishes at 520 ms. Fallback handles a
        // backgrounded tab, cancelled CSS animation or older browser.
        revealTimer = setTimeout(finishReveal, 700);
      }
    });
  };
  if (typeof img?.decode === "function")
    img.decode().catch(() => {}).then(finish);
  else finish();
}

onMounted(() => {
  const img = background.value;
  if (img?.complete) img.naturalWidth > 0 ? onLoad() : (failed.value = true);
});

function hotspotStyle(spot) {
  return {
    left: spot.left,
    top: spot.top,
    width: spot.width,
    transform: `translate(-50%, -50%) ${spot.transform}`.trim(),
  };
}

function overlayStyle(spot) {
  return {
    background: colourOf(spot.species),
    maskImage: `url("${spot.image}")`,
    WebkitMaskImage: `url("${spot.image}")`,
  };
}
</script>

<template>
  <div
    class="stage-panel is-open"
    role="region"
    tabindex="-1"
    :aria-label="`${distance} metre quadrat photo`"
  >
    <div class="panel-body">
      <div class="survey-panel-heading">
        <div class="quadrat-toolbar">
          <h3 class="quadrat-location">Distance from low tide mark: {{ distance }} m</h3>
          <button
            class="panel-close"
            type="button"
            aria-label="Close photo and return to the number line"
            @click="emit('close')"
          ><span aria-hidden="true">×</span> Close photo</button>
        </div>
        <div v-if="species" class="quadrat-task-row">
          <div class="quadrat-task-copy">
            <p v-if="progress.total === 0" class="quadrat-task-text">{{ zeroRecorded ? '✓ Recorded 0 in this quadrat.' : `Look for ${species.toLowerCase()}s in the 1 m² quadrat. If you find none, record 0 below.` }}</p>
            <p v-else-if="progress.found === progress.total" class="quadrat-task-text is-complete">✓ All found!</p>
            <p v-else :key="species" class="quadrat-task-text quadrat-task-arrival" :class="{ 'is-task-coached': searchCoach, 'is-task-quiet': searchCoachQuiet }">Click each {{ species.toLowerCase() }} within the 1 m² quadrat.</p>
            <p v-if="hasGlowingAnimal && progress.found < progress.total" class="survey-clue-note">Look for the glowing animal.</p>
          </div>
          <div v-if="progress.total > 0" class="quadrat-task-tools">
            <button v-if="clueAvailable" type="button" class="survey-clue-button" :disabled="!interactive" @click="interactive && emit('clue')">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M9 18h6M10 22h4M8 14a6 6 0 1 1 8 0c-1 .8-1 2-1 2H9s0-1.2-1-2Z" />
              </svg>
              {{ cluesUsed > 0 ? "Show another clue" : "Show clue" }}
            </button>
            <span class="quadrat-count" :class="{ 'is-complete': progress.found === progress.total }" role="status" :aria-label="`${progress.found} of ${progress.total} found`">
              <strong :key="progress.found" class="species-progress-count">{{ progress.found }}</strong> / {{ progress.total }} found
            </span>
          </div>
        </div>
      </div>
      <div class="quadrat-measured-photo">
        <div class="quadrat-dimension-top" aria-hidden="true"><span>1 m</span></div>
      <div class="animal-stage-wrap" :class="{ 'is-search-coached': searchCoach, 'is-search-quiet': searchCoachQuiet }">
        <div
          class="animal-stage"
          :class="{ 'is-ready': ready, 'has-load-error': failed, 'is-travelling': travellingTo !== null }"
          :aria-busy="travellingTo !== null || (!revealComplete && !failed) ? 'true' : null"
          :style="{ '--quadrat-reveal-x': revealOrigin + '%' }"
        >
          <div class="quadrat-photo-content" @animationend.self="finishReveal">
            <img
              ref="background"
              class="stage-bg"
              :src="panel.background"
              alt="Survey site backdrop"
              @load="onLoad"
              @error="failed = true"
            />

            <button
              v-for="spot in panel.hotspots"
              :key="spot.id"
              type="button"
              class="animal-hotspot"
              :class="{
                found: found[spot.id],
                highlighted: highlighted.includes(spot.id) && spot.species === species,
                'is-inactive': !interactive || !species || spot.species !== species,
              }"
              :style="hotspotStyle(spot)"
              :aria-label="spot.species"
              :disabled="!revealComplete || !interactive || spot.species !== species"
              @click="revealComplete && interactive && spot.species === species && emit('find', spot.id)"
            >
              <img :src="spot.image" :alt="spot.species" />
              <span
                class="animal-overlay"
                aria-hidden="true"
                :style="overlayStyle(spot)"
              ></span>
            </button>
          </div>
          <div v-if="travellingTo !== null" class="quadrat-travel-overlay" role="status" aria-live="polite">
            <span>Moving to {{ travellingTo }} m…</span>
          </div>
        </div>
      </div>
      <span class="quadrat-dimension-side" aria-hidden="true">1 m</span>
      </div>
      <!-- Recording a zero is an observation after checking the photo,
           not a clue or an alternative to looking for animals. -->
      <div v-if="species && progress.total === 0" class="zero-observation" :class="{ 'is-recorded': zeroRecorded }">
        <template v-if="zeroRecorded">
          <span role="status">✓ 0 {{ species.toLowerCase() }}s recorded</span>
        </template>
        <template v-else>
          <span>No {{ species.toLowerCase() }}s found?</span>
          <button type="button" class="survey-clue-button zero-record-button"
            :disabled="!interactive || !revealComplete || failed"
            @click="interactive && revealComplete && !failed && emit('zero', distance)">Record 0</button>
        </template>
      </div>
      <!-- The zero observation always takes priority. A non-empty photo
           may instead offer the parent-owned recorded-data shortcut. -->
      <slot v-else-if="species" name="recorded-data" />
    </div>
  </div>
</template>

<style scoped>
/* Keep guidance compact so the survey photo has more of the available space. */
.survey-panel-heading {
  width: 96%;
  margin-inline: auto;
}
.quadrat-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space--sm) var(--space--md);
  margin-bottom: var(--margin--sm);
}
.survey-panel-heading .quadrat-location {
  margin: 0;
  padding: var(--space--xs) var(--padding--md);
  border: var(--border--sm);
  border-radius: var(--radius--pill);
  background: var(--blue--soft, #d8eef3);
  color: var(--text);
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
  line-height: 1.3;
}
.survey-panel-heading p {
  margin: 0;
  line-height: 1.4;
  color: var(--text--muted);
}
.survey-progress-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space--sm) var(--space--md);
  width: 96%;
  margin: var(--margin--sm) auto 0;
}
.survey-progress-row .species-progress {
  margin: 0;
}
.survey-progress-row .species-progress.is-complete {
  color: var(--text);
  font-weight: var(--font-weight--bold);
}
.survey-progress-row .species-progress.is-complete > span:first-child {
  color: var(--text--success);
}
.survey-clue-button {
  padding: var(--padding--sm) var(--padding--md);
  border: var(--border--md);
  border-radius: var(--radius--sm);
  background: var(--bg--highlight);
  color: var(--text);
  box-shadow: var(--shadow--sm);
  font: inherit;
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
  cursor: pointer;
}
.survey-clue-button:hover,
.survey-clue-button:focus-visible {
  background: var(--bg--highlight--strong);
  outline: 2px solid var(--line--accent);
  outline-offset: 1px;
}
.survey-clue-note {
  color: var(--text--muted);
  font-size: var(--font-size--xs);
}

/* The panel sits beside the species picker, above the rock platform. */
.stage-panel {
  position: relative;
  display: block;
  grid-column: 2;
  grid-row: 1;
  width: 100%;
  margin: 0;
  border-radius: var(--radius--md);
}

.panel-close {
  position: static;
  display: inline-flex;
  align-items: center;
  gap: var(--space--xs);
  min-height: 30px;
  padding: var(--space--xs) var(--padding--sm);
  color: var(--text--muted);
  cursor: pointer;
  font: inherit;
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--semibold);
  line-height: 1.25;
  border: var(--border--sm);
  border-radius: var(--radius--pill);
  background: var(--bg--card);
  transition: color 0.2s ease, background 0.2s ease;
}
.panel-close span {
  font-size: 1.15rem;
  line-height: 1;
}
.panel-close:hover {
  color: var(--text);
  background: var(--bg--danger);
}
.panel-close:focus-visible {
  outline: 2px solid var(--line--accent);
  outline-offset: 2px;
}

/* the count pops each time it changes */
.species-progress-count {
  display: inline-block;
  animation: nl-count-pop 0.5s ease;
}

@keyframes nl-count-pop {
  0% {
    opacity: 0;
    transform: translateY(0) scale(0.5);
  }
  33% {
    opacity: 1;
    transform: translateY(-6px);
  }
  66% {
    transform: translateY(2px) scale(1);
  }
  100% {
    transform: translateY(0);
  }
}

.animal-stage-wrap {
  width: 96%;
  margin: var(--margin--sm) auto 0;
  background: black;
  border: var(--border--md);
  border-radius: var(--radius--sm);
  overflow: hidden;
  justify-self: center;
}

/* A one-time prompt uses the SAME instruction space before and after
   the first find, so the photo doesn't jump under the student's cursor.
   The ring highlights the search area without giving an animal away. */
.survey-panel-heading .quadrat-search-instruction {
  display: block;
  box-sizing: border-box;
  width: fit-content;
  max-width: 100%;
  margin: var(--space--xs) 0 0;
  padding: var(--padding--sm) var(--padding--md);
  border: var(--border-width--md) solid transparent;
  border-radius: var(--radius--sm);
  line-height: 1.35;
  font-weight: var(--font-weight--semibold);
}
.survey-panel-heading .quadrat-search-instruction.is-coaching {
  background: var(--yellow--soft, #fff0a8);
  border-color: var(--charcoal, #30332f);
  color: var(--text, #30332f);
  box-shadow: 0 2px 0 var(--charcoal, #30332f);
}
.animal-stage-wrap.is-search-coached {
  border-color: var(--yellow, #ffcc25);
  box-shadow: 0 0 0 4px var(--yellow--soft, #fff0a8);
  animation: quadrat-coach-pulse 2.6s ease-in-out infinite .65s;
}
@keyframes quadrat-coach-pulse {
  0%, 100% { box-shadow: 0 0 0 4px var(--yellow--soft, #fff0a8); }
  50% { box-shadow: 0 0 0 8px var(--yellow--soft, #fff0a8); }
}
@media (prefers-reduced-motion: reduce) {
  .animal-stage-wrap.is-search-coached { animation: none; }
}

/* =================================================================
    Animals scattered on a backdrop photo, spotlight-style: each is a
    transparent PNG positioned by left/top/width %, with a masked
    overlay behind it that tints on "found" (click).
================================================================= */

.animal-stage {
  position: relative;
  aspect-ratio: 1 / 1;
}

.animal-stage .stage-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  opacity: 0;
}

/* Prevent hidden animals appearing before the survey backdrop is ready. */
.animal-stage.is-ready .stage-bg {
  opacity: 1;
  transition: opacity 0.16s ease;
}

.animal-stage:not(.is-ready) .animal-hotspot {
  visibility: hidden;
  opacity: 0;
  pointer-events: none;
}

.animal-stage:not(.is-ready)::before {
  content: "Loading survey image…";
  position: absolute;
  inset: 0;
  z-index: 3;
  display: grid;
  place-items: center;
  background: var(--bg--card);
  color: var(--text--muted);
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
}

.animal-stage.has-load-error::before {
  content: "Photo could not load. Close it and try again.";
  background: var(--soft-orange);
  color: var(--text);
}

.animal-hotspot {
  position: absolute;
  padding: 0;
  border: none;
  background: none;
  line-height: 0;
  cursor: pointer;
}

.animal-hotspot img {
  position: static;
  display: block;
  width: 100%;
  height: auto;
  object-fit: contain;
  transition:
    transform 0.15s ease,
    filter 0.3s ease;
}

.animal-hotspot:hover:not(.found) img {
  transform: scale(1.08);
  filter: drop-shadow(1px 0 0 white) drop-shadow(-1px 0 0 white)
    drop-shadow(0 1px 0 white) drop-shadow(0 -1px 0 white);
}

.animal-hotspot:focus-visible {
  outline: 3px solid var(--line--highlight);
  outline-offset: 4px;
  border-radius: 6px;
}

.animal-overlay {
  position: absolute;
  inset: -5%;
  mask-size: contain;
  -webkit-mask-size: contain;
  mask-repeat: no-repeat;
  -webkit-mask-repeat: no-repeat;
  mask-position: center;
  -webkit-mask-position: center;
  mix-blend-mode: color;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.3s ease;
}

.animal-hotspot.found .animal-overlay {
  opacity: 1;
}

/* "Find all" hint: points out where a not-yet-found animal is without
    marking it found — the pulse stops as soon as the student actually
    clicks it (the .found tint takes over at that point instead). */
.animal-hotspot.highlighted:not(.found) img {
  animation: nl-highlight-pulse 1.2s ease-in-out infinite;
}

@keyframes nl-highlight-pulse {
  0%,
  100% {
    filter: drop-shadow(0 0 0 var(--yellow));
  }
  50% {
    filter: drop-shadow(0 0 10px var(--yellow))
      drop-shadow(0 0 10px var(--yellow));
  }
}

/* Every animal that isn't the currently-selected species (or none
    selected yet): visible for context, but not clickable. */
.animal-hotspot.is-inactive {
  pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
  .animal-hotspot.highlighted:not(.found) img {
    animation: none;
    filter: drop-shadow(0 0 8px var(--yellow));
  }

  .species-progress-count {
    animation: none;
  }
}

.pdf-export .stage-panel {
  display: none;
}

@media (max-width: 900px) {
  .survey-panel-heading,
  .survey-progress-row { width: 100%; }
  .stage-panel {
    grid-column: 1;
    grid-row: 2;
  }

  .animal-stage-wrap {
    width: 100%;
    margin-top: var(--margin--sm);
  }
}
/* Trial 4: a single, concise instruction + count above the photo. */
.quadrat-task-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space--xs) var(--space--md);
  margin-top: var(--margin--sm);
}
.survey-panel-heading .quadrat-task-text {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  font-weight: var(--font-weight--semibold);
  line-height: 1.3;
  color: var(--text, #30332f);
  font-size: var(--font-size--base);
}
.quadrat-task-copy { flex: 1 1 220px; min-width: 0; }
.quadrat-task-tools { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: var(--space--sm) var(--space--sm); max-width: 100%; }
.survey-panel-heading .survey-clue-note { margin-top: var(--space--xs); font-size: var(--font-size--xs); color: var(--text--muted); }
.quadrat-task-tools .survey-clue-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space--xs);
  min-height: 32px;
  padding: var(--space--xs) var(--padding--sm);
  background: var(--blue--soft, #d8eef3);
  white-space: nowrap;
}
.quadrat-task-tools .survey-clue-button:hover,
.quadrat-task-tools .survey-clue-button:focus-visible { background: #b7e5ef; }
.quadrat-task-row { min-height: 34px; }
.quadrat-count {
  display: inline-flex;
  align-items: baseline;
  gap: var(--space--xs);
  flex: 0 0 auto;
  padding: var(--space--xs) var(--padding--sm);
  border: var(--border-width--sm) solid var(--charcoal, #30332f);
  border-radius: var(--radius--pill);
  background: var(--paper, #fffdfa);
  font-size: var(--font-size--sm);
  color: var(--text, #30332f);
  font-weight: var(--font-weight--semibold);
  white-space: nowrap;
}
.quadrat-count strong { font-size: var(--font-size--base); }
.quadrat-count.is-complete { background: var(--green--soft, #d9f4ea); }
.stage-panel { scroll-margin-top: 16px; }
.stage-panel:focus { outline: none; }
.stage-panel:focus-visible { outline: 2px solid var(--purple, #754bff); outline-offset: 3px; }
@media (max-width: 480px) {
  .quadrat-task-row { justify-content: flex-start; }
  .quadrat-task-tools { justify-content: flex-start; }
}
/* The instruction is text, never a pill button. The non-layout-changing
   highlight persists during the first search, then quietly settles. */
.survey-panel-heading .quadrat-task-arrival {
  position: relative;
  width: fit-content;
  max-width: 100%;
  isolation: isolate;
}
.survey-panel-heading .quadrat-task-arrival.is-task-coached::before {
  content: "";
  position: absolute;
  inset: -3px -5px;
  z-index: -1;
  border-radius: 5px;
  background: var(--yellow--soft, #fff0a8);
  opacity: .5;
  pointer-events: none;
  animation: quadrat-task-breathe 2.6s ease-in-out infinite .45s;
}
@keyframes quadrat-task-breathe {
  0%, 100% { opacity: .35; }
  50% { opacity: .95; }
}
/* When a clue is available, do not compete with its actual button or
   the highlighted animal. Keep a calm border/task tint until the first find. */
.animal-stage-wrap.is-search-coached.is-search-quiet { animation: none; }
.survey-panel-heading .quadrat-task-arrival.is-task-quiet::before { animation: none; opacity: .45; }
@media (prefers-reduced-motion: reduce) {
  .survey-panel-heading .quadrat-task-arrival.is-task-coached::before { animation: none; opacity: .65; }
}

/* Trial 10: preserve the photo's footprint while changing quadrats.
   The square stage is always in flow; only its contents reveal.
   Keep the largest heading height seen during this open-photo session
   so a disappearing clue does not collapse the map/tally upwards. */
.survey-panel-heading {
  min-height: var(--quadrat-heading-min-height, 0px);
  box-sizing: border-box;
}
.animal-stage.is-ready .stage-bg { transition: none; }
/* Trial 11: open the close-up from the chosen point on the number line.
   Only the absolute-positioned photo contents animate. The frame, heading,
   map and graph stay in normal flow, and the photo/hotspots never misalign. */
.animal-stage { background: var(--paper, #fffdfa); }
.quadrat-photo-content {
  position: absolute;
  inset: 0;
}
.animal-stage.is-ready .quadrat-photo-content {
  animation: quadrat-open-from-distance .52s ease-in-out both;
}
@keyframes quadrat-open-from-distance {
  0% { clip-path: circle(10% at var(--quadrat-reveal-x, 50%) 100%); opacity: .45; }
  60% { opacity: 1; }
  100% { clip-path: circle(150% at var(--quadrat-reveal-x, 50%) 100%); opacity: 1; }
}
.animal-hotspot:disabled { opacity: 1; cursor: default; }
.quadrat-travel-overlay {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: grid;
  place-items: center;
  pointer-events: none;
  background: rgba(30, 32, 28, .14);
  animation: quadrat-travel-arrive .2s ease-out both;
}
.quadrat-travel-overlay span {
  padding: var(--padding--sm) var(--padding--md);
  border-radius: var(--radius--pill);
  background: rgba(255, 253, 248, .96);
  border: var(--border-width--sm) solid var(--charcoal, #30332f);
  color: var(--text, #30332f);
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--semibold);
}
@keyframes quadrat-travel-arrive { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  .animal-stage.is-ready .quadrat-photo-content, .quadrat-travel-overlay { animation: none; }
}

.quadrat-measured-photo { position:relative; width:96%; margin:0 auto; padding-right:var(--padding--lg); box-sizing:border-box; }
.quadrat-measured-photo .animal-stage-wrap { width:100%; margin-top:0; }
.quadrat-dimension-top { width:100%; margin:var(--space--xs) auto var(--space--xs); display:flex; align-items:center; gap:var(--space--sm); color:var(--text); font-size: var(--font-size--xs); font-weight: var(--font-weight--bold); }
.quadrat-dimension-top::before,.quadrat-dimension-top::after { content:""; height:6px; border-top: var(--border-width--sm) solid currentColor; flex:1; }
.quadrat-dimension-top::before { border-left: var(--border-width--sm) solid currentColor; }.quadrat-dimension-top::after { border-right: var(--border-width--sm) solid currentColor; }
.animal-stage-wrap { position:relative; }
.quadrat-dimension-side { position:absolute; right:0; top:22px; bottom:0; display:flex; align-items:center; justify-content:center; gap:var(--space--xs); writing-mode:vertical-rl; font-size: var(--font-size--xs); font-weight: var(--font-weight--bold); color:var(--text); pointer-events:none; white-space:nowrap; }
.quadrat-dimension-side::before,.quadrat-dimension-side::after { content:""; flex:1; width:5px; border-right: var(--border-width--sm) solid currentColor; }
.quadrat-dimension-side::before {border-top: var(--border-width--sm) solid currentColor;} .quadrat-dimension-side::after {border-bottom: var(--border-width--sm) solid currentColor;}
@media(max-width:900px){.quadrat-measured-photo{width:100%;}}
/* The zero observation follows the photograph, in the natural reading order. */
.zero-observation {
  box-sizing: border-box;
  width: 96%;
  margin: var(--margin--sm) auto 0;
  padding: var(--padding--sm) var(--padding--md);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--space--sm) var(--space--lg);
  min-height: 52px;
  background: #f5f8f5;
  border: var(--border-width--sm) solid #b8c8c0;
  border-radius: var(--radius--sm);
  color: var(--text, #30332f);
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--semibold);
}
.zero-observation .zero-record-button {
  border-color: #2c6b56;
  background: var(--green--soft, #d4f2e7);
  min-height: 38px;
  padding: var(--padding--sm) var(--padding--lg);
  font-size: var(--font-size--sm);
  white-space: nowrap;
}
.zero-observation .zero-record-button:hover:not(:disabled),
.zero-observation .zero-record-button:focus-visible:not(:disabled) {
  background: #b7e5cf;
  outline: 2px solid #2c6b56;
  outline-offset: 2px;
}
.zero-observation .zero-record-button:disabled { opacity: .5; cursor: default; }
.zero-observation.is-recorded { background: #e7f5ed; color: #285c44; }
@media (max-width: 900px) { .zero-observation { width: 100%; } }
</style>
