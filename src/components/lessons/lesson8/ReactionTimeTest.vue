<script setup>
/*
  Lesson 8: the reaction time fair test.

  Press the button, wait for the traffic light to turn green, then press it
  again as fast as possible. The time between green and the press is
  recorded in milliseconds. One practice go comes first (not recorded), then
  each condition in reactionTime.js (both eyes open, left eye only, right eye
  only) is tested TESTS times in order.

    <ReactionTimeTest name="reaction-time-test" @change="results = $event" />

  - Pressing before green ("too soon") or within FASTEST_REAL ms of it (a
    guess) doesn't count: the same test is tried again.
  - After each test the light shows yellow for COOLDOWN ms.
  - The button responds on press (pointerdown), not release, and to Space /
    Enter.

  @change gets the results ({ both: [ms...], left: [...], right: [...] })
  whenever they change, including straight after a restore.
  Complete once every condition has all its tests. The results (and whether
  the practice is done) are saved through <Activity :state>.
*/
import { computed, onBeforeUnmount, ref, watch } from "vue";
import Activity from "@/components/activities/Activity.vue";
import Card from "@/components/ui/Card.vue";
import { CONDITIONS, TESTS, average, emptyResults } from "./reactionTime.js";

const emit = defineEmits(["change"]);

const MIN_DELAY = 1500; // shortest wait before green (ms)
const MAX_DELAY = 8000; // longest wait before green
const AVERAGE_EXTRA = 2000; // typical random time added to the shortest wait
const FASTEST_REAL = 100; // anything quicker than this is a guess
const COOLDOWN = 1500; // how long yellow shows

/* ---------- saved ---------- */
const results = ref(emptyResults());
const practised = ref(false);
const state = { results, practised };

/* ---------- not saved ---------- */
// ready -> waiting (red) -> go (green) -> cooldown (yellow) -> ready ...
const phase = ref("ready");
const message = ref("");
const pressed = ref(false);
let timer = null;
let frame = 0;
let popTimer = null;
let greenAt = 0;
let afterMessage = ""; // shown once the cooldown ends

// the condition being tested (undefined once all are done)
const current = computed(() =>
  CONDITIONS.find((c) => (results.value[c.key]?.length ?? 0) < TESTS),
);
const complete = computed(() => !current.value);
const practice = computed(() => !practised.value && !complete.value);

const light = computed(() => {
  if (phase.value === "go") return "green";
  if (phase.value === "cooldown") return "yellow";
  return "red";
});

const buttonText = computed(() => {
  if (complete.value) return "Start over";
  if (phase.value === "waiting" || phase.value === "cooldown") return "Wait";
  if (phase.value === "go") return "Go";
  return practice.value ? "Practice" : "Start";
});

const stage = computed(() => {
  if (complete.value)
    return {
      title: "Experiment complete!",
      text: "Compare your three averages.",
    };
  if (practice.value)
    return {
      title: "Practice round",
      text: "Have one go. This will not be recorded.",
    };
  const c = current.value;
  const n = CONDITIONS.indexOf(c) + 1;
  const oneLine = c.title.includes("\n");
  return {
    condition: c,
    oneLine,
    title: `Condition ${n} of ${CONDITIONS.length}:${oneLine ? " " : "\n"}${c.title}`,
    text: c.how ? `${c.how} Then press Start.` : "Then press Start.",
  };
});

// table rows: the conditions started so far (none during the practice)
const rows = computed(() => {
  if (complete.value) return CONDITIONS;
  if (practice.value) return [];
  return CONDITIONS.slice(0, CONDITIONS.indexOf(current.value) + 1);
});

// Unpredictable wait: having waited longer gives almost no clue that green is next
function randomDelay() {
  let delay;
  do {
    delay = MIN_DELAY - AVERAGE_EXTRA * Math.log(1 - Math.random());
  } while (delay > MAX_DELAY);
  return delay;
}

// sink the cap, then let it spring back
function push() {
  pressed.value = true;
  clearTimeout(popTimer);
  popTimer = setTimeout(() => (pressed.value = false), 160);
}

function stopTimers() {
  clearTimeout(timer);
  cancelAnimationFrame(frame);
}

function press() {
  if (phase.value !== "cooldown") push();
  if (complete.value) return reset();

  if (phase.value === "ready") {
    message.value = "Wait for green…";
    phase.value = "waiting";
    timer = setTimeout(() => {
      frame = requestAnimationFrame(() => {
        phase.value = "go";
        greenAt = performance.now();
      });
    }, randomDelay());
  } else if (phase.value === "waiting") {
    // false start: nothing is recorded and the same test is repeated
    stopTimers();
    message.value = "Too soon! Try that test again.";
    phase.value = "ready";
  } else if (phase.value === "go") {
    const ms = Math.round(performance.now() - greenAt);
    if (ms < FASTEST_REAL) {
      message.value = "Too soon! That looked like a guess. Try again.";
      phase.value = "ready";
      return;
    }
    if (practice.value) {
      message.value = `Practice time: ${ms} ms (not recorded)`;
    } else {
      const c = current.value;
      results.value = {
        ...results.value,
        [c.key]: [...results.value[c.key], ms],
      };
      message.value = `Your time: ${ms} ms`;
      // that was the condition's last test: give its average next
      if (results.value[c.key].length === TESTS && !complete.value)
        afterMessage = `${c.label} average: ${average(results.value[c.key])} ms`;
    }
    phase.value = "cooldown";
    timer = setTimeout(afterTest, COOLDOWN);
  }
}

function afterTest() {
  phase.value = "ready";
  if (practice.value) {
    practised.value = true;
    message.value += ". Now for the real tests!";
  } else if (complete.value) {
    message.value = "";
  } else if (afterMessage) {
    message.value = afterMessage;
  }
  afterMessage = "";
}

function onPointerDown(event) {
  if (event.button === 0) press();
}

function onKeyDown(event) {
  if (event.key !== " " && event.key !== "Enter") return;
  event.preventDefault();
  if (!event.repeat) press();
}

// screen readers and switch devices that only send "click"
function onClick(event) {
  if (event.detail === 0) press();
}

function reset() {
  stopTimers();
  afterMessage = "";
  results.value = emptyResults();
  practised.value = false;
  phase.value = "ready";
  message.value = "";
}

function onRestore() {
  stopTimers();
  phase.value = "ready";
  message.value = "";
}

watch(results, (value) => emit("change", value), {
  immediate: true,
  deep: true,
});

onBeforeUnmount(() => {
  stopTimers();
  clearTimeout(popTimer);
});

defineExpose({ reset, complete, results });
</script>

<template>
  <Activity
    class="rtt"
    :complete="complete"
    :state="state"
    @reset="reset"
    @restore="onRestore"
  >
    <Card
      tag="section"
      class="rtt-card pdf-exclude"
      padding="lg"
      margin="0 0 xl"
      :background="{ color: 'bg--surface' }"
      :border="{ width: 'sm', radius: 'md' }"
      :accent="{ color: 'line--accent', top: 'xl' }"
    >
      <div class="rtt-dash"></div>
      <p class="rtt-label">Instructions</p>
      <h3>Reaction Time Experiment</h3>
      <ol>
        <li>Click the button to begin.</li>
        <li>Wait for the traffic light to turn green.</li>
        <li>When it turns green, click the button as quickly as you can!</li>
        <li>Repeat this for 3 different conditions.</li>
      </ol>
    </Card>

    <div class="rtt-split">
      <Card
      tag="section"
      class="rtt-card rtt-main rtt-results"
      padding="lg"
      margin="0 0 xl"
      :background="{ color: 'bg--surface' }"
      :border="{ width: 'sm', radius: 'md' }"
      :accent="{ color: 'line--danger', top: 'xl' }"
    >
        <h3>Your Data</h3>
        <table class="rtt-table" aria-label="Reaction time results">
          <colgroup>
            <col style="width: 28%" />
            <col v-for="t in TESTS" :key="t" style="width: 17%" />
            <col style="width: 21%" />
          </colgroup>
          <thead>
            <tr>
              <th class="rtt-iv" scope="col" rowspan="2">Eye condition</th>
              <th class="rtt-dv" scope="colgroup" :colspan="TESTS + 1">
                Reaction time (ms)
              </th>
            </tr>
            <tr>
              <th v-for="t in TESTS" :key="t" class="rtt-sub" scope="col">
                Test {{ t }}
              </th>
              <th class="rtt-sub" scope="col">Average</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in rows" :key="c.key">
              <th scope="row">{{ c.label }}</th>
              <td v-for="t in TESTS" :key="t">
                {{ results[c.key][t - 1] ?? "–" }}
              </td>
              <td class="rtt-average">
                {{ average(results[c.key]) ?? "–" }}
              </td>
            </tr>
          </tbody>
        </table>
      </Card>

      <Card
      tag="section"
      class="rtt-card rtt-main rtt-play pdf-exclude"
      padding="lg"
      margin="0 0 xl"
      :background="{ color: 'bg--surface' }"
      :border="{ width: 'sm', radius: 'md' }"
      :accent="{ color: 'line--danger', top: 'xl' }"
    >
        <Card
          class="rtt-stage"
          :class="{ 'rtt-practice': practice, 'rtt-oneline': stage.oneLine }"
          padding="md"
          :margin="practice ? 'xs xs lg' : '0 0 lg'"
          :background="{ color: practice ? 'bg--accent--strong' : 'bg--accent' }"
          :text="{ color: practice ? 'text--on-accent' : 'text' }"
          :border="{
            color: practice ? 'white' : 'line--accent',
            width: practice ? 'lg' : 'md',
            radius: 'sm',
          }"
          :shadow="{ size: 'none' }"
          aria-live="polite"
        >
          <strong>{{ stage.title }}</strong>
          <img
            v-if="stage.condition"
            class="rtt-eyes"
            :src="stage.condition.eyes"
            :alt="stage.condition.alt"
          />
          <span>{{ stage.text }}</span>
        </Card>

        <div class="rtt-grid">
          <div class="rtt-col">
            <div class="rtt-head">Watch this light</div>
            <div
              class="rtt-light"
              :data-light="light"
              role="img"
              :aria-label="`Traffic light: ${light}`"
            >
              <svg viewBox="0 0 237 435" aria-hidden="true">
                <defs>
                  <linearGradient id="rtt-body" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stop-color="#65737F" />
                    <stop offset=".12" stop-color="#46525D" />
                    <stop offset=".6" stop-color="#2B343D" />
                    <stop offset="1" stop-color="#10161C" />
                  </linearGradient>
                  <linearGradient id="rtt-visor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stop-color="#4A5764" />
                    <stop offset="1" stop-color="#0C1217" />
                  </linearGradient>
                  <linearGradient id="rtt-bezel" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stop-color="#93A1AD" />
                    <stop offset=".45" stop-color="#3A454F" />
                    <stop offset="1" stop-color="#0B1015" />
                  </linearGradient>
                  <linearGradient id="rtt-well" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stop-color="#05080A" />
                    <stop offset="1" stop-color="#4B5761" />
                  </linearGradient>
                  <radialGradient id="rtt-dome" cx=".4" cy=".35" r=".68">
                    <stop offset="0" stop-color="#fff" stop-opacity=".2" />
                    <stop offset=".55" stop-color="#000" stop-opacity="0" />
                    <stop offset="1" stop-color="#000" stop-opacity=".5" />
                  </radialGradient>
                  <linearGradient id="rtt-shine" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stop-color="#fff" stop-opacity=".8" />
                    <stop offset="1" stop-color="#fff" stop-opacity="0" />
                  </linearGradient>
                </defs>
                <!-- visors either side of each lamp -->
                <template v-for="y in [49, 171, 294]" :key="'visor' + y">
                  <path
                    :d="`M52 ${y}H6q-4 0-3 7q8 38 49 60Z`"
                    fill="url(#rtt-visor)"
                  />
                  <path
                    :d="`M185 ${y}h46q4 0 3 7q-8 38-49 60Z`"
                    fill="url(#rtt-visor)"
                  />
                  <path
                    :d="`M7 ${y + 2}H50M187 ${y + 2}h43`"
                    stroke="#8796A3"
                    stroke-width="3"
                    stroke-linecap="round"
                  />
                </template>
                <!-- housing -->
                <rect
                  x="42"
                  y="8"
                  width="153"
                  height="423"
                  rx="42"
                  fill="#0B1015"
                />
                <rect
                  x="42"
                  y="3"
                  width="153"
                  height="420"
                  rx="42"
                  fill="url(#rtt-body)"
                />
                <rect
                  x="46"
                  y="7"
                  width="145"
                  height="412"
                  rx="38"
                  fill="none"
                  stroke="#fff"
                  stroke-opacity=".16"
                  stroke-width="3"
                />
                <!-- lamps -->
                <template
                  v-for="lamp in [
                    { cls: 'rtt-red', y: 91 },
                    { cls: 'rtt-amber', y: 214 },
                    { cls: 'rtt-green', y: 338 },
                  ]"
                  :key="lamp.cls"
                >
                  <circle
                    cx="118.5"
                    :cy="lamp.y"
                    r="56"
                    fill="url(#rtt-bezel)"
                  />
                  <circle
                    cx="118.5"
                    :cy="lamp.y"
                    r="49"
                    fill="url(#rtt-well)"
                  />
                  <circle
                    :class="['rtt-lens', lamp.cls]"
                    cx="118.5"
                    :cy="lamp.y"
                    r="42"
                  />
                  <circle
                    cx="118.5"
                    :cy="lamp.y"
                    r="42"
                    fill="url(#rtt-dome)"
                  />
                  <ellipse
                    cx="105"
                    :cy="lamp.y - 21"
                    rx="19"
                    ry="11"
                    fill="url(#rtt-shine)"
                    :transform="`rotate(-28 105 ${lamp.y - 21})`"
                  />
                </template>
              </svg>
            </div>
          </div>
          <div class="rtt-col">
            <div class="rtt-pad">
              <button
                type="button"
                class="rtt-button"
                :class="{ 'rtt-pressed': pressed }"
                :data-state="complete ? 'done' : phase"
                :aria-disabled="phase === 'cooldown'"
                @pointerdown="onPointerDown"
                @keydown="onKeyDown"
                @keyup.space.prevent
                @click="onClick"
              >
                <span class="rtt-cap">{{ buttonText }}</span>
              </button>
            </div>
          </div>
        </div>
        <p class="rtt-message" aria-live="polite">{{ message }}</p>
      </Card>
    </div>

    <Card
      tag="section"
      class="rtt-card pdf-exclude"
      padding="lg"
      margin="0 0 xl"
      :background="{ color: 'bg--surface' }"
      :border="{ width: 'sm', radius: 'md' }"
      :accent="{ color: 'line--accent', top: 'xl' }"
    >
      <div class="rtt-dash"></div>
      <p class="rtt-label">Hints</p>
      <ul>
        <li>The light may take up to eight seconds to turn green.</li>
        <li>You can press the space bar or Enter instead of clicking.</li>
        <li>You get one practice click first. It is not recorded.</li>
        <li>
          Each condition has three tests, and its average is calculated for you.
        </li>
      </ul>
    </Card>
  </Activity>
</template>

<style scoped>
.rtt {
  line-height: 1.4;
}

/* ---------- Cards ---------- */

.rtt-dash {
  width: 100%;
  margin-bottom: var(--margin--lg);
  border-top: var(--border-width--md) dashed var(--line--highlight--alt);
}

.rtt-card h3 {
  margin: 0 0 var(--margin--md);
  font-size: var(--font-size--xl);
  line-height: 1.25;
}

.rtt-label {
  margin: 0 0 var(--margin--sm);
  color: var(--text--accent);
  font-size: var(--font-size--xs);
  font-weight: var(--font-weight--bold);
  letter-spacing: var(--letter-spacing--sm);
  text-transform: uppercase;
}

.rtt-card ol,
.rtt-card ul {
  margin: 0;
  padding-left: var(--padding--xl);
}

.rtt-card li {
  margin: var(--space--xs) 0;
}

/* Two boxes side by side; they stack only when there isn't room */
.rtt-split {
  display: flex;
  flex-wrap: wrap-reverse;
  gap: var(--space--lg);
  margin-bottom: var(--margin--xl);
}

.rtt-split .rtt-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  margin: 0;
}

.rtt-results {
  flex: 1.7 1 390px;
  container-type: inline-size;
}

.rtt-play {
  flex: 1 1 295px;
}

/* ---------- Results table ---------- */

.rtt-table {
  width: 100%;
  margin: 0;
  table-layout: fixed;
  border-collapse: collapse;
  background: var(--bg--card);
}

.rtt-table th,
.rtt-table td {
  height: 64px;
  padding: var(--padding--sm) 2px;

  border: var(--border--sm);
  color: var(--text);

  font-size: clamp(9px, 2.7cqw, 14px);
  font-weight: var(--font-weight--bold);
  line-height: 1.25;
  text-align: center;
  text-transform: uppercase;
  vertical-align: middle;
}

.rtt-table thead th {
  height: 50px;
}

.rtt-iv {
  background: var(--bg--highlight--strong);
}

.rtt-table .rtt-dv {
  background: var(--bg--accent--strong);
  color: var(--text--on-accent);
}

.rtt-sub {
  background: var(--bg--accent--alt);
}

.rtt-table tbody th {
  background: var(--bg--highlight);
}

.rtt-table td {
  background: var(--bg--card);
  font-size: clamp(13px, 4cqw, 19px);
  text-transform: none;
}

.rtt-table td.rtt-average {
  background: var(--bg--accent);
}

/* ---------- Condition banner ---------- */

.rtt-stage {
  text-align: center;
  container-type: inline-size;
}

.rtt-stage strong {
  display: block;
  font-size: var(--font-size--lg);
  line-height: 1.25;
  white-space: pre-line;
}

.rtt-stage span {
  display: block;
  margin-top: var(--space--xs);
  font-size: var(--font-size--base);
}

.rtt-stage.rtt-practice {
  outline: 3px solid var(--line--accent);
}

.rtt-stage.rtt-practice strong {
  font-size: var(--font-size--xl);
  letter-spacing: var(--letter-spacing--sm);
  text-transform: uppercase;
}

/* "Condition 2 of 3: Left eye only" stays on one line, shrinking if the box is narrow */
.rtt-stage.rtt-oneline strong {
  font-size: min(20px, 5.9cqw);
  white-space: pre;
}

.rtt-eyes {
  display: block;
  width: 100%;
  max-width: 170px;
  height: auto;
  margin: var(--margin--sm) auto var(--space--xs);
}

/* ---------- Light and button ---------- */

.rtt-grid {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space--lg);
}

.rtt-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  min-width: 0;
}

.rtt-head {
  margin-bottom: var(--margin--lg);
  font-size: var(--font-size--lg);
  font-weight: 300;
  line-height: 1.15;
  text-align: center;
}

.rtt-light {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
}

.rtt-light svg {
  width: 100%;
  max-width: 150px;
  height: auto;
  overflow: visible;
  filter: drop-shadow(0 10px 10px rgba(0, 0, 0, 0.3));
}

.rtt-red {
  fill: #4a2325;
}

.rtt-amber {
  fill: #4d4120;
}

.rtt-green {
  fill: #1f3d29;
}

[data-light="red"] .rtt-red {
  fill: #ff1420;
  --glow: #ff1420;
}

[data-light="yellow"] .rtt-amber {
  fill: #ffd000;
  --glow: #ffd000;
}

[data-light="green"] .rtt-green {
  fill: #16d94b;
  --glow: #16d94b;
}

/* The lit lamp flashes three times, starting bright, then stays on */
[data-light="red"] .rtt-red,
[data-light="yellow"] .rtt-amber,
[data-light="green"] .rtt-green {
  filter: drop-shadow(0 0 14px var(--glow)) drop-shadow(0 0 8px var(--glow));
  animation: rtt-flash 0.45s steps(1, end) 3;
}

@keyframes rtt-flash {
  0% {
    opacity: 1;
  }
  50% {
    opacity: 0.2;
  }
  100% {
    opacity: 1;
  }
}

.rtt-pad {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
}

/* Outer rim of the 3D button */
.rtt-button {
  position: relative;
  width: 100%;
  max-width: 210px;
  height: 92px;
  margin: 0;
  padding: 0;

  background: linear-gradient(145deg, #ffffff 15%, #e4e4e4 50%, #bdbdbd 90%);
  border: 0;
  border-radius: var(--radius--md);
  box-shadow:
    0 12px 20px rgba(0, 0, 0, 0.28),
    0 3px 6px rgba(0, 0, 0, 0.18),
    inset 0 3px 3px #fff,
    inset 0 -4px 6px rgba(0, 0, 0, 0.18);

  cursor: pointer;
  touch-action: manipulation;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

/* Groove between the rim and the cap */
.rtt-button::before {
  content: "";
  position: absolute;
  inset: 8px;

  background: linear-gradient(145deg, #8f8f8f, #d8d8d8 50%, #ffffff);
  border-radius: var(--radius--md);
  box-shadow: inset 0 3px 6px rgba(0, 0, 0, 0.3);
}

/* The cap that moves when pressed */
.rtt-cap {
  position: absolute;
  inset: 13px;
  display: flex;
  align-items: center;
  justify-content: center;

  background: linear-gradient(145deg, #f4f4f4, #e6e6e6 55%, #dcdcdc);
  border-radius: var(--radius--sm);
  box-shadow:
    0 7px 9px rgba(0, 0, 0, 0.28),
    inset 0 2px 2px #fff,
    inset 0 -2px 3px rgba(0, 0, 0, 0.1);
  color: var(--text);

  font-size: var(--font-size--xl);
  font-weight: 300;
  line-height: 1;
  white-space: nowrap;

  transform: translateY(-3px);
  transition:
    transform 0.18s cubic-bezier(0.3, 2.2, 0.5, 1),
    box-shadow 0.18s ease-out;
}

.rtt-button.rtt-pressed .rtt-cap {
  background: linear-gradient(145deg, #d6d6d6, #e2e2e2 55%, #ededed);
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.3),
    inset 0 5px 10px rgba(0, 0, 0, 0.22);
  transform: translateY(3px) scale(0.95);
  transition-duration: 0.05s;
}

.rtt-button[data-state="cooldown"] {
  cursor: wait;
}

.rtt-button:focus-visible {
  outline: 3px solid var(--line--accent);
  outline-offset: 3px;
}

.rtt-message {
  min-height: 24px;
  margin: var(--margin--lg) 0 var(--margin--md);
  font-weight: var(--font-weight--medium);
  text-align: center;
}

@media (prefers-reduced-motion: reduce) {
  .rtt-lens {
    animation: none !important;
  }
}
</style>
