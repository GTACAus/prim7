<script setup>
/*
  Lesson 8: build a graph of your own reaction time results.

    <ReactionGraph name="reaction-graph" :results="results" />

  1. Choose a line graph or a bar graph.
  2. Build it from the results table:
     - bar graph: move each condition's slider (or use − / +) until the bar
       matches that condition's average, then "Check all bars". Dragging a
       slider snaps onto the right value when it gets close.
     - line graph: for each condition in turn, plot each test's result (a
       dotted crosshair follows the pointer; click to place the point, or use
       the arrow keys and Enter), then join neighbouring points.
  3. Type a graph title and the axis labels. These are <ResponseBox>es in an
     <InputResponse> (the graph card), so <StudentEntry> runs the language
     filter and the labels save and count towards completion on their own.

  Complete once the graph is built (every bar right / every line joined) and
  the title, x-axis variable, y-axis variable and y-axis unit are filled in.
  The graph is saved through <Activity :state>; the labels through the
  "graph-labels" <InputResponse>. If the results change (the
  test was done again) the bars and lines start again.
*/
import { computed, reactive, ref, useTemplateRef, watch } from "vue";
import Activity from "@/components/activities/Activity.vue";
import InputResponse from "@/components/activities/InputResponse.vue";
import ResponseBox from "@/components/activities/ResponseBox.vue";
import Button from "@/components/ui/Button.vue";
import Callout from "@/components/ui/Callout.vue";
import Card from "@/components/ui/Card.vue";
import Pill from "@/components/ui/Pill.vue";
import { CONDITIONS, TESTS, average } from "./reactionTime.js";

const props = defineProps({
  results: { type: Object, required: true },
});

/* ---------- data ---------- */

const COLUMNS = Array.from({ length: TESTS }, (_, i) => `Test ${i + 1}`);

const rows = computed(() =>
  CONDITIONS.map((c) => ({
    name: c.label,
    values: props.results[c.key] || [],
    colour: c.colour,
    fill: c.fill,
  })),
);
const hasData = computed(() =>
  rows.value.every((r) => r.values.length === TESTS),
);
const averages = computed(() => rows.value.map((r) => average(r.values) ?? 0));
const dataKey = computed(() => JSON.stringify(rows.value.map((r) => r.values)));

/* ---------- saved ---------- */

const type = ref(""); // "" | "bar" | "line"
const barVals = ref(CONDITIONS.map(() => 0));
const barChecked = ref(false);
const lineSet = ref(0); // the row (condition) being plotted / joined
const lineMode = ref("plot"); // plot | join | end
const lineN = ref(0); // points plotted in the current row
const links = ref([]); // joined gaps (i joins point i to i + 1) in the current row
const lineLast = ref(null); // the point the line is being joined from
const builtFor = ref(""); // the results the graph was built from
const state = {
  type,
  barVals,
  barChecked,
  lineSet,
  lineMode,
  lineN,
  links,
  lineLast,
  builtFor,
};

/* ---------- not saved ---------- */

const active = ref(0); // the bar being built
const cursor = reactive({ i: 0, v: 0 });
const crossShown = ref(false);
const note = ref("");
const bad = ref(false);
let dragging = false;

/* ---------- scale and geometry (640 x 480 viewBox) ---------- */

const W = 640;
const H = 480;
const L = 62;
const R = 12;
const T = 14;
const B = 44;
const PW = W - L - R;
const PH = H - T - B;

const tidy = (v) => Math.round(v * 1e6) / 1e6;

// round numbers above the biggest value: major lines are labelled
function makeScale(all) {
  const hi = Math.max(...all, 0) || 10;
  const raw = hi / 8;
  const p = 10 ** Math.floor(Math.log10(raw));
  let major = [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw * 0.999);
  if (major < 1) major = 1;
  const max = tidy(Math.ceil(tidy(hi / major)) * major);
  let minor = tidy(
    major / (String(major).replace(/[0.]/g, "") === "2" ? 4 : 5),
  );
  if (minor < 1) minor = 1;
  const step = Math.min(1, minor);
  // how close (about 9 screen pixels or more) before the pointer locks onto the value
  const snap = Math.max(minor * 0.9, max * 0.025);
  return { max, major, minor, step, snap };
}

const scale = computed(() =>
  makeScale(
    type.value === "bar" ? averages.value : rows.value.flatMap((r) => r.values),
  ),
);

const cats = computed(() =>
  type.value === "bar" ? rows.value.map((r) => r.name) : COLUMNS,
);
const X = (i) => L + (PW * (i + 0.5)) / cats.value.length;
const Y = (v) => T + PH * (1 - v / scale.value.max);
const same = (a, b) => Math.abs(a - b) < scale.value.step / 2;
const magnet = (v, want) => (Math.abs(v - want) <= scale.value.snap ? want : v);

const minorLines = computed(() => {
  const n = Math.round(scale.value.max / scale.value.minor);
  return Array.from({ length: n + 1 }, (_, k) => Y(k * scale.value.minor));
});
const majorLines = computed(() => {
  const n = Math.round(scale.value.max / scale.value.major);
  return Array.from({ length: n + 1 }, (_, k) => {
    const v = tidy(k * scale.value.major);
    return { v, y: Y(v) };
  });
});

// category names, wrapped onto at most two lines
const catLabels = computed(() => {
  const chars = Math.max(5, Math.floor(PW / cats.value.length / 7));
  return cats.value.map((c, i) => {
    const lines = [""];
    String(c)
      .split(" ")
      .forEach((w) => {
        const t = (lines.at(-1) + " " + w).trim();
        if (t.length > chars && lines.at(-1)) lines.push(w);
        else lines[lines.length - 1] = t;
      });
    return { x: X(i), lines: lines.slice(0, 2) };
  });
});

/* ---------- bar graph ---------- */

const barWidth = computed(() => Math.min(90, (PW / rows.value.length) * 0.6));

const bars = computed(() =>
  barVals.value.map((v, k) => ({
    k,
    v,
    x: X(k) - barWidth.value / 2,
    y: Y(v),
    height: T + PH - Y(v),
  })),
);

function barState(k) {
  if (!barChecked.value) return "";
  return same(barVals.value[k], averages.value[k]) ? "right" : "wrong";
}

function setBar(k, v) {
  active.value = k;
  const vals = [...barVals.value];
  vals[k] = v;
  barVals.value = vals;
  barChecked.value = false;
}

function onSlider(k, event) {
  const v = Number(event.target.value);
  setBar(k, dragging ? magnet(v, averages.value[k]) : v);
}

function nudge(k, dir) {
  const v = tidy(
    Math.max(
      0,
      Math.min(scale.value.max, barVals.value[k] + dir * scale.value.step),
    ),
  );
  setBar(k, v);
}

// snapping is for mouse and touch only, so arrow keys still move one step at a time
function onSlidePointerDown(k, event) {
  dragging = event.target.type === "range";
  active.value = k;
}

function stopDragging() {
  dragging = false;
}

const barsRight = computed(() =>
  rows.value.every((r, k) => same(barVals.value[k], averages.value[k])),
);

/* ---------- line graph ---------- */

// what each row shows: its points and which gaps are joined
const lineRows = computed(() =>
  rows.value
    .map((r, k) => {
      if (k > lineSet.value) return null;
      const done = k < lineSet.value || lineMode.value === "end";
      const count =
        done || lineMode.value !== "plot" ? COLUMNS.length : lineN.value;
      const joined = (i) =>
        done || (lineMode.value === "join" && links.value.includes(i));
      const points = r.values.slice(0, count).map((v, i) => ({
        i,
        x: X(i),
        y: Y(v),
        selected:
          k === lineSet.value &&
          lineMode.value === "join" &&
          lineLast.value === i,
      }));
      const segments = points
        .slice(0, -1)
        .filter((p) => joined(p.i))
        .map((p) => ({ i: p.i, from: p, to: points[p.i + 1] }));
      return { k, colour: r.colour, fill: r.fill, points, segments };
    })
    .filter(Boolean),
);

const cross = computed(() => {
  if (type.value !== "line" || lineMode.value !== "plot" || !crossShown.value)
    return null;
  const x = X(cursor.i);
  const y = Y(cursor.v);
  const colour = rows.value[lineSet.value].colour;
  const text = `${COLUMNS[cursor.i]}, ${cursor.v}`;
  const w = text.length * 7.5 + 14;
  const hit =
    cursor.i === lineN.value &&
    same(cursor.v, rows.value[lineSet.value].values[lineN.value]);
  return {
    x,
    y,
    colour,
    text,
    w,
    hit,
    tx: Math.min(Math.max(x + 10, L + 4), W - R - w),
    ty: y < T + 34 ? y + 10 : y - 32,
  };
});

const svg = ref(null);

function pointer(event) {
  const m = svg.value.getScreenCTM().inverse();
  const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(m);
  const i = Math.max(
    0,
    Math.min(COLUMNS.length - 1, Math.floor((p.x - L) / (PW / COLUMNS.length))),
  );
  const raw = Math.max(
    0,
    Math.min(scale.value.max, ((T + PH - p.y) / PH) * scale.value.max),
  );
  let v = tidy(Math.round(raw / scale.value.step) * scale.value.step);
  if (lineMode.value === "plot" && i === lineN.value)
    v = magnet(v, rows.value[lineSet.value].values[lineN.value]);
  return { i, v, x: p.x, y: p.y };
}

function place() {
  const want = rows.value[lineSet.value].values[lineN.value];
  bad.value = true;
  if (cursor.i !== lineN.value) {
    note.value = `Check the x-axis: this point belongs at ${COLUMNS[lineN.value]}.`;
  } else if (!same(cursor.v, want)) {
    note.value = `You plotted ${cursor.v}. Try ${cursor.v < want ? "higher" : "lower"}.`;
  } else {
    bad.value = false;
    note.value = "Correct.";
    lineN.value++;
    if (lineN.value === COLUMNS.length) {
      lineMode.value = "join";
      note.value = "All points plotted.";
    }
  }
}

function join(i) {
  const name = rows.value[lineSet.value].name;
  bad.value = false;
  note.value = "";
  if (lineLast.value !== null && Math.abs(i - lineLast.value) === 1) {
    const gap = Math.min(i, lineLast.value);
    if (!links.value.includes(gap)) links.value = [...links.value, gap];
  } else if (lineLast.value !== null && i !== lineLast.value) {
    note.value = "Join points that are next to each other.";
    bad.value = true;
  }
  lineLast.value = i;
  if (links.value.length === COLUMNS.length - 1) {
    links.value = [];
    lineLast.value = null;
    if (lineSet.value === rows.value.length - 1) {
      lineMode.value = "end";
    } else {
      lineSet.value++;
      lineMode.value = "plot";
      lineN.value = 0;
      note.value = `${name} is done.`;
    }
  }
}

function onChartMove(event) {
  if (type.value !== "line" || lineMode.value !== "plot") return;
  const p = pointer(event);
  cursor.i = p.i;
  cursor.v = p.v;
  crossShown.value = true;
}

function onChartUp(event) {
  if (type.value !== "line" || lineMode.value === "end") return;
  const p = pointer(event);
  if (lineMode.value === "plot") {
    if (p.x < L || p.x > W - R || p.y < T - 8 || p.y > T + PH + 8) return;
    cursor.i = p.i;
    cursor.v = p.v;
    crossShown.value = true;
    place();
  } else {
    const values = rows.value[lineSet.value].values;
    const i = values.findIndex(
      (v, k) => Math.hypot(X(k) - p.x, Y(v) - p.y) < 20,
    );
    if (i >= 0) join(i);
  }
}

function onChartKey(event) {
  if (type.value !== "line" || lineMode.value === "end") return;
  const k = event.key;
  if (lineMode.value === "join") {
    if (k === "Enter") {
      event.preventDefault();
      const next = [...Array(COLUMNS.length - 1).keys()].find(
        (i) => !links.value.includes(i),
      );
      lineLast.value = next;
      join(next + 1);
    }
    return;
  }
  const big = event.shiftKey ? scale.value.minor : scale.value.step;
  if (k === "ArrowUp")
    cursor.v = Math.min(scale.value.max, tidy(cursor.v + big));
  else if (k === "ArrowDown") cursor.v = Math.max(0, tidy(cursor.v - big));
  else if (k === "ArrowRight")
    cursor.i = Math.min(COLUMNS.length - 1, cursor.i + 1);
  else if (k === "ArrowLeft") cursor.i = Math.max(0, cursor.i - 1);
  else if (k === "Enter") {
    event.preventDefault();
    crossShown.value = true;
    place();
    return;
  } else return;
  event.preventDefault();
  crossShown.value = true;
}

const chartCursor = computed(() => {
  if (type.value !== "line" || lineMode.value === "end") return "default";
  return lineMode.value === "plot" ? "crosshair" : "pointer";
});

/* ---------- labels ---------- */

// the graph card is an <InputResponse>: one <ResponseBox> per label
const labelBoxes = useTemplateRef("labelBoxes");

const missingLabels = computed(() =>
  [
    ["title", "a graph title"],
    ["xv", "the x-axis variable"],
    ["yv", "the y-axis variable"],
    ["yu", "the y-axis unit"],
  ]
    .filter(([key]) => !labelBoxes.value?.getAnswer(key))
    .map(([, text]) => text),
);

function labelNudge() {
  return missingLabels.value.length
    ? `Now add ${missingLabels.value.join(", ")}.`
    : "Check your title and axis labels make sense.";
}

/* ---------- message, legend, completion ---------- */

const message = computed(() => {
  if (type.value === "bar") {
    if (barChecked.value) {
      const wrong = rows.value
        .filter((r, k) => !same(barVals.value[k], averages.value[k]))
        .map((r) => r.name);
      if (wrong.length)
        return {
          bad: true,
          text: `${wrong.length} bar${wrong.length > 1 ? "s need" : " needs"} fixing: ${wrong.join("; ")}.`,
        };
      return {
        bad: false,
        text: "All bars match your results. " + labelNudge(),
      };
    }
    return {
      bad: false,
      text: "Move each slider to match the average in your results table. Use − and + for small changes.",
    };
  }
  const name = rows.value[lineSet.value]?.name;
  let text;
  if (lineMode.value === "plot")
    text = `Point ${lineN.value + 1} of ${COLUMNS.length}: click the graph to plot ${COLUMNS[lineN.value]} for ${name}.`;
  else if (lineMode.value === "join")
    text = `Connect the points for ${name}. Click any point to start, then click the points next to it.`;
  else text = "All lines are complete. " + labelNudge();
  if (note.value) return { bad: bad.value, text: note.value + " " + text };
  return { bad: false, text };
});

const legend = computed(() =>
  rows.value.map((r, i) => ({
    name: r.name,
    swatch: type.value === "bar" ? r.fill : r.colour,
    faded:
      type.value === "line" && lineMode.value !== "end" && i !== lineSet.value,
  })),
);

const graphBuilt = computed(() =>
  type.value === "bar"
    ? barChecked.value && barsRight.value
    : type.value === "line" && lineMode.value === "end",
);

const complete = computed(
  () =>
    hasData.value && graphBuilt.value && (labelBoxes.value?.complete ?? false),
);

/* ---------- navigation and reset ---------- */

function resetBar() {
  barVals.value = CONDITIONS.map(() => 0);
  barChecked.value = false;
  active.value = 0;
}

function resetLine() {
  lineSet.value = 0;
  lineMode.value = "plot";
  lineN.value = 0;
  links.value = [];
  lineLast.value = null;
  cursor.i = 0;
  cursor.v = 0;
  crossShown.value = false;
}

function choose(value) {
  type.value = value;
  note.value = "";
  bad.value = false;
}

function resetGraph() {
  if (type.value === "bar") resetBar();
  else resetLine();
  labelBoxes.value?.reset();
  note.value = "";
  bad.value = false;
}

function reset() {
  resetBar();
  resetLine();
  labelBoxes.value?.reset();
  type.value = "";
  note.value = "";
  builtFor.value = dataKey.value;
}

// new results (the test was done again): the bars and lines start again
function syncData() {
  // wait for complete results: on load the saved results may arrive after the graph restores
  if (!hasData.value) return;
  if (builtFor.value && builtFor.value !== dataKey.value) {
    resetBar();
    resetLine();
  }
  builtFor.value = dataKey.value;
}
watch(dataKey, syncData, { immediate: true });

defineExpose({ reset, complete });
</script>

<template>
  <Activity
    class="graph-builder"
    :complete="complete"
    :state="state"
    @reset="reset"
    @restore="syncData"
    @pointerup="stopDragging"
    @pointercancel="stopDragging"
  >
    <!-- 1. choose the graph -->
    <section v-if="!type" class="gb-home">
      <h3>Which graph do you want to build?</h3>
      <div class="gb-choices">
        <Button
          class="gb-choice"
          style="border-color: #ffc928"
          @click="choose('line')"
        >
          <span>Line Graph</span>
          <svg viewBox="0 0 170 130" aria-hidden="true">
            <path
              d="M18 8V118H166M12 15H24M12 30H24M12 45H24M12 60H24M12 75H24M12 90H24M12 105H24M32 112v12M48 112v12M64 112v12M80 112v12M96 112v12M112 112v12M128 112v12M144 112v12M160 112v12"
              stroke="#111"
              stroke-width="2"
              fill="none"
            />
            <path
              d="M24 114L60 85L92 78L126 49L164 37"
              stroke="#2c8d9c"
              stroke-width="1.8"
              fill="none"
            />
            <g fill="#2c8d9c">
              <circle cx="60" cy="85" r="3" />
              <circle cx="92" cy="78" r="3" />
              <circle cx="126" cy="49" r="3" />
              <circle cx="164" cy="37" r="3" />
            </g>
          </svg>
        </Button>
        <Button
          class="gb-choice"
          style="border-color: #ff6b7d"
          @click="choose('bar')"
        >
          <span>Bar Graph</span>
          <svg viewBox="0 0 170 130" aria-hidden="true">
            <rect x="33" y="82" width="22" height="36" fill="#3bb54a" />
            <rect x="59" y="33" width="22" height="85" fill="#c1272d" />
            <rect x="85" y="5" width="22" height="113" fill="#f7931e" />
            <rect x="111" y="57" width="22" height="61" fill="#29abe2" />
            <path
              d="M20 3V119H165M10 24H30M10 48H30M10 72H30M10 96H30"
              stroke="#111"
              stroke-width="2"
              fill="none"
            />
          </svg>
        </Button>
      </div>
    </section>

    <!-- 2 and 3. build it -->
    <section v-else class="gb-builder pop-in">
      <div class="gb-row gb-between">
        <button type="button" class="gb-btn pdf-exclude" @click="choose('')">
          &larr; Choose graph type
        </button>
        <Pill
          class="gb-pill"
          padding="xs md"
          :background="{ color: 'bg--info' }"
          :text="{ color: 'text', size: 'sm' }"
          :border="{ width: 'sm' }"
          :shadow="{ size: 'none' }"
        >
          {{ type === "bar" ? "Build a bar graph" : "Build a line graph" }}
        </Pill>
      </div>

      <Callout
        class="gb-msg"
        margin="sm 0"
        padding="sm md"
        :background="{ color: 'bg--surface' }"
        :border="{ width: '0' }"
        :accent="{ color: 'line--info', left: 'md' }"
        :text="{ size: 'sm', weight: 'bold' }"
        v-if="!hasData"
      >
        Finish the reaction time test to start graphing.
      </Callout>

      <template v-else>
        <div class="gb-work" :class="{ solo: type !== 'bar' }">
          <!-- bar sliders -->
          <Card
            v-if="type === 'bar'"
            class="gb-side pdf-exclude"
            padding="lg"
            margin="0"
            :background="{ color: 'bg--card' }"
            :border="{ radius: 'md' }"
            :accent="{ color: 'line', bottom: 'lg' }"
            :shadow="{ size: 'none' }"
          >
            <strong>Build a bar for each average</strong>
            <div
              v-for="(r, k) in rows"
              :key="r.name"
              class="gb-slide"
              :class="[barState(k), { on: active === k }]"
              :style="{ '--c': r.colour }"
              @pointerdown="onSlidePointerDown(k, $event)"
            >
              <label :for="`gb-slider-${k}`">
                <span>{{ r.name }}</span>
                <output>
                  {{ barVals[k] }}{{ barState(k) === "right" ? " ✓" : "" }}
                </output>
              </label>
              <div class="gb-adjust">
                <button
                  type="button"
                  class="gb-btn"
                  :aria-label="`Lower ${r.name} by one step`"
                  @click="nudge(k, -1)"
                >
                  &minus;
                </button>
                <input
                  :id="`gb-slider-${k}`"
                  type="range"
                  min="0"
                  :max="scale.max"
                  :step="scale.step"
                  :value="barVals[k]"
                  @input="onSlider(k, $event)"
                  @focus="active = k"
                  @keydown="stopDragging"
                />
                <button
                  type="button"
                  class="gb-btn"
                  :aria-label="`Raise ${r.name} by one step`"
                  @click="nudge(k, 1)"
                >
                  +
                </button>
              </div>
            </div>
            <button type="button" class="gb-btn go" @click="barChecked = true">
              Check all bars
            </button>
          </Card>

          <!-- the graph -->
          <InputResponse
            ref="labelBoxes"
            name="graph-labels"
            class="gb-card gb-graph"
          >
            <ResponseBox
              group-key="title"
              :min="1"
              class="gb-title"
              :multiple-inputs="false"
              input-class="gb-field"
              placeholder="Insert graph title"
              aria-label="Graph title"
            />
            <div class="gb-legend">
              <span
                v-for="item in legend"
                :key="item.name"
                :style="{ opacity: item.faded ? 0.45 : 1 }"
              >
                <i :style="{ background: item.swatch }"></i>{{ item.name }}
              </span>
            </div>
            <Callout
              class="gb-msg pdf-exclude"
              margin="sm 0"
              padding="sm md"
              :background="{ color: message.bad ? 'bg--danger' : 'bg--surface' }"
              :border="{ width: '0' }"
              :accent="{ color: message.bad ? 'line--danger' : 'line--info', left: 'md' }"
              :text="{ size: 'sm', weight: 'bold' }"
              aria-live="polite"
            >
              {{ message.text }}
            </Callout>

            <div class="gb-plot">
              <div class="gb-ylab">
                <div>
                  <ResponseBox
                    group-key="yv"
                    :min="1"
                    class="gb-var"
                    :multiple-inputs="false"
                    input-class="gb-field"
                    placeholder="y-axis variable"
                    aria-label="y-axis variable"
                  />
                  <ResponseBox
                    group-key="yu"
                    :min="1"
                    class="gb-unit"
                    :multiple-inputs="false"
                    input-class="gb-field"
                    placeholder="Unit"
                    aria-label="y-axis unit"
                  />
                </div>
              </div>
              <div class="gb-scroll">
                <svg
                  ref="svg"
                  class="gb-chart"
                  :viewBox="`0 0 ${W} ${H}`"
                  tabindex="0"
                  role="application"
                  aria-label="Graph area. When plotting, use arrow keys to move and Enter to place a point."
                  :style="{ cursor: chartCursor }"
                  @pointermove="onChartMove"
                  @pointerup="onChartUp"
                  @keydown="onChartKey"
                >
                  <!-- grid and axes -->
                  <line
                    v-for="y in minorLines"
                    :key="'minor' + y"
                    :x1="L"
                    :x2="W - R"
                    :y1="y"
                    :y2="y"
                    stroke="#e4e4e4"
                  />
                  <template v-for="line in majorLines" :key="'major' + line.v">
                    <line
                      :x1="L - 6"
                      :x2="W - R"
                      :y1="line.y"
                      :y2="line.y"
                      stroke="#bdbdbd"
                    />
                    <text
                      :x="L - 12"
                      :y="line.y + 5"
                      text-anchor="end"
                      font-size="14"
                    >
                      {{ line.v }}
                    </text>
                  </template>
                  <template v-for="(cat, i) in catLabels" :key="'cat' + i">
                    <text
                      v-for="(t, k) in cat.lines"
                      :key="k"
                      :x="cat.x"
                      :y="T + PH + 20 + k * 15"
                      text-anchor="middle"
                      font-size="13"
                    >
                      {{ t }}
                    </text>
                  </template>
                  <path
                    :d="`M${L} ${T}V${T + PH}H${W - R}`"
                    fill="none"
                    stroke="var(--line)"
                    stroke-width="3"
                  />

                  <!-- bars -->
                  <template v-if="type === 'bar'">
                    <template v-for="bar in bars" :key="'bar' + bar.k">
                      <rect
                        v-if="bar.v"
                        :x="bar.x"
                        :y="bar.y"
                        :width="barWidth"
                        :height="bar.height"
                        rx="3"
                        :fill="rows[bar.k].fill"
                        :stroke="
                          bar.k === active ? 'var(--line)' : '#8a8a8a'
                        "
                        :stroke-width="bar.k === active ? 2.5 : 1.2"
                      />
                    </template>
                    <template v-if="barVals[active]">
                      <path
                        :d="`M${L} ${Y(barVals[active])}H${X(active) - barWidth / 2}`"
                        :stroke="rows[active].colour"
                        stroke-width="2"
                        stroke-dasharray="7 5"
                      />
                      <text
                        :x="X(active)"
                        :y="Math.max(12, Y(barVals[active]) - 7)"
                        text-anchor="middle"
                        font-size="14"
                      >
                        {{ barVals[active] }}
                      </text>
                    </template>
                  </template>

                  <!-- lines -->
                  <template v-else>
                    <g v-for="row in lineRows" :key="'row' + row.k">
                      <line
                        v-for="s in row.segments"
                        :key="'seg' + s.i"
                        :x1="s.from.x"
                        :y1="s.from.y"
                        :x2="s.to.x"
                        :y2="s.to.y"
                        :stroke="row.colour"
                        stroke-width="4"
                      />
                      <circle
                        v-for="p in row.points"
                        :key="'pt' + p.i"
                        :cx="p.x"
                        :cy="p.y"
                        :r="p.selected ? 10 : 7"
                        :fill="p.selected ? row.fill : row.colour"
                        :stroke="row.colour"
                        stroke-width="3"
                      />
                    </g>
                    <g v-if="cross" class="pdf-exclude">
                      <path
                        :d="`M${cross.x} ${T}V${T + PH}M${L} ${cross.y}H${W - R}`"
                        :stroke="cross.colour"
                        stroke-width="2"
                        stroke-dasharray="7 5"
                      />
                      <circle
                        :cx="cross.x"
                        :cy="cross.y"
                        :r="cross.hit ? 9 : 6"
                        :fill="cross.hit ? cross.colour : 'none'"
                        :stroke="cross.colour"
                        stroke-width="3"
                      />
                      <rect
                        :x="cross.tx"
                        :y="cross.ty"
                        :width="cross.w"
                        height="23"
                        rx="6"
                        fill="#fff"
                        :stroke="cross.colour"
                      />
                      <text
                        :x="cross.tx + cross.w / 2"
                        :y="cross.ty + 16"
                        text-anchor="middle"
                        font-size="13"
                      >
                        {{ cross.text }}
                      </text>
                    </g>
                  </template>
                </svg>
              </div>
            </div>

            <div class="gb-xlab">
              <ResponseBox
                group-key="xv"
                :min="1"
                class="gb-var"
                :multiple-inputs="false"
                input-class="gb-field"
                placeholder="x-axis variable"
                aria-label="x-axis variable"
              />
              <ResponseBox
                group-key="xu"
                class="gb-unit"
                :multiple-inputs="false"
                input-class="gb-field"
                placeholder="Unit"
                aria-label="x-axis unit"
              />
            </div>
          </InputResponse>
        </div>

        <div class="gb-reset pdf-exclude">
          <button type="button" class="gb-btn reset" @click="resetGraph">
            Reset
          </button>
        </div>
      </template>
    </section>
  </Activity>
</template>

<style scoped>
.graph-builder {
  --gb-bad: #c62f2f;
  --gb-field: #55cdd8;
}

.graph-builder button,
.graph-builder input {
  color: inherit;
  font: inherit;
}

.graph-builder button {
  cursor: pointer;
}

.graph-builder :focus-visible {
  outline: 3px solid var(--line--accent);
  outline-offset: 2px;
}

.gb-chart:focus:not(:focus-visible) {
  outline: none;
}

/* ---------- Chooser ---------- */

.gb-home h3 {
  margin: 0;
  font-size: var(--font-size--xl);
  text-align: center;
}

.gb-choices {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: clamp(var(--space--xl), 7vw, 70px);
  padding: var(--padding--lg) 0;
}

.gb-choice {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space--sm);
  width: min(260px, 100%);
  aspect-ratio: 1;
  padding: var(--padding--xl);

  background: var(--bg--surface);
  border: 3px solid;
  border-radius: var(--radius--round);

  --button-bg-hover: var(--bg--success);
  --button-translate-hover: -5px;
}

.gb-choice span {
  font-size: var(--font-size--lg);
}

.gb-choice svg {
  flex: 1;
  width: 100%;
  min-height: 0;
}

/* ---------- Builder ---------- */

.gb-builder {
  display: flex;
  flex-direction: column;
  gap: var(--space--lg);
}

.gb-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space--md);
}

.gb-between {
  justify-content: space-between;
}

.gb-btn {
  padding: var(--padding--sm) var(--padding--lg);

  background: var(--bg--surface);
  border: var(--border--sm);
  border-bottom-width: var(--border-width--xl);
  border-radius: var(--radius--sm);

  font-weight: 700 !important;
}

.gb-btn.go {
  background: var(--bg--success--strong);
  color: var(--text--on-accent) !important;
}

.gb-btn.reset {
  background: var(--bg--danger--strong);
  color: var(--text--on-accent) !important;
}

.gb-card {
  min-width: 0;
  padding: var(--padding--lg);

  background: var(--bg--card);
  border: var(--border--md);
  border-bottom-width: 5px;
  border-radius: var(--radius--md);
}

.gb-work {
  display: grid;
  grid-template-columns: 270px minmax(0, 1fr);
  gap: var(--space--lg);
  align-items: start;
}

.gb-work.solo {
  grid-template-columns: minmax(0, 780px);
  justify-content: center;
}

.gb-side {
  display: flex;
  flex-direction: column;
  gap: var(--space--md);
}

.gb-slide {
  padding: var(--padding--sm) var(--padding--md);

  background: var(--bg--surface);
  border: var(--border--sm);
  border-radius: var(--radius--sm);
}

.gb-slide label {
  display: flex;
  justify-content: space-between;
  gap: var(--space--sm);
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
}

.gb-slide input {
  flex: 1;
  min-width: 0;
  height: 30px;
  accent-color: var(--c);
}

.gb-adjust {
  display: flex;
  align-items: center;
  gap: var(--space--sm);
  margin-top: var(--space--xs);
}

.gb-adjust .gb-btn {
  flex: none;
  width: 34px;
  padding: 2px 0;
  font-size: 18px !important;
}

.gb-slide.on {
  background: #fff3b8;
}

.gb-slide.wrong {
  background: #fdeaea;
  border: var(--border-width--md) solid var(--gb-bad);
}

.gb-slide.right {
  border: var(--border-width--md) solid var(--line--success);
}

.gb-graph {
  background: var(--bg--surface);
}

/* the label boxes are <StudentEntry> inputs inside <ResponseBox>es, so :deep() */
.gb-graph :deep(.gb-field) {
  width: 100%;
  max-width: none;
  min-width: 0;
  padding: var(--space--xs) var(--padding--sm);

  background: #eef9fa;
  border: var(--border-width--md) dashed var(--gb-field);
  border-radius: var(--radius--sm);

  font-weight: 700 !important;
  text-align: center;
}

.gb-graph :deep(.gb-field:not(:placeholder-shown)) {
  background: transparent;
  border-color: transparent;
  border-style: solid;
}

.gb-graph :deep(.gb-field:not(:placeholder-shown):hover),
.gb-graph :deep(.gb-field:focus) {
  border-color: var(--gb-field);
}

.gb-title {
  width: 100%;
}

.gb-title :deep(.gb-field),
.gb-title :deep(.student-entry-single) {
  font-size: 18px !important;
}

/* a saved label reads as plain text on the graph, with its × to change it */
.gb-graph :deep(.student-entry-single) {
  display: flex;
  justify-content: center;
  width: 100%;
  max-width: none;
  min-height: 0;
  padding: var(--space--xs) var(--padding--sm);

  background: transparent;
  border: var(--border-width--md) solid transparent;
  border-radius: var(--radius--sm);

  font-size: inherit;
  text-align: center;
}

.gb-graph :deep(.student-entry-single:hover),
.gb-graph :deep(.student-entry-single:focus-within) {
  border-color: var(--gb-field);
}

.gb-graph :deep(.student-entry-single .delete-answer) {
  flex: none;
  transform: scale(0.8);
}

.gb-legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space--sm) var(--space--lg);
  margin: var(--margin--md) 0;
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
}

.gb-legend i {
  display: inline-block;
  width: 14px;
  height: 14px;
  margin-right: var(--margin--sm);

  border: var(--border--sm);
  border-radius: 3px;
  vertical-align: -2px;
}

.gb-plot {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr);
  align-items: center;
  gap: var(--space--xs);
}

.gb-ylab {
  position: relative;
  width: 44px;
  height: 330px;
}

/* the y-axis labels are turned on their side; keep their × upright */
.gb-ylab :deep(.student-entry-single .delete-answer) {
  transform: rotate(90deg) scale(0.8);
}

.gb-ylab > div {
  position: absolute;
  left: 50%;
  top: 50%;
  display: flex;
  gap: var(--space--sm);
  width: 320px;
  transform: translate(-50%, -50%) rotate(-90deg);
}

.gb-xlab {
  display: flex;
  justify-content: center;
  gap: var(--space--sm);
  margin: var(--space--xs) 0 0 48px;
}

.gb-var {
  flex: 2;
  max-width: 260px;
}

.gb-unit {
  flex: 1;
  max-width: 120px;
}

.gb-scroll {
  overflow-x: auto;
}

.gb-chart {
  display: block;
  width: 100%;
  min-width: 440px;
  touch-action: none;
  user-select: none;
}

.gb-chart text {
  fill: var(--text);
  font-weight: var(--font-weight--bold);
}

.gb-reset {
  text-align: center;
}

@media (max-width: 760px) {
  .gb-work {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .gb-choice {
    transition: none;
  }
}
</style>
