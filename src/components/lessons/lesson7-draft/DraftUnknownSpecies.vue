<script setup>
import Card from "@/components/ui/Card.vue";
import Callout from "@/components/ui/Callout.vue";
/*
  Mission 4 finale: sonar -> tracking -> observe -> capture -> drawing.
    sonar     pick one of five contacts; an animal is chosen (once - it
              stays assigned through reloads and resets)
    tracking  a short lock-on
    observe   the animal's gif plays for a few seconds; capture it before
              it swims away, or go back to the sonar for another animal
    capture   "writing the frame..."
    drawing   the video feed fails; students use one saved frame to draw

    <UnknownSpecies :m5="state.mission5" @find-another="..." />

  m5 is the saved mission-5 state (reactive); this component updates it.
*/
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import {
  MISSION5_OBSERVE_SECONDS,
  gifSrc,
  mission5SpeciesPool,
  staticSrc,
} from "./draftExpedition.js";

const props = defineProps({
  m5: { type: Object, required: true },
});
const emit = defineEmits(["find-another"]);

const SONAR_PING_MS = 1600;
const SWIM_AWAY_SECONDS = 1; // --swim-away-duration in the styles below
const TRACKING_MS = 1150;
const CAPTURE_MS = 900;

const species = computed(
  () => mission5SpeciesPool.find((s) => s.id === props.m5.speciesId) ?? null,
);

/* ---------- sonar: send a sound pulse, then choose an echo ---------- */

const CONTACTS = ["A", "B", "C", "D", "E"];
const SAFE_POSITIONS = [
  [26, 28], [43, 20], [67, 27], [77, 43], [73, 67],
  [55, 77], [34, 74], [22, 55], [40, 42], [62, 52],
];
const positions = ref([
  [28, 37], [69, 26], [76, 67], [41, 76], [55, 49],
]);
const sonarActive = ref(false);
const sonarPinged = ref(false);
const sonarPingInProgress = ref(false);
let sonarPingTimer = null;

function resetSonar() {
  clearTimeout(sonarPingTimer);
  sonarPingTimer = null;
  sonarActive.value = false;
  sonarPinged.value = false;
  sonarPingInProgress.value = false;
}

async function sendPing() {
  if (props.m5.phase !== "sonar" || sonarPingInProgress.value) return;
  resetSonar();
  sonarPingInProgress.value = true;
  await nextTick();
  if (props.m5.phase !== "sonar") return;
  sonarActive.value = true;
  sonarPingTimer = setTimeout(() => {
    sonarActive.value = false;
    sonarPingInProgress.value = false;
    sonarPinged.value = true;
    sonarPingTimer = null;
  }, SONAR_PING_MS);
}

function randomiseContacts() {
  const shuffled = [...SAFE_POSITIONS].sort(() => Math.random() - 0.5);
  positions.value = CONTACTS.map((_, i) => shuffled[i]);
  resetSonar();
}

/* ---------- choosing the animal ---------- */

function chooseSpeciesOnce() {
  if (species.value) return;
  // avoid animals already watched swimming away, unless none are left
  let candidates = mission5SpeciesPool.filter(
    (s) => !props.m5.skippedSpeciesIds.includes(s.id),
  );
  if (!candidates.length) {
    props.m5.skippedSpeciesIds = [];
    candidates = mission5SpeciesPool;
  }
  props.m5.speciesId =
    candidates[Math.floor(Math.random() * candidates.length)].id;
  props.m5.optionIds = [];
}

let trackingTimer = null;
function selectContact(contactId) {
  if (props.m5.phase !== "sonar" || !sonarPinged.value) return;
  chooseSpeciesOnce();
  props.m5.contactId = contactId;
  props.m5.observeEnded = false;
  props.m5.phase = "tracking";
  randomiseContacts();
  trackingTimer = setTimeout(() => {
    if (props.m5.phase === "tracking" && props.m5.contactId === contactId)
      props.m5.phase = "observe";
  }, TRACKING_MS);
}

/* ---------- observation window ---------- */

const liveGif = ref("");
const swimming = ref(false);
let observeTimer = null;
let swimTimer = null;

function clearTimers() {
  clearTimeout(observeTimer);
  clearTimeout(swimTimer);
  observeTimer = null;
  swimTimer = null;
  swimming.value = false;
}

// restart the gif from its first frame and start the observation window
function startObservation() {
  clearTimers();
  if (!species.value) return;
  liveGif.value = gifSrc(species.value) + "?t=" + Date.now();
  observeTimer = setTimeout(endObservation, MISSION5_OBSERVE_SECONDS * 1000);
}

function endObservation() {
  observeTimer = null;
  if (props.m5.phase !== "observe") return;
  props.m5.observeEnded = true;
  swimming.value = true;
  swimTimer = setTimeout(() => {
    swimTimer = null;
    swimming.value = false;
  }, SWIM_AWAY_SECONDS * 1000);
}

watch(
  () => [props.m5.phase, props.m5.speciesId],
  ([phase]) => {
    if (phase !== "observe") {
      clearTimers();
      return;
    }
    if (!props.m5.observeEnded && observeTimer === null) startObservation();
  },
  { immediate: true },
);

const lost = computed(() => props.m5.observeEnded && !swimming.value);

function findAnother() {
  if (props.m5.phase !== "observe") return;
  clearTimers();
  if (props.m5.speciesId && !props.m5.skippedSpeciesIds.includes(props.m5.speciesId))
    props.m5.skippedSpeciesIds.push(props.m5.speciesId);
  Object.assign(props.m5, {
    speciesId: "",
    optionIds: [],
    contactId: "",
    observeEnded: false,
    phase: "sonar",
  });
  resetSonar();
  emit("find-another");
}

/* ---------- capture -> drawing ---------- */

const drawingCheck = ref(null);
let captureTimer = null;

function takePhoto() {
  if (props.m5.phase !== "observe" || props.m5.observeEnded) return;
  clearTimers();
  props.m5.phase = "capture";
  props.m5.drawingFinished = false;
  captureTimer = setTimeout(async () => {
    if (props.m5.phase !== "capture") return;
    props.m5.phase = "drawing";
    await nextTick();
    drawingCheck.value?.focus({ preventScroll: true });
  }, CAPTURE_MS);
}

watch(
  () => props.m5.phase,
  (phase) => {
    if (phase !== "sonar") resetSonar();
  },
);

onBeforeUnmount(() => {
  clearTimers();
  resetSonar();
  clearTimeout(trackingTimer);
  clearTimeout(captureTimer);
});

defineExpose({ clearTimers, resetSonar });
</script>

<template>
  <!-- Click SEND PING first. A pulse travels out and returns before
       the detected contacts can be selected. -->
  <div v-if="m5.phase === 'sonar'" class="m5-phase">
    <Card class="m5-panel">
      <Callout class="m5-status-strip surface--light">
        <span><span class="m5-status-light"></span>Sonar online</span>
        <span>{{ sonarPinged ? 'Echoes found' : 'Ready to scan' }}</span>
      </Callout>
      <div class="sonar-layout">
        <div
          class="sonar-radar"
          :class="{ 'sonar-active': sonarActive, 'sonar-echo-ready': sonarPinged }"
          aria-label="Sonar display. Send a ping to reveal signals."
        >
          <span class="sonar-crosshair-x" aria-hidden="true"></span>
          <span class="sonar-crosshair-y" aria-hidden="true"></span>
          <span class="sonar-sweep" aria-hidden="true"></span>
          <span class="sonar-centre" aria-hidden="true"></span>
          <template v-if="sonarPingInProgress">
            <span class="sonar-ping-wave" aria-hidden="true"></span>
            <span class="sonar-echo-wave" aria-hidden="true"></span>
          </template>
          <button
            v-for="(contact, i) in (sonarPinged ? CONTACTS : [])"
            :key="contact"
            type="button"
            class="sonar-contact"
            :class="{ selected: m5.contactId === contact }"
            :style="{
              '--contact-x': positions[i][0] + '%',
              '--contact-y': positions[i][1] + '%',
            }"
            :aria-label="'Explore sonar signal ' + contact"
            @click="selectContact(contact)"
          ></button>
        </div>
        <Card
          tag="article"
          class="sonar-instructions surface--light"
          style="--ui-bg: var(--soft-blue)"
        >
          <h4>How does sonar work?</h4>
          <p>Sound travels out, bounces off an object, then comes back as an <strong>echo</strong>.</p>
          <div class="sonar-how" aria-label="Sound goes out and an echo returns">
            <span>1. Sound out</span>
            <span aria-hidden="true">→</span>
            <span>2. Echo back</span>
          </div>
          <button
            type="button"
            class="expedition-button sonar-ping-button"
            :disabled="sonarPingInProgress"
            @click="sendPing"
          >
            <span>{{ sonarPingInProgress ? 'LISTENING...' : sonarPinged ? 'SEND ANOTHER PING' : 'SEND SONAR PING' }}</span>
          </button>
          <p class="sonar-action-hint" aria-live="polite">
            {{ sonarPingInProgress ? 'Waiting for the echo...' : sonarPinged ? 'Echoes found! Pick a glowing dot.' : 'Send a ping to find something.' }}
          </p>
        </Card>
      </div>
    </Card>
  </div>

  <div v-else-if="m5.phase === 'tracking'" class="m5-phase">
    <Card class="m5-panel tracking-card">
      <div class="tracking-spinner" aria-hidden="true"></div>
      <h4>Signal found!</h4>
      <p>Opening the camera...</p>
    </Card>
  </div>

  <div v-else-if="m5.phase === 'observe'" class="m5-phase">
    <Card class="m5-panel">
      <Callout class="m5-status-strip surface--light">
        <span><span class="m5-status-light"></span>Live observation feed</span>
        <span>{{
          m5.contactId ? `Contact ${m5.contactId} acquired` : "Contact acquired"
        }}</span>
      </Callout>
      <div class="creature-console">
        <div class="creature-feed">
          <span class="live-badge">Live feed</span>
          <img
            :src="liveGif || null"
            :class="{ 'swim-away': swimming, gone: lost }"
            alt="Deep-sea organism selected for observation"
          />
        </div>
        <Card tag="article" v-if="!lost" class="camera-side-card">
          <h4>Creature spotted!</h4>
          <p>Take a photo before it swims away!</p>
          <button
            type="button"
            class="expedition-button capture-button"
            :disabled="m5.observeEnded"
            @click="takePhoto"
          >
            <span class="capture-button-content">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">
                <path d="M4 7h4l2-3h4l2 3h4v12H4z" />
                <circle cx="12" cy="13" r="3.5" />
              </svg>
              Take photo
            </span>
          </button>
        </Card>
        <Card tag="article" v-else class="camera-side-card">
          <h4>Too late!</h4>
          <p>The animal swam away. Try another signal.</p>
          <button
            type="button"
            class="expedition-button capture-button"
            @click="findAnother"
          >
            <span>Find another animal</span>
          </button>
        </Card>
      </div>
    </Card>
  </div>

  <div v-else-if="m5.phase === 'capture'" class="m5-phase">
    <Card class="m5-panel tracking-card">
      <div style="font-size: 4rem" aria-hidden="true">📷</div>
      <h4>Photo captured!</h4>
      <p>Opening your last photo...</p>
    </Card>
  </div>

  <div v-else-if="m5.phase === 'drawing'" class="m5-phase">
    <div class="drawing-mission-grid">
      <div class="creature-feed">
        <span class="image-captured-badge">Photo captured</span>
        <img
          :src="species ? staticSrc(species) : null"
          alt="Static image of the deep-sea organism for scientific drawing"
        />
      </div>
      <Card tag="article" class="drawing-instructions-card surface--light">
        <div class="record-steps" aria-label="Photo and drawing steps">
          <span class="record-step-done">✓ Photo taken</span>
          <span class="record-step-current">2. Draw it!</span>
        </div>
        <h4>Now draw the animal</h4>
        <p>Use the captured photo to make a simple drawing on your worksheet.</p>
        <p><strong>Focus on key features, not artistic detail.</strong></p>
        <details class="draft-deep-help">
          <summary>Need help? Use these 3 steps.</summary>
          <ol>
            <li>Start with the main body shape.</li>
            <li>Add two features you notice.</li>
            <li>Label the features clearly.</li>
          </ol>
        </details>
        <label class="drawing-finish-check">
          <input
            ref="drawingCheck"
            v-model="m5.drawingFinished"
            type="checkbox"
          />
          <span>I've finished my drawing.</span>
        </label>
      </Card>
    </div>
  </div>
</template>

<style scoped>
/* Lesson 7 (Expedition Log). Colours come from the "dark" theme in
   src/styles/themes.css (--exp-* variables). */

/* ---------- Mission 5: unknown-species finale ---------- */

.m5-phase[hidden] {
  display: none !important;
}

/* Use the stage width, not the whole browser width, for narrow consoles. */
.m5-phase {
  container-type: inline-size;
}

.m5-panel {
  --ui-bg: var(--mission-bg-alt);
  --ui-border-color: var(--mission-border);
  --ui-border-width: var(--border-width--lg);
  --ui-radius: var(--radius--md);
  --ui-shadow: 0 var(--shadow--size--md) 0 var(--mission-shadow);
  --ui-padding: var(--padding--lg);
  --ui-margin: var(--margin--lg) 0 0;
}

.m5-status-strip {
  --ui-bg: var(--soft-blue);
  --ui-border-color: var(--line);
  --ui-border-width: var(--border-width--md);
  --ui-radius: var(--radius--sm);
  --ui-shadow: none;
  --ui-padding: var(--padding--md);
  --ui-margin: 0 0 var(--margin--lg);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space--md);
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--extrabold);
  letter-spacing: var(--letter-spacing--sm);
  text-transform: uppercase;
}

.m5-status-light {
  display: inline-block;
  width: 10px;
  height: 10px;
  margin-right: var(--margin--sm);
  border-radius: var(--radius--round);
  background: var(--bg--success--strong);
  box-shadow: 0 0 0 4px rgba(0, 199, 122, 0.14);
  vertical-align: -1px;
}

.sonar-layout {
  display: grid;
  grid-template-columns: minmax(350px, 1.15fr) minmax(230px, 0.85fr);
  gap: var(--space--lg);
  align-items: center;
}

.sonar-radar {
  position: relative;
  width: min(520px, 100%);
  aspect-ratio: 1;
  margin: 0 auto;
  overflow: hidden;
  border: var(--border-width--xl) solid var(--exp-cyan);
  border-radius: var(--radius--round);
  background:
    linear-gradient(rgba(57, 211, 255, 0.08) 1px, transparent 1px),
    linear-gradient(90deg, rgba(57, 211, 255, 0.08) 1px, transparent 1px),
    radial-gradient(circle, rgba(57, 211, 255, 0.14) 0 2px, transparent 3px),
    radial-gradient(circle at center, #073f52 0%, #04273a 48%, #021421 100%);
  background-size:
    36px 36px,
    36px 36px,
    100% 100%,
    100% 100%;
  box-shadow:
    inset 0 0 40px rgba(57, 211, 255, 0.2),
    0 0 0 5px rgba(57, 211, 255, 0.08);
}

.sonar-radar::before,
.sonar-radar::after {
  content: "";
  position: absolute;
  inset: 16.66%;
  border: var(--border-width--sm) solid rgba(117, 221, 232, 0.38);
  border-radius: var(--radius--round);
  pointer-events: none;
}

.sonar-radar::after {
  inset: 33.33%;
}

.sonar-crosshair-x,
.sonar-crosshair-y {
  position: absolute;
  z-index: 1;
  background: rgba(117, 221, 232, 0.26);
  pointer-events: none;
}

.sonar-crosshair-x {
  left: 0;
  right: 0;
  top: 50%;
  height: 1px;
}

.sonar-crosshair-y {
  top: 0;
  bottom: 0;
  left: 50%;
  width: 1px;
}

.sonar-sweep {
  position: absolute;
  inset: 0;
  z-index: 2;
  border-radius: var(--radius--round);
  background: conic-gradient(
    from 0deg,
    transparent 0deg 314deg,
    rgba(69, 244, 211, 0.03) 318deg,
    rgba(69, 244, 211, 0.36) 352deg,
    rgba(117, 221, 232, 0.75) 359deg,
    transparent 360deg
  );
  animation: sonar-sweep 3.4s linear infinite;
  pointer-events: none;
}

.sonar-centre {
  position: absolute;
  left: 50%;
  top: 50%;
  z-index: 3;
  width: 10px;
  height: 10px;
  translate: -50% -50%;
  border-radius: var(--radius--round);
  background: var(--exp-cyan);
  box-shadow: 0 0 16px var(--exp-cyan);
  pointer-events: none;
}

.sonar-contact {
  position: absolute;
  left: var(--contact-x);
  top: var(--contact-y);
  z-index: 5;
  width: 28px;
  height: 28px;
  translate: -50% -50%;
  padding: 0;
  border: 0;
  border-radius: var(--radius--round);
  background: transparent;
  cursor: pointer;
}

.sonar-contact::before {
  content: "";
  position: absolute;
  inset: 8px;
  border-radius: var(--radius--round);
  background: var(--soft-yellow);
  box-shadow:
    0 0 8px var(--yellow),
    0 0 18px rgba(255, 205, 29, 0.85);
  animation: sonar-contact-pulse 1.7s ease-in-out infinite;
  animation-delay: var(--contact-delay, 0s);
}

.sonar-contact::after {
  content: "";
  position: absolute;
  inset: 2px;
  border: var(--border-width--sm) solid rgba(255, 240, 168, 0.5);
  border-radius: var(--radius--round);
  animation: sonar-ring-pulse 1.7s ease-out infinite;
  animation-delay: var(--contact-delay, 0s);
}

.sonar-contact:hover::before,
.sonar-contact:focus-visible::before {
  inset: 5px;
  background: white;
}

.sonar-instructions {
  --ui-border-color: var(--line);
  --ui-border-width: var(--border-width--lg);
  --ui-radius: var(--radius--md);
  --ui-shadow: none;
  --ui-padding: var(--padding--lg);
  --ui-margin: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.sonar-instructions :deep(h4) {
  margin: 0 0 var(--margin--sm);
  font-size: 1.15rem;
}

.sonar-instructions :deep(p) {
  margin: 0 0 var(--margin--md);
  color: var(--text);
  line-height: 1.55;
}

.sonar-legend {
  display: grid;
  gap: var(--space--sm);
  margin-top: var(--margin--sm);
  padding-top: var(--padding--md);
  border-top: var(--border-width--md) dashed rgba(48, 51, 47, 0.26);
  color: var(--text);
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
}

/* Sonar sweep + contact reveal */
.sonar-sweep,
.sonar-contact::before,
.sonar-contact::after {
  animation: none;
}

.sonar-contact::before,
.sonar-contact::after {
  opacity: 0;
}

/* Restarted together by JS so contacts stay synchronised with the sweep */
.sonar-radar.sonar-active .sonar-sweep {
  animation: sonar-sweep 5s linear infinite;
}

.sonar-radar.sonar-active .sonar-contact::before {
  animation: sonar-contact-hit 5s linear infinite;
  animation-delay: var(--contact-reveal-delay, 0s);
}

.sonar-radar.sonar-active .sonar-contact::after {
  animation: sonar-ring-hit 5s linear infinite;
  animation-delay: var(--contact-reveal-delay, 0s);
}

.tracking-card {
  min-height: 420px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: var(--space--lg);
  text-align: center;
  background:
    radial-gradient(
      circle at center,
      rgba(57, 211, 255, 0.16),
      transparent 14rem
    ),
    #031827;
  color: var(--text--on-accent);
}

.tracking-spinner {
  width: 92px;
  height: 92px;
  border: var(--border-width--xl--bold) solid rgba(117, 221, 232, 0.16);
  border-top-color: var(--exp-cyan);
  border-radius: var(--radius--round);
  animation: mission5-spin 0.85s linear infinite;
}

.tracking-card :deep(h4),
.tracking-card :deep(p) {
  margin: 0;
}

.tracking-card :deep(p) {
  color: var(--exp-muted);
}

.creature-console {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(240px, 0.75fr);
  gap: var(--space--lg);
  align-items: stretch;
}

.creature-feed {
  position: relative;
  min-height: 390px;
  display: grid;
  place-items: center;
  overflow: hidden;
  border: var(--border-width--xl) solid var(--exp-cyan);
  border-radius: var(--radius--md);
  background:
    radial-gradient(
      circle at 50% 36%,
      rgba(57, 211, 255, 0.18),
      transparent 12rem
    ),
    linear-gradient(180deg, #082d48, #020b14);
  box-shadow: inset 0 0 38px rgba(0, 0, 0, 0.38);
}

.creature-feed::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: repeating-linear-gradient(
    180deg,
    transparent 0 5px,
    rgba(255, 255, 255, 0.025) 6px
  );
}

.creature-feed :deep(img) {
  --swim-away-duration: 1s;

  position: relative;
  z-index: 1;
  display: block;
  width: 100%;
  height: 390px;
  object-fit: contain;
  padding: var(--padding--lg);
  filter: saturate(0.92) contrast(1.04);
  animation: creature-feed-in 0.55s ease-out;
}

.live-badge,
.image-captured-badge {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 3;
  padding: var(--padding--sm) var(--padding--md);
  border: var(--border-width--md) solid white;
  border-radius: var(--radius--pill);
  background: rgba(0, 199, 122, 0.88);
  color: var(--text--on-accent);
  font-size: var(--font-size--xs);
  font-weight: var(--font-weight--black);
  letter-spacing: var(--letter-spacing--sm);
  text-transform: uppercase;
}

.image-captured-badge {
  background: rgba(255, 109, 58, 0.94);
}

.camera-side-card {
  --ui-bg: var(--mission-bg-alt);
  --ui-border-color: var(--mission-border);
  --ui-border-width: var(--border-width--lg);
  --ui-radius: var(--radius--md);
  --ui-shadow: none;
  --ui-padding: var(--padding--xl);
  --ui-margin: 0;
  --ui-color: var(--mission-text);
  display: flex;
  flex-direction: column;
  justify-content: center;
}

/* Observation GIF swims off to the left when the 10 second window ends */
.creature-feed img.swim-away {
  animation: creature-swim-away var(--swim-away-duration) ease-in forwards;
}

.creature-feed img.gone {
  visibility: hidden;
}

.camera-side-card :deep(h4) {
  margin: 0 0 var(--margin--sm);
  font-size: var(--font-size--lg);
}

.camera-side-card :deep(p) {
  margin: 0 0 var(--margin--lg);
  color: var(--mission-muted);
  line-height: 1.55;
}

.capture-button {
  width: 100%;
  --background-colour: var(--bg--success--strong);
  color: var(--text--on-accent) !important;
  font-size: var(--font-size--base);
}

.capture-button-content {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space--md);
  width: 100%;
  white-space: nowrap;
}

.capture-button-content svg {
  display: block;
  flex: none;
}

.drawing-mission-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.18fr) minmax(260px, 0.82fr);
  gap: var(--space--lg);
  align-items: stretch;
}

.drawing-instructions-card {
  --ui-bg: var(--bg--highlight);
  --ui-border-color: var(--line);
  --ui-border-width: var(--border-width--lg);
  --ui-radius: var(--radius--md);
  --ui-shadow: none;
  --ui-padding: var(--padding--xl);
  --ui-margin: 0;
}

.drawing-instructions-card :deep(h4) {
  margin: 0 0 var(--margin--sm);
  font-size: var(--font-size--lg);
}

.drawing-instructions-card :deep(p) {
  margin: 0 0 var(--margin--md);
  color: var(--text);
  line-height: 1.55;
}

.drawing-finish-check {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: var(--space--md);
  align-items: center;
  margin-top: var(--margin--lg);
  padding: var(--padding--md) var(--padding--lg);
  border: var(--border-width--md) solid var(--mission-border);
  border-radius: var(--radius--sm);
  background: var(--mission-bg-alt);
  color: var(--mission-text);
  font-weight: var(--font-weight--bold);
  cursor: pointer;
}
@media (max-width: 1280px) {
  .creature-feed :deep(img) {
    height: 330px;
  }
}

@media (max-width: 1280px) and (min-width: 1100px) {
  .sonar-layout {
    grid-template-columns: 1fr;
  }
}

/* A visible outward pulse and returning echo appear when SEND SONAR PING is pressed. */
.sonar-ping-wave,
.sonar-echo-wave {
  position: absolute;
  z-index: 4;
  inset: 16%;
  border: var(--border-width--lg) solid var(--exp-cyan);
  border-radius: var(--radius--round);
  pointer-events: none;
}

.sonar-ping-wave {
  animation: sonar-ping-out 1.6s ease-out forwards;
}

.sonar-echo-wave {
  border-color: var(--soft-yellow);
  border-style: dashed;
  animation: sonar-echo-in 1.6s ease-in forwards;
}

@keyframes sonar-ping-out {
  0% { transform: scale(0.04); opacity: 0.95; }
  65% { opacity: 0.7; }
  100% { transform: scale(1.44); opacity: 0; }
}

@keyframes sonar-echo-in {
  0%, 42% { transform: scale(1.4); opacity: 0; }
  64% { opacity: 0.85; }
  100% { transform: scale(0.05); opacity: 0; }
}

/* One full sweep follows each ping. */
.sonar-radar.sonar-active .sonar-sweep {
  animation: sonar-sweep 1.6s linear 1;
}

/* After the echo, show the detected contacts without another long wait. */
.sonar-radar.sonar-echo-ready .sonar-contact::before {
  opacity: 1;
  animation: sonar-contact-pulse 1.7s ease-in-out infinite;
}
.sonar-radar.sonar-echo-ready .sonar-contact::after {
  opacity: 1;
  animation: sonar-ring-pulse 1.7s ease-out infinite;
}

.sonar-how {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space--sm);
  align-items: center;
  margin: var(--space--xs) 0 var(--margin--lg);
  font-size: var(--font-size--xs);
  font-weight: var(--font-weight--extrabold);
}

.sonar-how span:first-child,
.sonar-how span:last-child {
  padding: var(--padding--sm);
  border: var(--border--md);
  border-radius: var(--radius--sm);
  background: white;
}

.sonar-ping-button {
  width: 100%;
  min-width: 0;
  font-size: var(--font-size--sm);
}

.sonar-action-hint {
  margin: var(--margin--md) 0 0 !important;
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
}

.record-steps {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space--sm);
  margin-bottom: var(--margin--md);
  font-size: var(--font-size--xs);
  font-weight: var(--font-weight--extrabold);
}

.record-steps span {
  padding: var(--padding--sm);
  border: var(--border--md);
  border-radius: var(--radius--sm);
}

.record-step-done { background: #def6e9; }
.record-step-current { background: white; }

@container (max-width: 700px) {
  .sonar-layout,
  .creature-console,
  .drawing-mission-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .sonar-radar { width: min(360px, 100%); }
  .creature-feed { min-height: 280px; }
  .creature-feed :deep(img) { height: 280px; }
}

@media (prefers-reduced-motion: reduce) {
  .sonar-ping-wave,
  .sonar-echo-wave,
  .sonar-radar.sonar-echo-ready .sonar-contact::before,
  .sonar-radar.sonar-echo-ready .sonar-contact::after {
    animation: none;
  }
}

.draft-deep-help { margin: var(--margin--md) 0; padding: var(--padding--md); border: var(--border-width--md) solid #77b9c6; border-radius: var(--radius--sm); background: #f2fbff; color: #153645; }
.draft-deep-help summary { cursor: pointer; font-weight: 750; }
.draft-deep-help ol { margin: var(--margin--md) 0 0; padding-left: var(--padding--xl); }
</style>
