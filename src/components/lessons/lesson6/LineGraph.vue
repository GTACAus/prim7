<script setup>
/*
  Lesson 6: turn a data table into a line graph, step by step.
    1. Calculate the averages in each table.
    2. Drag the variable and unit cards onto the axes (<DragDrop strict>).
    3. Plot each average. guided: choose x, choose y, click where the dotted
       guides cross. Otherwise a dotted crosshair follows the pointer; click
       near the highlighted row's coordinate and the point snaps onto it.
    4. Join the points: click any point, then keep clicking a point next to
       either end of the line. With two tables (two lines) each is plotted
       and joined in turn.
    5. Do the results support the reasoned prediction? (<PredictionCheck>)

    <LineGraph ref="plants" :graph="PLANTS" @reset="section.reset()" />

  The graph's data and wording come from lineGraphs.js. Exposes complete
  (every line joined). The averages, plotted points and joined lines are
  saved through <Activity :state>; the axes and the prediction check are
  activities that save themselves.
*/
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import Activity from "@/components/activities/Activity.vue";
import DragDrop from "@/components/activities/DragDrop.vue";
import DragItem from "@/components/activities/DragItem.vue";
import DropSlot from "@/components/activities/DropSlot.vue";
import PredictionCheck from "@/components/activities/PredictionCheck.vue";
import {
  DEFAULT_MESSAGES,
  average,
  formatNumber,
  numberWord,
} from "./lineGraphs.js";
import Button from "@/components/ui/Button.vue";
import Card from "@/components/ui/Card.vue";

const props = defineProps({
  graph: { type: Object, required: true },
});

const emit = defineEmits(["reset"]);

const g = props.graph;
const plot = g.plot;
const messages = { ...DEFAULT_MESSAGES, ...g.messages };
const multi = g.tables.length > 1;
// A comparison can begin with an already constructed line and labelled axes.
// The completed line is a copy of the first activity's deterministic data,
// not an editable series. Only the new table and new line are student tasks.
const prelabelled = Boolean(g.axesProvided);
const carriedCount = g.carriedSeriesCount ?? 0;
const visibleTables = g.tables
  .map((table, index) => ({ table, index }))
  .slice(carriedCount);

const yOf = (value) =>
  plot.bottom - (value / plot.maxY) * (plot.bottom - plot.top);

// one line per table
const series = g.tables.map((table) => ({
  key: g.key,
  label: "",
  shortLabel: "",
  ...table.series,
  points: table.rows.map(([x, ...trials], index) => {
    const y = average(trials);
    return { x, y, px: g.xPos(index, x), py: yOf(y) };
  }),
}));

const yTicks = Array.from({ length: plot.maxY + 1 }, (_, value) => ({
  value,
  y: yOf(value),
  labelled: value % g.labelEvery === 0,
}));

const cardText = (name) => g.cards.find((c) => c.name === name)?.text ?? name;

/* ---------- saved state ---------- */

const initialCalculated = () => g.tables.map((_, i) => i < carriedCount);
const initialPlotted = () =>
  series.map((s, i) => (i < carriedCount ? s.points.length : 0));
const initialConnected = () =>
  series.map((s, i) =>
    i < carriedCount ? s.points.map((_, index) => index) : [],
  );
const calculated = ref(initialCalculated());
const plotted = ref(initialPlotted()); // points plotted per line
const connected = ref(initialConnected()); // joined point indexes per line, in line order
const state = { calculated, plotted, connected };

/* ---------- step 1: averages ---------- */

const allCalculated = computed(() => calculated.value.every(Boolean));
const stage = ref(null);
const tablesArea = ref(null);

// Keep the source data visible when the next task appears. Only scroll in
// response to the student's Calculate averages click (not saved-state restore).
async function calculate(i) {
  if (calculated.value[i]) return;
  calculated.value = calculated.value.map((done, j) => done || j === i);
  if (!allCalculated.value) return;
  await nextTick();
  if (allCalculated.value) revealTableAndGraph();
}

function revealTableAndGraph() {
  if (!stage.value || !tablesArea.value) return;
  const cards = Array.from(
    tablesArea.value.querySelectorAll(".linegraph-data-card"),
  );
  if (!cards.length) return;

  // On wide screens both plant tables are on the same row; on narrow screens
  // retain the table immediately above the graph instead of the distant one.
  const last = cards[cards.length - 1].getBoundingClientRect();
  const nearby = cards.filter((card) => {
    const rect = card.getBoundingClientRect();
    return rect.top < last.bottom && rect.bottom > last.top;
  });
  const tableTop = Math.min(
    ...nearby.map(
      (card) =>
        (
          card.querySelector(".linegraph-table-title") || card
        ).getBoundingClientRect().top,
    ),
  );
  const tableBottom = Math.max(
    ...nearby.map(
      (card) =>
        (
          card.querySelector(".graph-table-wrap") || card
        ).getBoundingClientRect().bottom,
    ),
  );
  const task = stage.value.getBoundingClientRect();
  const header = document.querySelector(".page-header");
  const topInset = Math.max(
    12,
    (header?.getBoundingClientRect().bottom || 0) + 12,
  );
  const bottomInset = window.innerHeight - 12;

  // Reveal as much of the axis-labelling task as the viewport permits, but
  // never push the full table off screen just to reveal more of the graph.
  const keepWholeTable = tableTop - topInset;
  const revealTaskStart = task.top + Math.min(120, task.height) - bottomInset;
  let scrollLimit = keepWholeTable;
  if (revealTaskStart > keepWholeTable) {
    // Short-screen fallback: make the next task discoverable while preserving
    // at least part of the table (unless the viewport physically cannot fit it).
    const keepSomeRows =
      tableBottom - topInset - Math.min(100, (tableBottom - tableTop) / 2);
    scrollLimit = Math.max(
      keepWholeTable,
      Math.min(keepSomeRows, revealTaskStart),
    );
  }
  const delta = Math.min(Math.max(0, task.bottom - bottomInset), scrollLimit);
  if (Math.abs(delta) < 2) return;
  const reduced =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollBy({ top: delta, behavior: reduced ? "instant" : "smooth" });
}

/* ---------- step 2: axes ---------- */

const axes = ref(null);
const axesDone = computed(() => prelabelled || (axes.value?.done ?? false));
const placements = computed(() =>
  prelabelled ? {} : (axes.value?.getPlacements() ?? {}),
);
const axisReady = (axis) =>
  prelabelled ||
  Boolean(
    placements.value[axis + "-variable"] && placements.value[axis + "-unit"],
  );

// what the axes held before the latest change (also right after a reload)
let previousPlacements = {};
watch(placements, (now) => (previousPlacements = { ...now }));

function onAxisIncorrect({ item }) {
  say("try-again", "Try again.", g.axisSpecial?.[item] || g.axisWrong);
}

function onAxisChange(now) {
  const placed = Object.keys(now).find(
    (slot) => previousPlacements[slot] !== now[slot],
  );
  previousPlacements = { ...now };
  const answers = {
    "x-variable": g.slots.xVariable,
    "x-unit": g.slots.xUnit,
    "y-variable": g.slots.yVariable,
    "y-unit": g.slots.yUnit,
  };
  if (Object.entries(answers).every(([slot, item]) => now[slot] === item)) {
    message.value = null; // The next plotting prompt is enough.
  } else if (placed && now[placed]) {
    say("success", cardText(now[placed]) + " is in the right place.", "");
  } else {
    message.value = null;
  }
}

/* ---------- steps 3-4: plot and join ---------- */

// the first line still being built (series.length once every line is joined)
const seriesIndex = computed(() => {
  const i = series.findIndex(
    (s, si) => connected.value[si].length < s.points.length,
  );
  return i === -1 ? series.length : i;
});
const complete = computed(() => seriesIndex.value === series.length);
const current = computed(
  () => series[Math.min(seriesIndex.value, series.length - 1)],
);
const plotIndex = computed(() => plotted.value[seriesIndex.value] ?? 0);

// waiting (axes not labelled) -> plot -> connect -> complete
const phase = computed(() => {
  if (!allCalculated.value || !axesDone.value) return "waiting";
  if (complete.value) return "complete";
  return plotIndex.value < current.value.points.length ? "plot" : "connect";
});

// guided plotting goes x -> y -> intersection for every point
const guidedStep = ref("x");
// Section 2 only: demonstrate the first point, then fade support.
const workedGuide = g.guided && Boolean(g.workedPlotGuide);
const guidedMisses = ref(0); // transient assistance, not part of saved progress
const graphTargetGuide = computed(
  () =>
    workedGuide &&
    phase.value === "plot" &&
    (plotIndex.value === 0 || guidedMisses.value >= 2),
);
const targetPoint = computed(() =>
  phase.value === "plot" ? current.value.points[plotIndex.value] : null,
);
function guideTick(axis, value) {
  return (
    graphTargetGuide.value &&
    guidedStep.value === axis &&
    value === targetPoint.value?.[axis]
  );
}

function context(extra) {
  const s = current.value;
  return {
    series: s,
    multi,
    n: s.points.length,
    i: plotIndex.value,
    pt: s.points[plotIndex.value],
    word: numberWord(s.points.length),
    stage: g.guided ? guidedStep.value : "plot",
    ...extra,
  };
}

// Table-to-coordinate scaffold: fully worked graph, then a short table-only
// reminder in the first independent graph. The active row stays yellow everywhere.
const sourceGuide = computed(
  () =>
    phase.value === "plot" &&
    (workedGuide
      ? plotIndex.value < 2 ||
        (guidedMisses.value > 0 && guidedStep.value !== "intersection")
      : g.guided || plotIndex.value < (g.tableGuidePoints ?? 0)),
);
function showSource(si, ri) {
  return (
    sourceGuide.value && si === seriesIndex.value && ri === plotIndex.value
  );
}
function sourceCellClass(si, ri, axis) {
  if (!showSource(si, ri)) return {};
  return {
    [`linegraph-source-${axis}`]: true,
    "linegraph-source-active": g.guided && guidedStep.value === axis,
  };
}

// On narrow screens the table and graph may be in separate viewports.
// These optional shortcuts move the view, not the student's graph state.
function scrollToSource(target) {
  const el = document.getElementById(`${g.svgId}-${target}`);
  if (!el) return;
  const reduced =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({
    behavior: reduced ? "instant" : "smooth",
    block: "center",
  });
  el.focus({ preventScroll: true });
}

const plotPrompt = computed(() => {
  if (phase.value !== "plot") return null;
  const c = context();
  return {
    title: `${multi ? c.series.shortLabel + " · " : ""}Point ${c.i + 1} of ${c.n}`,
    text: messages.plotText(c),
    // Only the introductory worked graph repeats the table values.
    // Later graphs ask students to obtain their coordinates from the table.
    values:
      g.guided && !workedGuide
        ? [
            { axis: "x", source: "Distance", value: formatNumber(c.pt.x) },
            { axis: "y", source: "Average", value: formatNumber(c.pt.y) },
          ]
        : [],
    activeAxis: g.guided ? c.stage : null,
  };
});

const connectPrompt = computed(() => {
  if (phase.value !== "connect") return null;
  const custom = messages.connectPrompt?.(
    context({ i: current.value.points.length - 1 }),
  );
  const order = connected.value[seriesIndex.value];
  const joinedCount = order.length;
  let text;
  if (!joinedCount) text = custom?.[1] ?? "Click the leftmost point.";
  else if (order[0] === 0) text = "Click the next point to the right.";
  else if (order[order.length - 1] === current.value.points.length - 1)
    text = "Click the next point to the left.";
  else if (joinedCount === 1) text = "Click a point next to it.";
  else text = "Click a point next to either end of the line.";
  return {
    title: joinedCount === 0 ? (custom?.[0] ?? "Connect the points.") : "",
    text,
  };
});

function rowClass(si, row) {
  const n = series[si].points.length;
  return {
    "graph-complete-row":
      phase.value !== "waiting" &&
      (row < plotted.value[si] || plotted.value[si] >= n),
    "graph-current-row":
      phase.value === "plot" &&
      si === seriesIndex.value &&
      row === plotIndex.value,
    "linegraph-source-row": showSource(si, row),
  };
}

/* ---------- feedback ---------- */

const message = ref(null);
function say(variant, title, text) {
  message.value = { variant, title, text };
}
const sayMessage = (variant, [title, text]) => say(variant, title, text);

// One current action. Keep corrections and the plant-series handoff;
// successful axis placements are indicated on the graph itself.
const actionPrompt = computed(() => plotPrompt.value || connectPrompt.value);
const correction = computed(() =>
  message.value?.variant === "try-again" ? message.value : null,
);
const transitionNote = computed(() => {
  const m = message.value;
  if (multi && phase.value === "plot" && m?.variant === "success") return m;
  return null;
});
const axisStatus = computed(() =>
  phase.value === "waiting" && message.value?.variant === "success"
    ? message.value.title
    : "",
);

/* ---------- guides ---------- */

const guideX = ref(null); // SVG x of the vertical guide
const guideY = ref(null);
const activeX = ref(null); // chosen tick values (guided)
const activeY = ref(null);
const flash = ref(null); // { axis, value } of a wrong tick
const marker = ref(null); // { x, y } flashed at a placed intersection
const errorPoint = ref(null); // { si, index } of a wrong join

function hideGuides() {
  guideX.value = null;
  guideY.value = null;
  activeX.value = null;
  activeY.value = null;
}

const svg = ref(null);
const wrapWidth = ref(0);
// Preserve the desktop canvas. Narrow charts need more physical room for
// readable tick text and rotated drop slots, not a different data scale.
const narrowPlot = computed(() => wrapWidth.value > 0 && wrapWidth.value < 420);
const viewLeft = computed(() => (narrowPlot.value ? -48 : 0));
const viewWidth = computed(() => 760 - viewLeft.value);
const svgPerPixel = computed(
  () => viewWidth.value / (wrapWidth.value || viewWidth.value),
);
const tickFont = computed(() =>
  Math.max(14, Math.min(40, 10.5 * svgPerPixel.value)),
);
const axisFont = computed(() =>
  Math.max(15, Math.min(38, 10 * svgPerPixel.value)),
);
const compactPlot = computed(() => axesDone.value && wrapWidth.value >= 640);
const plotYScale = computed(() =>
  compactPlot.value
    ? 0.68
    : narrowPlot.value
      ? Math.max(1, (190 * svgPerPixel.value) / (plot.bottom - plot.top))
      : 1,
);
const displayTop = computed(() => (compactPlot.value ? 24 : plot.top));
const displayY = (y) => displayTop.value + (y - plot.top) * plotYScale.value;
const logicalY = (y) => plot.top + (y - displayTop.value) / plotYScale.value;
const displayBottom = computed(() => displayY(plot.bottom));
const displayMiddle = computed(
  () => (displayY(plot.top) + displayBottom.value) / 2,
);
const canvasHeight = computed(() =>
  compactPlot.value
    ? displayBottom.value + 73
    : narrowPlot.value
      ? displayBottom.value + (axesDone.value ? 54 : 64) * svgPerPixel.value
      : 460,
);
const tickHitHeight = computed(() =>
  Math.min(
    narrowPlot.value ? 24 * svgPerPixel.value : 28,
    ((plot.bottom - plot.top) * plotYScale.value) / plot.maxY - 2,
  ),
);
const yRingHeight = computed(() => tickHitHeight.value + 1);
const xTickY = computed(
  () => displayBottom.value + (narrowPlot.value ? 17 * svgPerPixel.value : 28),
);
const xHitTop = computed(
  () => displayBottom.value + (narrowPlot.value ? 4 * svgPerPixel.value : 9),
);
const xHitWidth = computed(() =>
  narrowPlot.value
    ? Math.min(
        34 * svgPerPixel.value,
        (series[0].points[1].px - series[0].points[0].px) * 0.86,
      )
    : 64,
);
const xHitHeight = computed(() =>
  narrowPlot.value ? 22 * svgPerPixel.value : 29,
);
const xAxisTitleY = computed(() =>
  narrowPlot.value
    ? displayBottom.value + 38 * svgPerPixel.value
    : axesDone.value
      ? displayBottom.value + 55
      : 420,
);
const yAxisTitleX = computed(() => (narrowPlot.value ? 10 : 34));
function tickStyle(axis, value) {
  const highlight = guideTick(axis, value);
  return {
    fontSize:
      tickFont.value +
      (highlight ? Math.min(3, 1.1 * svgPerPixel.value) : 0) +
      "px",
  };
}
// Slots remain the same DragDrop targets. Only their physical size and
// placement change on very narrow screens, where the old percentages gave
// 12–16px-high targets and clipped the placed words.
function slotStyle(name) {
  if (!narrowPlot.value)
    return {
      "x-variable": {
        left: "34.21%",
        top: "89.13%",
        width: "26.97%",
        height: "9.13%",
      },
      "x-unit": {
        left: "63.82%",
        top: "89.13%",
        width: "9.21%",
        height: "9.13%",
      },
      "y-variable": {
        left: "4.47%",
        top: "56.09%",
        width: "25%",
        height: "9.57%",
      },
      "y-unit": {
        left: "4.47%",
        top: "20.65%",
        width: "11.84%",
        height: "9.57%",
      },
    }[name];
  const pctY = (y) => (y / canvasHeight.value) * 100 + "%";
  if (name.startsWith("x-"))
    return {
      left: name === "x-variable" ? "24%" : "73%",
      width: name === "x-variable" ? "46%" : "20%",
      top: pctY(displayBottom.value + 27 * svgPerPixel.value),
      height: "30px",
      fontSize: "10px",
    };
  const variable = name === "y-variable";
  return {
    left: ((yAxisTitleX.value - viewLeft.value) / viewWidth.value) * 100 + "%",
    top: pctY(
      displayTop.value +
        (displayBottom.value - displayTop.value) * (variable ? 0.66 : 0.17),
    ),
    width: variable ? "108px" : "56px",
    height: "26px",
    fontSize: "10px",
  };
}

function svgPoint(event) {
  const matrix = svg.value?.getScreenCTM();
  if (!matrix) return null;
  const point = svg.value.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  const local = point.matrixTransform(matrix.inverse());
  return { x: local.x, y: logicalY(local.y) };
}

// a little slack so points on the axes themselves (x = 0, y = 0) can be clicked
function insidePlot(p) {
  const slack = 10;
  return (
    p.x >= plot.left - slack &&
    p.x <= plot.right + slack &&
    p.y >= plot.top - slack &&
    p.y <= plot.bottom + slack
  );
}

function onPointerMove(event) {
  if (g.guided || phase.value !== "plot" || adjusting.value) return;
  const p = svgPoint(event);
  if (!p || !insidePlot(p)) {
    hideGuides();
    return;
  }
  guideX.value = p.x;
  guideY.value = p.y;
}

function onPointerLeave() {
  if (!g.guided && !adjusting.value) hideGuides();
}

function onSvgClick(event) {
  if (phase.value !== "plot") return;
  if (!g.guided) placeFromCrosshair(event);
  else if (guidedStep.value === "intersection") placeFromGuides(event);
}

// Validate each axis independently. One y-unit occupies different SVG
// distances on different graphs; a fixed radius can accept a wrong value.
// Half a unit is the boundary between adjacent integer grid lines. Keep the
// existing x slack (capped below half the nearest sample spacing).
const yUnitHeight = (plot.bottom - plot.top) / plot.maxY;
const xSpacing = Math.min(
  ...series[0].points
    .slice(1)
    .map((p, i) => Math.abs(p.px - series[0].points[i].px)),
);
const xTolerance = Math.min(g.tolerance, xSpacing * 0.45);
const yTolerance = yUnitHeight * 0.5;

// Fine adjustment for small/touch screens. On the two dense graphs it opens
// directly after an imprecise tap; elsewhere it remains optional.
// These are the student's chosen coordinates, never the target values.
const retryCandidate = ref(null);
const adjusting = ref(false);
const adjustment = ref({ xIndex: 0, y: 0 });
const adjustmentX = computed(
  () => current.value.points[adjustment.value.xIndex],
);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
function candidateAt(p) {
  const points = current.value.points;
  let xIndex = 0;
  for (let i = 1; i < points.length; i++) {
    if (Math.abs(points[i].px - p.x) < Math.abs(points[xIndex].px - p.x))
      xIndex = i;
  }
  return {
    xIndex,
    y: clamp(Math.round((plot.bottom - p.y) / yUnitHeight), 0, plot.maxY),
  };
}
function previewAdjustment(candidate) {
  adjustment.value = { ...candidate };
  guideX.value = adjustmentX.value.px;
  guideY.value = yOf(adjustment.value.y);
}
function openAdjustment() {
  if (phase.value !== "plot" || g.guided) return;
  adjusting.value = true;
  // Start at the student's last tap, or the first x tick and zero. Never
  // initialise from the answer to the highlighted row.
  previewAdjustment(retryCandidate.value ?? { xIndex: 0, y: 0 });
}
function nudgeAdjustment(axis, direction) {
  if (!adjusting.value) return;
  const c = { ...adjustment.value };
  if (axis === "x")
    c.xIndex = clamp(c.xIndex + direction, 0, current.value.points.length - 1);
  else c.y = clamp(c.y + direction, 0, plot.maxY);
  previewAdjustment(c);
}
function closeAdjustment() {
  adjusting.value = false;
  hideGuides();
}
function clearAdjustment() {
  adjusting.value = false;
  retryCandidate.value = null;
}

// Retry feedback is graduated per point. Try using the table before
// providing an explicit numeric clue. No additional saved state is needed.
let crosshairMisses = 0;
function tableRetryHint(xClose, yClose) {
  const xName =
    g.key === "yeast" ? "temperature" : g.key === "plant" ? "day" : "distance";
  const yName =
    g.key === "yeast"
      ? "average circumference"
      : g.key === "plant"
        ? "average height"
        : "average count";
  if (xClose && !yClose) return ` Check the ${yName} on the y-axis.`;
  if (yClose && !xClose) return ` Check the ${xName} on the x-axis.`;
  return " Check both values in the table.";
}
function checkCrosshair(p, offerAdjustment = false, xSlack = xTolerance) {
  const target = context().pt;
  const dx = Math.abs(p.x - target.px);
  const dy = Math.abs(p.y - target.py);
  const xClose = dx <= xSlack;
  const yClose = dy < yTolerance;
  if (!xClose || !yClose) {
    if (offerAdjustment) retryCandidate.value = candidateAt(p);
    crosshairMisses += 1;
    if (crosshairMisses <= 2) {
      say("try-again", "Try again.", tableRetryHint(xClose, yClose));
    } else {
      say(
        "try-again",
        "Try again.",
        messages.hint(context({ dx, dy, xClose, yClose })),
      );
    }
    return;
  }
  plotPoint();
}
function placeFromCrosshair(event) {
  const p = svgPoint(event);
  if (!p) return;
  const touchInput =
    event.pointerType === "touch" ||
    event.pointerType === "pen" ||
    event.sourceCapabilities?.firesTouchEvents ||
    (!event.pointerType &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(any-pointer: coarse)").matches);
  const fineInput = wrapWidth.value < 640 || touchInput;
  // On dense graphs, a finger can cover several y-values. Do not widen the
  // y acceptance band: adjacent numerical values must remain distinct.
  // Give the student a little more horizontal leeway and offer precise
  // adjustment immediately after an imprecise tap, without scoring a miss
  // until they confirm their chosen coordinates.
  const denseInput = fineInput && (g.key === "conniwinks" || g.key === "yeast");
  const matrix = svg.value?.getScreenCTM();
  const screenXScale = matrix ? Math.hypot(matrix.a, matrix.b) : 0;
  const screenYScale = matrix
    ? Math.hypot(matrix.c, matrix.d) * plotYScale.value
    : 0;
  const xSlack =
    denseInput && screenXScale > 0
      ? Math.min(xSpacing * 0.45, Math.max(xTolerance, 24 / screenXScale))
      : xTolerance;
  const edgeX =
    denseInput && screenXScale > 0
      ? Math.max(10, Math.min(xSlack, 8 / screenXScale))
      : 10;
  const edgeY =
    denseInput && screenYScale > 0 ? Math.max(10, 8 / screenYScale) : 10;
  if (
    p.x < plot.left - edgeX ||
    p.x > plot.right + edgeX ||
    p.y < plot.top - edgeY ||
    p.y > plot.bottom + edgeY
  )
    return;
  if (adjusting.value) {
    previewAdjustment(candidateAt(p));
    return;
  }
  const target = context().pt;
  if (
    denseInput &&
    (Math.abs(p.x - target.px) > xSlack ||
      Math.abs(p.y - target.py) >= yTolerance)
  ) {
    retryCandidate.value = candidateAt(p);
    openAdjustment();
    return;
  }
  checkCrosshair(p, fineInput, xSlack);
}
function submitAdjustment() {
  if (!adjusting.value || phase.value !== "plot") return;
  checkCrosshair({ x: adjustmentX.value.px, y: yOf(adjustment.value.y) }, true);
}

let flashTimer = null;
function clearFlash() {
  clearTimeout(flashTimer);
  flashTimer = null;
  flash.value = null;
}
function flashTick(axis, value) {
  clearFlash();
  flash.value = { axis, value };
  flashTimer = setTimeout(clearFlash, 550);
}
onBeforeUnmount(clearFlash);

function guidedRetry(axis, c) {
  if (!workedGuide) {
    sayMessage(
      "try-again",
      axis === "x"
        ? messages.xWrong(c)
        : axis === "y"
          ? messages.yWrong(c)
          : messages.intersectionMiss(c),
    );
    return;
  }
  guidedMisses.value += 1;
  if (axis === "intersection") {
    say(
      "try-again",
      "Try again.",
      guidedMisses.value >= 2
        ? "Click the highlighted crossing."
        : "Click where the dotted lines cross.",
    );
  } else {
    say(
      "try-again",
      "Try again.",
      graphTargetGuide.value
        ? `Choose the highlighted number on the ${axis}-axis.`
        : axis === "x"
          ? "Check the distance in the table."
          : `Check the average count at ${c.pt.x} m.`,
    );
  }
}

function chooseX(value) {
  if (phase.value !== "plot" || guidedStep.value !== "x") return;
  const c = context();
  if (value !== c.pt.x) {
    flashTick("x", value);
    guidedRetry("x", c);
    return;
  }
  if (workedGuide) clearFlash();
  activeX.value = value;
  guideX.value = c.pt.px;
  guidedMisses.value = 0;
  guidedStep.value = "y";
  sayMessage("", messages.xRight(c));
}

function chooseY(value) {
  if (phase.value !== "plot" || guidedStep.value !== "y") return;
  const c = context();
  if (Math.abs(value - c.pt.y) > 0.001) {
    flashTick("y", value);
    guidedRetry("y", c);
    return;
  }
  if (workedGuide) clearFlash();
  activeY.value = value;
  guideY.value = c.pt.py;
  guidedMisses.value = 0;
  guidedStep.value = "intersection";
  sayMessage("", messages.yRight(c));
}

function placeFromGuides(event) {
  if (
    event.target.closest?.(".graph-x-choice, .graph-y-choice, .linegraph-point")
  )
    return;
  const p = svgPoint(event);
  if (!p) return;
  const target = context().pt;
  if (Math.hypot(p.x - target.px, p.y - target.py) > g.tolerance) {
    guidedRetry("intersection", context());
    return;
  }
  finishGuidedPoint();
}

function finishGuidedPoint() {
  if (phase.value !== "plot" || guidedStep.value !== "intersection") return;
  const target = context().pt;
  marker.value = { x: target.px, y: target.py };
  setTimeout(() => (marker.value = null), 280);
  plotPoint();
}

function plotPoint() {
  clearAdjustment();
  crosshairMisses = 0;
  guidedMisses.value = 0;
  const c = context();
  const si = seriesIndex.value;
  plotted.value = plotted.value.map((n, i) => (i === si ? n + 1 : n));
  hideGuides();
  guidedStep.value = "x";

  if (plotted.value[si] < c.n) {
    sayMessage("", g.guided ? messages.pointDone(c) : messages.pointPlotted(c));
    return;
  }
  sayMessage("", messages.connectBegin(context({ i: c.n - 1 })));
}

function join(si, index) {
  if (phase.value !== "connect" || si !== seriesIndex.value) return;
  const order = connected.value[si];
  if (order.includes(index)) return;

  const prepend = order.length > 0 && index === order[0] - 1;
  const append = order.length === 0 || index === order[order.length - 1] + 1;
  const c = context({ i: series[si].points.length - 1 });

  if (!prepend && !append) {
    errorPoint.value = { si, index };
    setTimeout(() => (errorPoint.value = null), 550);
    say("try-again", "Try again.", connectPrompt.value.text);
    return;
  }

  const next = prepend ? [index, ...order] : [...order, index];
  connected.value = connected.value.map((o, i) => (i === si ? next : o));

  if (next.length < series[si].points.length) {
    sayMessage("", messages.connectOk(c));
  } else if (si < series.length - 1) {
    const done = messages.seriesDone?.(c);
    if (done) sayMessage("success", done);
  } else {
    message.value = null; // the completion card takes over
  }
}

const linePoints = (si) =>
  connected.value[si]
    .map(
      (i) => series[si].points[i].px + "," + displayY(series[si].points[i].py),
    )
    .join(" ");

// removing an axis card puts the plotting back to the start
function resetPlot() {
  clearAdjustment();
  if (workedGuide) clearFlash();
  crosshairMisses = 0;
  guidedMisses.value = 0;
  plotted.value = initialPlotted();
  connected.value = initialConnected();
  guidedStep.value = "x";
  hideGuides();
}

watch(axesDone, (done, before) => {
  if (before && !done) {
    resetPlot();
    message.value = null;
  }
});

/* ---------- reset ---------- */

function reset() {
  calculated.value = initialCalculated();
  resetPlot();
  message.value = null;
  previousPlacements = {};
}

/* ---------- axis-slot text scales with the graph ---------- */

const wrap = ref(null);
const fontSize = ref("");
let observer = null;

watch(wrap, (el) => {
  observer?.disconnect();
  if (!el) {
    wrapWidth.value = 0;
    return;
  }
  const measure = () => {
    wrapWidth.value = el.clientWidth;
    fontSize.value = Math.max(9, Math.min(14, el.clientWidth * 0.021)) + "px";
  };
  measure();
  if (typeof ResizeObserver !== "function") return;
  observer = new ResizeObserver(measure);
  observer.observe(el);
});
onBeforeUnmount(() => observer?.disconnect());

function onKey(event, handler) {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    handler();
  }
}

// the last step: lets the page show the end-of-lesson card
const predictionCheck = ref(null);
const predictionComplete = computed(
  () =>
    complete.value &&
    (g.prediction ? (predictionCheck.value?.isComplete ?? false) : true),
);

defineExpose({ complete, predictionComplete });
</script>

<template>
  <Activity
    :name="g.key + '-progress'"
    :complete="complete"
    :state="state"
    @reset="reset"
  >
    <!-- ---------- step 1: the tables ---------- -->
    <div
      ref="tablesArea"
      :class="
        visibleTables.length > 1 ? 'plant-tables-grid spaced-block' : null
      "
    >
      <Card
        v-for="{ table, index: ti } in visibleTables"
        :key="table.heading"
        class="graph-data-card linegraph-data-card"
        :class="[
          g.cardClass,
          { 'plant-condition-card': visibleTables.length > 1 },
        ]"
        :background="{ color: 'bg--card' }"
        :border="{ width: 'lg', radius: 'md' }"
        :shadow="{ size: 'sm' }"
        padding="xl"
        margin="0"
      >
        <p v-if="table.description" v-html="table.description"></p>
        <p
          v-if="!calculated[ti] && table.calculateInstruction"
          class="linegraph-calculate-instruction"
        >
          {{ table.calculateInstruction }}
        </p>
        <h3 class="linegraph-table-title">{{ table.heading }}</h3>

        <div class="graph-table-wrap">
          <table
            class="practice-table graph-data-table linegraph-data-table"
            :aria-label="table.aria"
          >
            <thead>
              <tr>
                <th rowspan="2" scope="col">{{ table.xHeader }}</th>
                <th colspan="4" scope="colgroup">{{ table.groupHeader }}</th>
              </tr>
              <tr>
                <th v-for="trial in table.trials" :key="trial" scope="col">
                  {{ trial }}
                </th>
                <th scope="col">Average</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(row, ri) in table.rows"
                :key="row[0]"
                :class="rowClass(ti, ri)"
                :id="
                  phase === 'plot' && ti === seriesIndex && ri === plotIndex
                    ? g.svgId + '-source-row'
                    : undefined
                "
                :tabindex="
                  phase === 'plot' && ti === seriesIndex && ri === plotIndex
                    ? -1
                    : undefined
                "
              >
                <td
                  v-for="(value, ci) in row"
                  :key="ci"
                  :class="ci === 0 ? sourceCellClass(ti, ri, 'x') : null"
                >
                  {{ value }}
                </td>
                <td
                  class="graph-average-cell"
                  :class="[
                    { calculated: calculated[ti] },
                    sourceCellClass(ti, ri, 'y'),
                  ]"
                >
                  <span>{{
                    calculated[ti] ? formatNumber(series[ti].points[ri].y) : "—"
                  }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="reset-button-container linegraph-average-actions">
          <Button v-if="!calculated[ti]" @click="calculate(ti)">
            Calculate averages
          </Button>
          <span v-else class="linegraph-average-done" role="status"
            >✓ Averages calculated</span
          >
          <button
            v-if="phase === 'plot' && ti === seriesIndex"
            type="button"
            class="linegraph-source-link"
            @click="scrollToSource('graph-action')"
          >
            Back to graph ↓
          </button>
        </div>
      </Card>
    </div>

    <!-- ---------- steps 2-4: label, plot and join ---------- -->
    <div v-if="allCalculated" ref="stage" class="graph-construction-stage">
      <component
        :is="prelabelled ? 'div' : DragDrop"
        ref="axes"
        v-bind="prelabelled ? {} : { name: g.key + '-axes', strict: true }"
        class="graph-construction-grid"
        :class="{ 'linegraph-expanded-grid': axesDone }"
        @incorrect="onAxisIncorrect"
        @change="onAxisChange"
      >
        <!-- Keep the drag bank mounted for saved axis state, but remove its
             layout column once both axes are labelled. -->
        <Card
          v-if="!prelabelled"
          v-show="!axesDone"
          class="graph-control-card"
          :background="{ color: 'bg--surface' }"
          :border="{ width: 'lg', radius: 'md' }"
          :shadow="{ size: 'sm' }"
          padding="lg"
          margin="0"
        >
          <div v-show="!axesDone">
            <p class="linegraph-axis-instruction" v-html="g.axisIntro"></p>
            <div
              class="graph-label-bank"
              data-dd-tray
              aria-label="Line graph axis label and unit cards"
            >
              <DragItem
                v-for="card in g.cards"
                :key="card.name"
                tag="div"
                :name="card.name"
              >
                <Button
                  :accent="{ top: 'lg', color: 'line--info' }"
                  class="axis-card"
                  :class="{ 'linegraph-unit-card': card.unit }"
                  >{{ card.text }}</Button
                >
              </DragItem>
            </div>
          </div>

          <div
            v-if="correction"
            class="linegraph-correction linegraph-axis-correction"
            role="alert"
          >
            <strong>{{ correction.title }}</strong
            >{{ correction.text }}
          </div>
          <p
            v-if="!complete && !axesDone"
            class="linegraph-axis-status"
            role="status"
            aria-live="polite"
          >
            {{ axisStatus }}
          </p>

          <div class="reset-button-container">
            <Button is-reset @click="emit('reset')" />
          </div>
        </Card>

        <Card
          class="graph-stage-card graph-plot-card"
          :class="{ 'linegraph-expanded-card': axesDone }"
          :background="{ color: 'bg--surface' }"
          :border="{ width: 'lg', radius: 'md' }"
          :shadow="{ size: 'sm' }"
          padding="lg"
          margin="0"
        >
          <div v-if="axesDone && plotPrompt" class="linegraph-task-meta">
            <div class="linegraph-worked-progress">
              <strong class="linegraph-worked-step">{{
                plotPrompt.title
              }}</strong>
              <div class="linegraph-worked-bars" aria-hidden="true">
                <span
                  v-for="(_, i) in current.points"
                  :key="i"
                  :class="{
                    'is-done': i < plotIndex,
                    'is-current': i === plotIndex,
                  }"
                />
              </div>
            </div>
          </div>
          <!-- After axis labelling, the graph is the workspace. Progress,
               instructions and table navigation travel with it. -->
          <div v-if="axesDone" class="linegraph-graph-task">
            <p v-if="transitionNote" class="linegraph-transition-note">
              {{ transitionNote.text.trim() }}
            </p>
            <div v-if="actionPrompt" class="linegraph-instruction-row">
              <div
                :id="g.svgId + '-graph-action'"
                class="linegraph-local-action"
                :class="[
                  workedGuide && plotPrompt
                    ? 'linegraph-local-' + guidedStep
                    : '',
                  { 'is-correction': correction },
                ]"
                tabindex="-1"
                role="status"
                aria-live="polite"
                aria-atomic="true"
              >
                <div class="linegraph-action-copy">
                  <template v-if="correction">
                    <strong>{{ correction.title }}</strong>
                    <span>{{ correction.text.trim() }}</span>
                  </template>
                  <template v-else>
                    <strong v-if="connectPrompt?.title">{{
                      connectPrompt.title
                    }}</strong>
                    <span>{{ actionPrompt.text }}</span>
                  </template>
                  <div
                    v-if="plotPrompt?.values.length"
                    class="linegraph-coordinate-pair"
                    aria-label="Values to plot"
                  >
                    <div
                      v-for="coordinate in plotPrompt.values"
                      :key="coordinate.axis"
                      class="linegraph-coordinate-value"
                      :class="[
                        'linegraph-coordinate-' + coordinate.axis,
                        {
                          'is-current-axis':
                            plotPrompt.activeAxis === coordinate.axis,
                        },
                      ]"
                    >
                      <span
                        >{{ coordinate.source }} ·
                        {{ coordinate.axis }}-axis</span
                      >
                      <strong>{{ coordinate.value }}</strong>
                    </div>
                  </div>
                </div>
              </div>
              <div v-if="plotPrompt" class="linegraph-task-links">
                <button
                  type="button"
                  class="linegraph-source-link"
                  @click="scrollToSource('source-row')"
                >
                  ↑ View table row
                </button>
                <button
                  v-if="!g.guided && !adjusting"
                  type="button"
                  class="linegraph-source-link linegraph-adjust-link"
                  @click="openAdjustment"
                >
                  {{ retryCandidate ? "Adjust point" : "Point controls" }}
                </button>
              </div>
            </div>
            <div
              v-if="adjusting && plotPrompt"
              class="linegraph-fine-adjust"
              role="group"
              aria-label="Adjust the point"
            >
              <p>Use + or − to move the point. Select Plot point.</p>
              <div class="linegraph-adjust-controls">
                <div class="linegraph-adjust-axis">
                  <span>x-axis</span>
                  <div class="linegraph-adjust-stepper">
                    <button
                      type="button"
                      aria-label="Previous x-value"
                      :disabled="adjustment.xIndex === 0"
                      @click="nudgeAdjustment('x', -1)"
                    >
                      −
                    </button>
                    <strong aria-live="polite">{{ adjustmentX.x }}</strong>
                    <button
                      type="button"
                      aria-label="Next x-value"
                      :disabled="
                        adjustment.xIndex === current.points.length - 1
                      "
                      @click="nudgeAdjustment('x', 1)"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div class="linegraph-adjust-axis">
                  <span>y-axis</span>
                  <div class="linegraph-adjust-stepper">
                    <button
                      type="button"
                      aria-label="Decrease y-value"
                      :disabled="adjustment.y === 0"
                      @click="nudgeAdjustment('y', -1)"
                    >
                      −
                    </button>
                    <strong aria-live="polite">{{ adjustment.y }}</strong>
                    <button
                      type="button"
                      aria-label="Increase y-value"
                      :disabled="adjustment.y === plot.maxY"
                      @click="nudgeAdjustment('y', 1)"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
              <div class="linegraph-adjust-actions">
                <button
                  type="button"
                  class="linegraph-source-link"
                  @click="closeAdjustment"
                >
                  Cancel
                </button>
                <Button @click="submitAdjustment">Plot point</Button>
              </div>
            </div>
          </div>
          <div class="graph-stage-heading">
            <div>
              <h3>{{ g.graphTitle }}</h3>
            </div>
          </div>

          <div
            v-if="multi"
            class="graph-legend"
            aria-label="Watering condition key"
          >
            <strong v-if="carriedCount" class="linegraph-key-label">Key</strong>
            <span
              v-for="s in series"
              :key="s.key"
              class="graph-legend-item"
              :class="{
                'is-active':
                  (phase === 'plot' || phase === 'connect') &&
                  s.key === current.key,
              }"
            >
              <span
                class="graph-swatch"
                :class="s.swatch"
                aria-hidden="true"
              ></span>
              {{ s.label }}
            </span>
          </div>

          <div ref="wrap" class="graph-svg-wrap" :style="{ fontSize }">
            <svg
              :id="g.svgId"
              ref="svg"
              class="graph-svg linegraph-chart"
              :data-phase="phase"
              :style="{
                '--linegraph-tick-size': tickFont + 'px',
                '--linegraph-axis-size': axisFont + 'px',
              }"
              :class="{ 'linegraph-worked-svg': workedGuide }"
              :viewBox="`${viewLeft} 0 ${viewWidth} ${canvasHeight}`"
              role="img"
              :aria-label="g.svgAria"
              @click="onSvgClick"
              @pointermove="onPointerMove"
              @pointerleave="onPointerLeave"
              @pointercancel="onPointerLeave"
            >
              <rect
                :x="viewLeft"
                y="0"
                :width="viewWidth"
                :height="canvasHeight"
                rx="18"
                fill="white"
              />

              <g aria-hidden="true">
                <line
                  v-for="tick in yTicks"
                  :key="'grid' + tick.value"
                  class="graph-grid-line"
                  :x1="plot.left"
                  :x2="plot.right"
                  :y1="displayY(tick.y)"
                  :y2="displayY(tick.y)"
                />
              </g>

              <!-- y-axis numbers (buttons when guided) -->
              <g>
                <template v-for="tick in yTicks" :key="'y' + tick.value">
                  <template v-if="tick.labelled">
                    <g
                      v-if="g.guided && phase === 'plot'"
                      class="graph-y-choice"
                      :class="{
                        active: activeY === tick.value,
                        'linegraph-guided-target': guideTick('y', tick.value),
                        'try-again':
                          flash?.axis === 'y' && flash.value === tick.value,
                      }"
                      tabindex="0"
                      role="button"
                      :aria-label="`Choose ${tick.value} on the y-axis`"
                      @click="chooseY(tick.value)"
                      @keydown="onKey($event, () => chooseY(tick.value))"
                    >
                      <rect
                        class="graph-y-hit"
                        fill="transparent"
                        x="68"
                        :y="displayY(tick.y) - tickHitHeight / 2"
                        width="48"
                        :height="tickHitHeight"
                        rx="6"
                      />
                      <rect
                        v-if="guideTick('y', tick.value)"
                        class="linegraph-target-ring linegraph-target-y"
                        x="72"
                        :y="displayY(tick.y) - yRingHeight / 2"
                        width="44"
                        :height="yRingHeight"
                        rx="7"
                        aria-hidden="true"
                      />
                      <text
                        class="tick-label"
                        :style="tickStyle('y', tick.value)"
                        x="103"
                        :y="displayY(tick.y)"
                        dy=".34em"
                        text-anchor="end"
                      >
                        {{ tick.value }}
                      </text>
                    </g>
                    <text
                      v-else
                      class="tick-label"
                      :style="tickStyle('y', tick.value)"
                      x="103"
                      :y="displayY(tick.y)"
                      dy=".34em"
                      text-anchor="end"
                    >
                      {{ tick.value }}
                    </text>
                  </template>
                </template>
              </g>

              <!-- x-axis values (buttons when guided) -->
              <g>
                <template v-for="(point, i) in series[0].points" :key="'x' + i">
                  <g
                    v-if="g.guided && phase === 'plot'"
                    class="graph-x-choice"
                    :class="{
                      active: activeX === point.x,
                      'linegraph-guided-target': guideTick('x', point.x),
                      complete: phase !== 'waiting' && i < plotted[0],
                      'try-again':
                        flash?.axis === 'x' && flash.value === point.x,
                    }"
                    tabindex="0"
                    role="button"
                    :aria-label="`Choose ${point.x} on the x-axis`"
                    @click="chooseX(point.x)"
                    @keydown="onKey($event, () => chooseX(point.x))"
                  >
                    <rect
                      class="graph-x-hit"
                      fill="transparent"
                      :x="point.px - xHitWidth / 2"
                      :y="xHitTop"
                      :width="xHitWidth"
                      :height="xHitHeight"
                      rx="6"
                    />
                    <rect
                      v-if="guideTick('x', point.x)"
                      class="linegraph-target-ring linegraph-target-x"
                      :x="point.px - xHitWidth / 2 + 3"
                      :y="xHitTop + 1"
                      :width="xHitWidth - 6"
                      :height="xHitHeight - 2"
                      rx="8"
                      aria-hidden="true"
                    />
                    <text
                      class="tick-label"
                      :style="tickStyle('x', point.x)"
                      :x="point.px"
                      :y="xTickY"
                      text-anchor="middle"
                    >
                      {{ point.x }}
                    </text>
                  </g>
                  <text
                    v-else
                    class="tick-label"
                    :style="tickStyle('x', point.x)"
                    :class="{
                      'linegraph-tick-complete':
                        g.guided && axesDone && i < plotted[0],
                    }"
                    :x="point.px"
                    :y="xTickY"
                    text-anchor="middle"
                  >
                    {{ point.x }}
                  </text>
                </template>
              </g>

              <line
                class="graph-axis"
                :x1="plot.left"
                :y1="displayBottom"
                :x2="g.axisEnd.x"
                :y2="displayBottom"
              />
              <line
                class="graph-axis"
                :x1="plot.left"
                :y1="displayBottom"
                :x2="plot.left"
                :y2="displayY(g.axisEnd.y)"
              />

              <text
                v-if="axisReady('x')"
                class="axis-label graph-final-axis-label visible"
                :style="{ fontSize: axisFont + 'px' }"
                :x="g.xLabelX"
                :y="xAxisTitleY"
                text-anchor="middle"
              >
                {{ g.xLabel }}
              </text>
              <text
                v-if="axisReady('y')"
                class="axis-label graph-final-axis-label visible"
                :style="{ fontSize: axisFont + 'px' }"
                :x="yAxisTitleX"
                :y="displayMiddle"
                text-anchor="middle"
                :transform="`rotate(-90 ${yAxisTitleX} ${displayMiddle})`"
              >
                {{ g.yLabel }}
              </text>

              <line
                v-if="guideX !== null"
                class="graph-guide visible"
                :class="{
                  'linegraph-worked-x-guide': workedGuide && sourceGuide,
                }"
                :x1="guideX ?? 0"
                :x2="guideX ?? 0"
                :y1="displayY(plot.top)"
                :y2="displayBottom"
              />
              <line
                v-if="guideY !== null"
                class="graph-guide visible"
                :x1="plot.left"
                :x2="plot.right"
                :y1="displayY(guideY ?? plot.bottom)"
                :y2="displayY(guideY ?? plot.bottom)"
              />
              <circle
                v-if="g.guided && marker"
                class="graph-intersection-point visible"
                :cx="marker?.x ?? 0"
                :cy="displayY(marker?.y ?? plot.bottom)"
                r="8"
              />

              <circle
                v-if="adjusting && plotPrompt"
                class="linegraph-adjust-marker"
                aria-hidden="true"
                :cx="adjustmentX.px"
                :cy="displayY(yOf(adjustment.y))"
                r="9"
              />

              <!-- The target is decorative: clicks still use the actual SVG
                   coordinates and the original tolerance. Keyboard users can
                   activate the intersection once both axis values are chosen. -->
              <g
                v-if="
                  workedGuide &&
                  phase === 'plot' &&
                  guidedStep === 'intersection' &&
                  targetPoint
                "
              >
                <circle
                  v-if="graphTargetGuide"
                  class="linegraph-target-ring linegraph-target-crossing"
                  :cx="targetPoint.px"
                  :cy="displayY(targetPoint.py)"
                  r="16"
                  aria-hidden="true"
                />
                <circle
                  class="linegraph-intersection-hit"
                  :cx="targetPoint.px"
                  :cy="displayY(targetPoint.py)"
                  r="18"
                  tabindex="0"
                  role="button"
                  aria-label="Plot where the dotted lines cross"
                  @click.stop="placeFromGuides"
                  @keydown="onKey($event, finishGuidedPoint)"
                />
              </g>

              <polyline
                v-for="(s, si) in series"
                :key="'line' + si"
                class="linegraph-path"
                fill="none"
                :class="s.className"
                :points="linePoints(si)"
              />
              <g v-for="(s, si) in series" :key="'points' + si">
                <template v-for="(point, i) in s.points" :key="i">
                  <circle
                    v-if="phase !== 'waiting' && i < plotted[si]"
                    class="linegraph-point"
                    :class="[
                      s.pointClass,
                      {
                        connectable: phase === 'connect' && si === seriesIndex,
                        connected: connected[si].includes(i),
                        'connect-error':
                          errorPoint?.si === si && errorPoint.index === i,
                      },
                    ]"
                    :cx="point.px"
                    :cy="displayY(point.py)"
                    r="8"
                    :tabindex="
                      phase === 'connect' && si === seriesIndex ? 0 : null
                    "
                    :role="
                      phase === 'connect' && si === seriesIndex
                        ? 'button'
                        : null
                    "
                    :aria-label="
                      messages.aria({ ...context(), series: s, pt: point }) +
                      (phase === 'connect' && si === seriesIndex
                        ? '. Click to connect this point.'
                        : '')
                    "
                    :style="{
                      pointerEvents:
                        phase === 'connect' && si === seriesIndex
                          ? 'auto'
                          : 'none',
                    }"
                    @click.stop="join(si, i)"
                    @keydown="onKey($event, () => join(si, i))"
                  />
                </template>
              </g>
            </svg>

            <!-- HTML drop slots laid over the axis-label positions (see .axis-slot in lesson4.css) -->
            <template v-if="!prelabelled">
              <DropSlot
                v-show="!axisReady('x')"
                name="x-variable"
                :answer="g.slots.xVariable"
                class="axis-slot"
                :class="{
                  'axis-complete': axisReady('x'),
                  'linegraph-slot-filled':
                    placements['x-variable'] === g.slots.xVariable,
                }"
                :style="slotStyle('x-variable')"
                aria-label="Drop the x-axis variable here"
              >
                x-axis label
              </DropSlot>
              <DropSlot
                v-show="!axisReady('x')"
                name="x-unit"
                :answer="g.slots.xUnit"
                class="axis-slot"
                :class="{
                  'axis-complete': axisReady('x'),
                  'linegraph-slot-filled':
                    placements['x-unit'] === g.slots.xUnit,
                }"
                :style="slotStyle('x-unit')"
                aria-label="Drop the x-axis unit here"
              >
                Unit
              </DropSlot>
              <DropSlot
                v-show="!axisReady('y')"
                name="y-variable"
                :answer="g.slots.yVariable"
                class="axis-slot axis-slot-y"
                :class="{
                  'axis-complete': axisReady('y'),
                  'linegraph-slot-filled':
                    placements['y-variable'] === g.slots.yVariable,
                }"
                :style="slotStyle('y-variable')"
                aria-label="Drop the y-axis variable here"
              >
                y-axis label
              </DropSlot>
              <DropSlot
                v-show="!axisReady('y')"
                name="y-unit"
                :answer="g.slots.yUnit"
                class="axis-slot axis-slot-y"
                :class="{
                  'axis-complete': axisReady('y'),
                  'linegraph-slot-filled':
                    placements['y-unit'] === g.slots.yUnit,
                }"
                :style="slotStyle('y-unit')"
                aria-label="Drop the y-axis unit here"
              >
                Unit
              </DropSlot>
            </template>
          </div>
          <div v-if="axesDone" class="linegraph-graph-footer">
            <div
              v-if="complete"
              class="challenge-complete linegraph-finished-note"
              role="status"
            >
              {{ messages.completeHint || g.completeMessage.text.trim() }}
            </div>
            <div class="reset-button-container">
              <Button is-reset @click="emit('reset')" />
            </div>
          </div>
        </Card>
      </component>
    </div>

    <!-- ---------- step 5: interpret ---------- -->
    <PredictionCheck
      v-if="complete && g.prediction"
      ref="predictionCheck"
      :name="g.key + '-prediction'"
      :prediction="g.prediction.text"
      :answer="g.prediction.answer"
      :incorrect-title="g.prediction.incorrectTitle"
      :incorrect-text="g.prediction.incorrectText"
      :correct-title="g.prediction.correctTitle ?? ''"
      :correct-text="g.prediction.correctText ?? ''"
    />
  </Activity>
</template>

<style scoped>
/* Graph paint belongs to this component, not a particular SVG ID or route.
   The interactive areas are transparent until a student selects a value. */
.linegraph-chart {
  display: block;
  width: 100%;
  height: auto;
  max-width: 100%;
}
.linegraph-chart text {
  font-family: "DM Sans", Arial, sans-serif;
  fill: var(--text, #30332f);
}
.linegraph-chart .graph-grid-line {
  stroke: rgba(48, 51, 47, 0.16);
  stroke-width: 1;
}
.linegraph-chart .graph-axis {
  stroke: var(--charcoal, #30332f);
  stroke-width: 3;
  stroke-linecap: round;
}
.linegraph-chart .tick-label {
  font-size: var(--linegraph-tick-size, 14px);
  font-weight: var(--font-weight--bold);
}
.linegraph-chart .axis-label {
  font-size: var(--linegraph-axis-size, 15px);
  font-weight: var(--font-weight--bold);
}
.linegraph-chart .graph-x-hit,
.linegraph-chart .graph-y-hit {
  fill: transparent;
  pointer-events: all;
}
.linegraph-chart .graph-x-choice,
.linegraph-chart .graph-y-choice {
  cursor: pointer;
}
.linegraph-chart .graph-x-choice.active .graph-x-hit,
.linegraph-chart .graph-y-choice.active .graph-y-hit {
  fill: rgba(255, 205, 29, 0.22);
}
@media (hover: hover) {
  .linegraph-chart .graph-x-choice:hover .graph-x-hit,
  .linegraph-chart .graph-y-choice:hover .graph-y-hit {
    fill: rgba(255, 205, 29, 0.22);
  }
}
.linegraph-chart .graph-x-choice.active text,
.linegraph-chart .graph-y-choice.active text {
  fill: var(--bg--accent--strong);
  font-weight: var(--font-weight--extrabold);
}
.linegraph-chart .graph-x-choice.complete text,
.linegraph-chart .linegraph-tick-complete {
  fill: #00845d;
  font-weight: var(--font-weight--extrabold);
}
.linegraph-chart .graph-x-choice.try-again .graph-x-hit,
.linegraph-chart .graph-y-choice.try-again .graph-y-hit {
  fill: rgba(255, 109, 58, 0.24);
  stroke: var(--line--danger);
  stroke-width: 2;
}
.linegraph-chart .graph-x-choice.try-again text,
.linegraph-chart .graph-y-choice.try-again text {
  fill: #a34320;
  font-weight: var(--font-weight--extrabold);
}
.linegraph-chart .graph-guide {
  stroke: var(--line--accent);
  stroke-width: 2.5;
  stroke-dasharray: 8 7;
  opacity: 0.82;
  pointer-events: none;
}
.linegraph-chart .graph-guide.linegraph-worked-x-guide {
  stroke: #bd8611;
}
.linegraph-chart .graph-intersection-point {
  fill: var(--bg--danger--strong);
  stroke: var(--line);
  stroke-width: 3;
  pointer-events: none;
}
.linegraph-chart .linegraph-path {
  fill: none;
  stroke: var(--line--accent);
  stroke-width: 5;
  stroke-linecap: round;
  stroke-linejoin: round;
  pointer-events: none;
}
.linegraph-chart .linegraph-point {
  fill: var(--bg--danger--strong);
  stroke: var(--line);
  stroke-width: 3;
  transform-box: fill-box;
  transform-origin: center;
  animation: graphPointPop 0.35s ease-out;
}
.linegraph-chart .linegraph-point.connectable {
  cursor: pointer;
}
.linegraph-chart .linegraph-point.connectable:is(:hover, :focus-visible) {
  fill: var(--bg--highlight--strong);
  stroke: var(--line--accent);
  outline: none;
}
.linegraph-chart .linegraph-point.connected {
  fill: var(--bg--success);
  stroke: var(--line--success);
  stroke-width: 4;
}
.linegraph-chart .linegraph-point.connect-error {
  fill: var(--bg--danger);
  stroke: var(--line--danger);
  stroke-width: 4;
}
.linegraph-chart .plant-line-100 {
  stroke: var(--line--accent);
}
.linegraph-chart .plant-line-300 {
  stroke: var(--line--success);
}
.linegraph-chart .plant-point-100 {
  fill: var(--bg--accent--alt);
  stroke: var(--line--accent);
}
.linegraph-chart .plant-point-300 {
  fill: var(--bg--highlight--alt);
  stroke: var(--line--success);
}
.linegraph-chart .plant-point-100.connected {
  fill: var(--bg--accent--strong);
  stroke: var(--line--accent);
}
.linegraph-chart .plant-point-300.connected {
  fill: var(--bg--success--strong);
  stroke: var(--line--success);
}
.linegraph-chart .plant-point-100.connect-error,
.linegraph-chart .plant-point-300.connect-error {
  fill: var(--soft-orange);
  stroke: var(--line--danger);
}
.linegraph-chart[data-phase="plot"]:not(.linegraph-worked-svg) {
  cursor: crosshair;
  touch-action: pan-y pinch-zoom;
}
@media (prefers-reduced-motion: reduce) {
  .linegraph-chart .linegraph-point {
    animation: none;
  }
}
/* Slots stay registered for saved progress. Keep text and drop targets centred
   with the existing DragDrop transform, and keep the graph from overflowing. */
.graph-svg-wrap {
  position: relative;
  min-width: 0;
}
.graph-svg-wrap .axis-slot {
  overflow-wrap: anywhere;
}
.graph-svg-wrap .axis-slot :deep([data-dd-item]) {
  white-space: normal;
  overflow-wrap: anywhere;
  line-height: 1.12;
}
.graph-svg-wrap .axis-slot.axis-complete {
  display: none;
}
.graph-svg-wrap .axis-slot-y {
  --translate-x: -50%;
  --translate-y: -50%;
  --rotation: -90deg;
}

/* Keep the table and axis bank quiet until an action actually needs feedback. */
.linegraph-average-actions {
  margin-top: var(--margin--lg);
  margin-bottom: 0;
}
.linegraph-average-done {
  color: #176447;
  font-weight: var(--font-weight--bold);
  font-size: var(--font-size--sm);
  display: inline-block;
  padding: var(--padding--sm) 0;
}
.linegraph-action-prompt {
  margin-bottom: var(--margin--md);
}
.linegraph-transition-note {
  margin: 0 0 var(--margin--md);
  font-size: var(--font-size--sm);
  line-height: 1.45;
  color: var(--text);
  padding-bottom: var(--padding--sm);
  border-bottom: var(--border-width--sm) solid rgba(48, 51, 47, 0.2);
}
.linegraph-correction {
  margin-top: var(--margin--md);
  padding: var(--padding--sm) var(--padding--md);
  border-left: var(--border-width--lg) solid var(--line--danger);
  background: var(--bg--danger);
  border-radius: 6px;
  font-size: var(--font-size--sm);
  line-height: 1.45;
}
.linegraph-correction strong {
  display: block;
  margin-bottom: 2px;
}
/* Correct placements get local visual feedback; keep the spoken confirmation
   for assistive technology without adding another instruction on screen. */
.linegraph-axis-status {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}
.axis-slot.linegraph-slot-filled:not(.axis-complete) {
  background: var(--bg--success);
  border-color: var(--line--success);
  border-style: solid;
  animation: linegraph-slot-confirm 0.55s ease-out;
}
.graph-final-axis-label.visible {
  animation: linegraph-axis-confirm 0.65s ease-out;
}
@keyframes linegraph-slot-confirm {
  0%,
  25% {
    box-shadow: 0 0 0 4px rgba(0, 185, 130, 0.28);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(0, 185, 130, 0);
  }
}
@keyframes linegraph-axis-confirm {
  0%,
  30% {
    fill: #00845d;
  }
  100% {
    fill: var(--text);
  }
}
.linegraph-action-prompt .linegraph-point-step {
  color: var(--text--muted);
  font-size: var(--font-size--sm);
  letter-spacing: 0.015em;
  margin: 0 0 var(--margin--sm);
}
.linegraph-coordinate-pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space--sm);
  margin: 0 0 var(--margin--md);
}
.linegraph-coordinate-value {
  min-width: 0;
  border: var(--border-width--sm) solid rgba(48, 51, 47, 0.22);
  background: rgba(255, 255, 255, 0.7);
  border-radius: var(--radius--sm);
  text-align: center;
  padding: var(--padding--sm) var(--space--xs);
}
.linegraph-coordinate-value span {
  display: block;
  font-size: var(--font-size--xs);
  color: var(--text--muted);
}
.linegraph-coordinate-value strong {
  display: block;
  color: var(--text);
  font-size: var(--font-size--xl);
  line-height: 1.25;
  margin: 2px 0 0;
  font-variant-numeric: tabular-nums;
}
/* Distance and Average stay colour-linked to the graph cues. The text
   prompt names the source column; no extra letters beside the numbers. */
.linegraph-coordinate-x,
.linegraph-source-x {
  --source-fill: #ffe8a0;
  --source-active-fill: #ffdf7b;
  --source-edge: #bd8611;
  --source-ink: #684600;
}
.linegraph-coordinate-y,
.linegraph-source-y {
  --source-fill: #e6d9ff;
  --source-active-fill: #dac8fa;
  --source-edge: #7955d1;
  --source-ink: #4a2998;
}
.linegraph-coordinate-value.linegraph-coordinate-x,
.linegraph-coordinate-value.linegraph-coordinate-y {
  background: var(--source-fill);
  border-color: var(--source-edge);
}
.linegraph-coordinate-value.is-current-axis {
  box-shadow: inset 0 0 0 2px var(--source-edge);
  animation: linegraph-source-cue 1.25s ease-out;
}
.linegraph-coordinate-value span {
  color: var(--source-ink);
  font-weight: 650;
}
.linegraph-source-link {
  display: block;
  margin: var(--margin--sm) 0 0;
  padding: var(--space--xs) 0;
  background: none;
  border: 0;
  color: #31545f;
  text-decoration: underline;
  text-underline-offset: 3px;
  font: inherit;
  font-size: var(--font-size--sm);
  font-weight: 650;
  cursor: pointer;
  box-shadow: none;
}
.linegraph-source-link:hover {
  color: #172d34;
}
.linegraph-source-link:focus-visible {
  outline: 2px solid #31545f;
  outline-offset: 3px;
  border-radius: 3px;
}
.linegraph-average-actions .linegraph-source-link {
  margin: 0 auto;
}
@keyframes linegraph-source-cue {
  0%,
  100% {
    box-shadow: inset 0 0 0 3px var(--source-edge);
  }
  45% {
    box-shadow: inset 0 0 0 4px var(--source-edge);
  }
}
.linegraph-action-prompt .linegraph-current-action {
  display: block;
  font-weight: var(--font-weight--bold);
  color: var(--text);
  line-height: 1.45;
}
@media (prefers-reduced-motion: reduce) {
  .axis-slot.linegraph-slot-filled:not(.axis-complete),
  .graph-final-axis-label.visible {
    animation: none;
  }
}
.linegraph-finished-note {
  font-weight: var(--font-weight--medium);
}

/* Trial 19: compact, aligned plotting workspace. The drag bank and slots
   remain mounted; only the post-labelling canvas gets a shallower geometry. */
.graph-construction-grid.linegraph-expanded-grid[class] {
  grid-template-columns: minmax(0, 1fr);
}
.graph-construction-grid.linegraph-expanded-grid > .graph-plot-card {
  grid-column: 1 / -1;
}
.linegraph-expanded-card {
  min-width: 0;
  padding: var(--padding--lg) var(--padding--xl) var(--padding--md);
}
.linegraph-expanded-card .graph-svg-wrap,
.linegraph-expanded-card .graph-stage-heading,
.linegraph-expanded-card .graph-legend,
.linegraph-task-meta,
.linegraph-graph-task,
.linegraph-graph-footer {
  max-width: 960px;
  margin-inline: auto;
}
.linegraph-task-meta {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space--sm) var(--space--md);
  margin-block: 0 var(--margin--sm);
}
.linegraph-axis-instruction {
  margin: 0 0 var(--margin--md);
  line-height: 1.45;
  font-weight: 650;
}
.linegraph-calculate-instruction {
  margin: 0 0 var(--margin--md);
}
.linegraph-expanded-card .graph-stage-heading {
  margin-block: 0 var(--margin--sm);
}
.linegraph-expanded-card .graph-stage-heading h3 {
  font-size: clamp(0.95rem, 1.6vw, 1.12rem);
  line-height: 1.35;
}
.linegraph-expanded-card .graph-stage-heading .graph-badge {
  position: static;
  align-self: center;
}
.linegraph-expanded-card .graph-legend {
  justify-content: center;
  margin-block: 0 var(--margin--sm);
}
.linegraph-key-label {
  font-size: var(--font-size--sm);
  color: var(--text);
  align-self: center;
}
.linegraph-instruction-row {
  display: flex;
  align-items: stretch;
  gap: var(--space--md);
  margin-bottom: 2px;
}
.linegraph-instruction-row .linegraph-local-action {
  flex: 1;
  min-width: 0;
}
.linegraph-instruction-row .linegraph-source-link {
  align-self: center;
  flex: 0 0 auto;
  margin: 0;
  padding: var(--padding--sm) 2px;
  white-space: nowrap;
}
/* An active tick is a compact selection, not a block behind the axis title. */
.linegraph-expanded-card .graph-x-choice.active .graph-x-hit {
  stroke: #bd8611;
  stroke-width: 1.5;
}
.linegraph-expanded-card .graph-y-choice.active .graph-y-hit {
  stroke: #7955d1;
  stroke-width: 1.5;
}
.linegraph-expanded-card .graph-x-choice:focus,
.linegraph-expanded-card .graph-y-choice:focus {
  outline: none;
}
.linegraph-expanded-card .graph-x-choice:focus-visible .graph-x-hit,
.linegraph-expanded-card .graph-y-choice:focus-visible .graph-y-hit {
  stroke: #31545f;
  stroke-width: 2.5;
}
.linegraph-worked-progress {
  display: flex;
  align-items: center;
  gap: var(--space--md);
  min-width: 0;
  margin: 0;
}
.linegraph-worked-step {
  display: block;
  font-size: var(--font-size--sm);
  color: var(--text);
  white-space: nowrap;
}
.linegraph-worked-bars {
  display: flex;
  gap: var(--space--xs);
  width: clamp(62px, 10vw, 112px);
  margin: 0;
}
.linegraph-action-copy {
  flex: 1;
  min-width: 0;
}
.linegraph-action-copy > strong {
  display: block;
  margin-bottom: 2px;
}
.linegraph-graph-footer .reset-button-container {
  margin: 0;
  padding: 0;
  display: flex;
  justify-content: center;
}
.linegraph-graph-footer .linegraph-finished-note {
  margin: 0;
}
.linegraph-graph-footer {
  display: flex;
  flex-direction: column;
  gap: var(--space--lg);
}
@media (max-width: 600px) {
  .linegraph-expanded-card {
    padding: var(--padding--md) var(--padding--md) var(--padding--md);
  }
  .linegraph-task-meta {
    gap: var(--space--sm) var(--space--sm);
    justify-content: flex-end;
  }
  .linegraph-worked-progress {
    gap: var(--space--sm);
  }
  .linegraph-worked-step {
    font-size: var(--font-size--sm);
  }
  .linegraph-worked-bars {
    width: 56px;
  }
  .linegraph-instruction-row {
    flex-direction: column;
    gap: 2px;
  }
  .linegraph-instruction-row .linegraph-source-link {
    align-self: flex-end;
    font-size: var(--font-size--sm);
  }
  .linegraph-expanded-card .graph-stage-heading {
    flex-wrap: wrap;
  }
}
/* One gentle target at a time; table colours remain useful as the direct
   target is withdrawn. */
.linegraph-worked-bars span {
  flex: 1;
  height: 6px;
  border-radius: 5px;
  background: #e2e5e1;
}
.linegraph-worked-bars span.is-done {
  background: #26946e;
}
.linegraph-worked-bars span.is-current {
  background: #e6af26;
}
.linegraph-local-action {
  display: flex;
  align-items: center;
  gap: var(--space--sm);
  min-height: 42px;
  padding: var(--padding--sm) var(--padding--md);
  margin: 0;
  border-radius: 7px;
  background: #f4f7f6;
  border-left: var(--border-width--lg) solid #698378;
  font-weight: 650;
  font-size: var(--font-size--sm);
  line-height: 1.4;
  color: #30332f;
}
.linegraph-local-x {
  border-left-color: #bd8611;
}
.linegraph-local-y {
  border-left-color: #7955d1;
}
.linegraph-local-action.is-correction {
  background: #fff0df;
  border-left-color: #c86b24;
}
.linegraph-local-action:focus-visible {
  outline: 2px solid #31545f;
  outline-offset: 3px;
}
.linegraph-target-ring {
  pointer-events: none;
  stroke-width: 2.5;
  animation: linegraph-target-breathe 1.7s ease-in-out infinite;
}
.linegraph-target-x {
  fill: #fff0b0;
  stroke: #bd8611;
}
.linegraph-target-y {
  fill: #ece1ff;
  stroke: #7955d1;
}
.linegraph-target-crossing {
  fill: #fff0b0;
  fill-opacity: 0.35;
  stroke: #bd8611;
}
.linegraph-worked-svg .linegraph-guided-target .tick-label {
  font-weight: 850;
  font-size: min(30px, calc(var(--linegraph-tick-size, 14px) + 3px));
}
.linegraph-worked-svg .graph-y-choice.linegraph-guided-target .tick-label {
  fill: #4a2998;
}
.linegraph-worked-svg .graph-x-choice.linegraph-guided-target .tick-label {
  fill: #684600;
}
.linegraph-chart .graph-guide.linegraph-worked-x-guide {
  stroke: #bd8611;
}
.linegraph-intersection-hit {
  fill: transparent;
  cursor: pointer;
  pointer-events: all;
}
.linegraph-intersection-hit:focus-visible {
  stroke: #31545f;
  stroke-width: 3;
  outline: none;
}
@keyframes linegraph-target-breathe {
  0%,
  100% {
    stroke-opacity: 0.72;
    stroke-width: 2.5;
  }
  50% {
    stroke-opacity: 1;
    stroke-width: 5;
  }
}
@media (max-width: 700px) {
  .linegraph-local-action {
    min-height: 42px;
    font-size: var(--font-size--sm);
  }
}
@media (prefers-reduced-motion: reduce) {
  .linegraph-target-ring {
    animation: none;
    stroke-opacity: 1;
  }
}

/* Keep the badge on the right without pushing the title off-centre */
.graph-stage-heading .graph-badge {
  position: absolute;
  top: 0;
  right: 0;
}
.graph-badge {
  flex: 0 0 auto;
  padding: var(--padding--sm) var(--padding--md);
  background: var(--bg--highlight);
  border: var(--border--md);
  border-radius: var(--radius--pill);
  font-size: var(--font-size--xs);
  font-weight: var(--font-weight--bold);
  text-transform: uppercase;
  letter-spacing: var(--letter-spacing--sm);
}
.challenge-complete {
  margin-top: var(--margin--lg);
  padding: var(--padding--lg);
  background: var(--bg--success);
  border: var(--border--md);
  border-radius: var(--radius--sm);
  font-weight: var(--font-weight--bold);
  line-height: 1.45;
}

.graph-data-table :deep(tr.graph-current-row td) {
  background: var(--bg--highlight);
  font-weight: var(--font-weight--extrabold);
}
/* The calculated average has its own green rule in graphs.css. The active
   row takes precedence, including that cell, throughout all four activities. */
.linegraph-data-table tr.graph-current-row > td.graph-average-cell.calculated {
  background: var(--bg--highlight);
  animation: none;
}
/* The whole current row stays yellow. During the table scaffold, soften
   the trial cells so the two coordinate sources stand out without extra tags. */
.linegraph-data-table tr.graph-current-row.linegraph-source-row > td {
  background: #fff6d7;
}
.linegraph-data-table
  tr.graph-current-row.linegraph-source-row
  > td.linegraph-source-x,
.linegraph-data-table
  tr.graph-current-row.linegraph-source-row
  > td.graph-average-cell.linegraph-source-y {
  background: var(--source-fill);
  box-shadow: inset 0 0 0 2px var(--source-edge);
  color: var(--source-ink);
  font-weight: var(--font-weight--extrabold);
}
.linegraph-data-table
  tr.graph-current-row.linegraph-source-row
  > td.linegraph-source-active:is(.linegraph-source-x, .linegraph-source-y) {
  background: var(--source-active-fill);
  box-shadow: inset 0 0 0 3px var(--source-edge);
  animation: linegraph-source-cue 1.25s ease-out;
}

.plant-tables-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space--lg);
  align-items: start;
}

.plant-condition-card {
  min-width: 0;
  margin: 0;
}

.plant-condition-card .graph-data-table {
  width: 100%;
  min-width: 0;
  table-layout: fixed;
}

.plant-condition-card .graph-data-table :deep(th),
.plant-condition-card .graph-data-table :deep(td) {
  padding: var(--padding--sm) var(--space--xs);
  font-size: var(--font-size--xs);
  line-height: 1.22;
}

.graph-swatch.plant-water100 {
  background: var(--bg--accent--strong);
}

.graph-swatch.plant-water300 {
  background: var(--bg--success--strong);
}

@media (max-width: 899px) {
  .plant-tables-grid {
    grid-template-columns: 1fr;
  }
}
@media (prefers-reduced-motion: reduce) {
  .linegraph-coordinate-value.is-current-axis,
  .linegraph-data-table
    tr.graph-current-row
    > td.linegraph-source-active:is(.linegraph-source-x, .linegraph-source-y) {
    animation: none;
  }
}

.linegraph-data-card .linegraph-table-title {
  text-align: center;
  margin: var(--margin--md) 0 var(--margin--sm);
}
.linegraph-expanded-card .graph-stage-heading {
  margin-top: var(--margin--sm);
}
/* Optional point controls and source navigation, kept secondary to the task.
   Touch users can pan the page over the graph; a stationary tap still plots. */
.linegraph-task-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  flex: 0 0 auto;
  gap: var(--space--xs) var(--space--md);
}
.linegraph-task-links .linegraph-source-link {
  min-height: 36px;
  padding: var(--padding--sm) var(--space--xs);
  align-self: flex-end;
}
.linegraph-average-actions .linegraph-source-link {
  min-height: 36px;
  padding: var(--padding--sm) var(--space--xs);
}
@media (max-width: 600px) {
  .linegraph-task-links {
    flex-direction: row;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--space--xs) var(--space--md);
  }
  .linegraph-task-links .linegraph-source-link {
    min-height: 40px;
  }
}
/* Keep the temporary marker visually distinct from committed data points. */
.linegraph-adjust-link {
  margin-top: var(--space--xs);
}
.linegraph-fine-adjust {
  margin: var(--margin--sm) 0 var(--margin--md);
  padding: var(--padding--md);
  border: var(--border-width--sm) solid #bdc9c5;
  border-radius: var(--radius--sm);
  background: #f4f7f6;
  color: var(--text);
  font-size: var(--font-size--sm);
}
.linegraph-fine-adjust p {
  margin: 0 0 var(--margin--sm);
}
.linegraph-adjust-controls {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space--md) var(--space--xl);
}
.linegraph-adjust-axis {
  text-align: center;
  flex: 0 1 auto;
  min-width: 0;
}
.linegraph-adjust-axis > span {
  display: block;
  font-weight: 650;
}
.linegraph-adjust-stepper {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space--xs);
}
.linegraph-adjust-stepper button {
  width: 44px;
  height: 44px;
  padding: 0;
  border: var(--border-width--sm) solid #698378;
  border-radius: 7px;
  background: var(--bg--surface);
  color: #30332f;
  font: inherit;
  font-size: var(--font-size--lg);
  cursor: pointer;
  box-shadow: none;
}
.linegraph-adjust-stepper button:disabled {
  opacity: 0.4;
  cursor: default;
}
.linegraph-adjust-stepper strong {
  min-width: 2.1em;
  font-variant-numeric: tabular-nums;
}
.linegraph-adjust-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space--lg);
  margin-top: var(--margin--sm);
}
.linegraph-adjust-actions .linegraph-source-link {
  margin: 0;
}
.linegraph-adjust-marker {
  fill: var(--bg--surface);
  stroke: #7955d1;
  stroke-width: 2.5;
  stroke-dasharray: 3 2;
  pointer-events: none;
}
</style>
