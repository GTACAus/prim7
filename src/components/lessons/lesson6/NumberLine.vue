<script setup>
/*
  Lesson 6: explore the rock platform, then turn the counts into a line graph.
    1. Click a distance on the number line: the person walks there and the
       quadrat photo for that distance opens.
    2. Pick one of the three snails and click every one hidden in the photo.
       Each find adds a counter to that distance's column below.
    3. Once every animal of that snail is found (at all five distances),
       "Show data points" turns the columns into points; click them from left
       to right to draw the line. "Hide counters" then shows the line alone.
  Optional clues are based on time since the last successful find, in the
  selected species + distance only. One unfound animal glows at a time.
  Across all animals and distances, an invisible struggle meter rises only
  during active searching. Each genuinely new animal found reduces the meter.
  After sustained difficulty (and a short spell without another find),
  students can choose to use recorded counts for ALL species and graph them.
  No countdown or difficulty meter is displayed to students.

    <NumberLine />

  Complete (Next shows) once any snail's line is fully connected. Found
  animals, the chosen snail, the graph and the clue timing are saved
  through <Activity :state>; where the person stands is not.
*/
import {
  computed,
  onBeforeUnmount,
  onMounted,
  nextTick,
  reactive,
  ref,
  watch,
} from "vue";
import Activity from "../../activities/Activity.vue";
import Button from "../../ui/Button.vue";
import Card from "../../ui/Card.vue";
import NumberLinePanel from "./NumberLinePanel.vue";
import RecordedDataOption from "./RecordedDataOption.vue";
import {
  DISTANCES,
  HOTSPOTS,
  PANELS,
  PERSON_IMAGES,
  ROCK_PLATFORM,
  SPECIES,
} from "./numberLine.js";

const UNIT_HEIGHT = 10; // px per counter
const CYLINDER_DIAMETER = 80;
// "Hide counters" stretches the chart this much so the line reads more clearly
const STRETCH_FACTOR = 4;
// A 23-counter stack should not turn into a 920px-tall line graph.
// Preserve a linear scale while bounding the final plotting area.
const MAX_LINE_PLOT_HEIGHT = 235;
// First clue per active species/photo after time WITHOUT a successful find.
// Clues are optional; no countdown is shown to students.
const FIRST_CLUE_DELAY_MS = {
  "Elephant Snail": 45 * 1000,
  "Smooth Limpet": 60 * 1000,
  "Striped Conniwink": 90 * 1000,
};
// Once students have used a clue, don't make them wait another full minute.
const ANOTHER_CLUE_DELAY_MS = 25 * 1000;
// Protect the line-graph goal without interrupting students who are
// making progress. The invisible meter rises during active searching and
// each NEW find reduces it. Students still get their individual photo clues.
const STRUGGLE_THRESHOLD_MS = 3 * 60 * 1000; // enough accumulated difficulty
const SUCCESS_RELIEF_MS = 60 * 1000; // each new find pushes help back
const POST_FIND_PAUSE_MS = 45 * 1000; // no shortcut just after a find
const STANDING_MS = 1300; // length of person_standing.gif
const INVESTIGATE_MS = 1300; // length of person_investigating.gif

/* ---------- saved state ---------- */

const found = reactive({}); // hotspot id -> true
const highlighted = ref([]); // hotspot ids pointed out by optional clues
const selectedSpecies = ref(null);
const isGraphMode = ref(false);
const isCountersHidden = ref(false);
const connections = reactive({}); // species -> distances connected, in order
const visited = reactive({}); // species -> distances observed in a loaded quadrat
// The previous prototype used wall-clock timestamps. Keep the saved field
// for compatibility with students' older progress, but no longer use it.
const searchStartedAt = reactive({});
// Accumulated active search time (not time spent on other photos/browser tabs).
const searchIdleMs = reactive({}); // "species|distance" -> ms since last find/clue
const speciesSearchMs = reactive({}); // retained for saved-state compatibility
// Keep the old field in saved state so older student progress still loads,
// but do not use its elapsed-time value to trigger the new shortcut.
const overallSearchMs = ref(0); // legacy universal timer (no longer used)
const struggleMs = ref(0); // weighted difficulty across ALL species/distances
const timeSinceLastFindMs = ref(0); // active search time without any new find
const creditedFinds = reactive({}); // one success credit per animal, even if un-found
const surveyTimerStarted = ref(false); // first distance has been selected
const surveyCountsRevealed = ref(false); // distinguishes recorded data from student finds
const cluesShown = reactive({}); // "species|distance" -> clues requested
const previouslyClued = reactive({}); // "species|distance" -> ids already hinted
// One extra navigation lesson is enough. Save this alongside survey progress
// so reopening a saved activity does not replay the completion coaching.
const completionNavigationLearned = ref(false);
// Zero is a recorded observation, not a pre-completed site.
const recordedZeros = reactive({}); // species -> confirmed distances
const firstQuadratReviewed = ref(false);
const lineReviewed = ref(false);

const state = {
  found,
  highlighted,
  selectedSpecies,
  isGraphMode,
  isCountersHidden,
  connections,
  visited,
  searchStartedAt,
  searchIdleMs,
  speciesSearchMs,
  overallSearchMs,
  struggleMs,
  timeSinceLastFindMs,
  creditedFinds,
  surveyTimerStarted,
  surveyCountsRevealed,
  cluesShown,
  previouslyClued,
  completionNavigationLearned,
  recordedZeros,
  firstQuadratReviewed,
  lineReviewed,
};

/* ---------- counts ---------- */

const colour = computed(
  () => SPECIES.find((s) => s.name === selectedSpecies.value)?.colour,
);

function spotsOf(name, distance) {
  return HOTSPOTS.filter(
    (h) =>
      h.species === name && (distance === undefined || h.distance === distance),
  );
}

// how many of the selected snail have been found at each distance
const counts = computed(() =>
  DISTANCES.map(
    (d) => spotsOf(selectedSpecies.value, d).filter((h) => found[h.id]).length,
  ),
);

const maxUnits = computed(() =>
  Math.max(
    1,
    ...DISTANCES.map((d) => spotsOf(selectedSpecies.value, d).length),
  ),
);

const allFound = computed(() => Boolean(selectedSpecies.value) && surveySites.value.length === DISTANCES.length && surveySites.value.every(site => site.complete));

/* ---------- survey progress, across ALL five distances ----------
   Each species has its own five checkpoints. A checkpoint is complete only
   when all its animals are found. A genuinely zero-animal distance counts as
   complete: recording zero is still valid survey data.
   We don't store duplicate progress: it is derived from the saved 'found'
   hotspots, so refreshes, clues and recorded-counts mode stay in sync.
*/
const surveyProgressBySpecies = computed(() =>
  Object.fromEntries(
    SPECIES.map((species) => [
      species.name,
      DISTANCES.map((distance) => {
        const spots = spotsOf(species.name, distance);
        const total = spots.length;
        const foundCount = spots.filter((spot) => found[spot.id]).length;
        return {
          distance,
          found: foundCount,
          total,
          complete: total === 0 ? Boolean(recordedZeros[species.name]?.includes(distance)) : foundCount === total,
          percent: total === 0 ? (recordedZeros[species.name]?.includes(distance) ? 100 : 0) : Math.round((100 * foundCount) / total),
        };
      }),
    ]),
  ),
);

// Quiet cross-species feedback: use the same saved hotspot data as the tally.
// Do not count unseen zero sites, or introduce a second progress state.
const foundTotalsBySpecies = computed(() =>
  Object.fromEntries(
    SPECIES.map(({ name }) => [
      name,
      (surveyProgressBySpecies.value[name] || []).reduce(
        (sum, site) => sum + site.found,
        0,
      ),
    ]),
  ),
);

const surveySites = computed(
  () => surveyProgressBySpecies.value[selectedSpecies.value] || [],
);

const completedSurveySites = computed(
  () => surveySites.value.filter((site) => site.complete).length,
);

function surveyPointLabel(distance, site) {
  const prefix = `Open content for ${distance} metres`;
  if (!site) return prefix;
  if (site.total === 0) return site.complete ? `${prefix}: zero animals recorded` : prefix;
  return `${prefix}: ${site.found} of ${site.total} found (${site.percent}%${site.complete ? ", complete" : ""})`;
}

function speciesSurveyStatus(name) {
  const sites = surveyProgressBySpecies.value[name] || [];
  return `${name}: ${sites.filter((site) => site.complete).length} of five distances complete`;
}

// Counts for every species at every distance have been collected or provided.
const allSurveyCountsFound = allFound;

// Reveal the tally only after a real observation: a find or a visited
// zero-animal site. Once a find has earned credit, keep the tally visible
// even if the student temporarily un-finds it or changes species.
// Derive this from existing saved data so reset/restore stay consistent.
const hasCollectedData = computed(() => Boolean(selectedSpecies.value) && surveySites.value.some(site => site.found > 0 || site.complete));
const startComplete = computed(() => Boolean(surveySites.value[0]?.complete));
const showTally = computed(() => Boolean(selectedSpecies.value) && (startComplete.value || allFound.value || surveyCountsRevealed.value));
const currentSiteComplete = computed(() => surveySites.value.some(site => site.distance === panelDistance.value && site.complete));
// Transient, one-time coaching. A real first click triggers it; saved finds,
// recorded counts and undoing a click never replay the tour.
const firstCountCoach = ref(false);
// Optional invitation to try another location during the first tally review.
// Once the student resumes searching, leave the map usable but quiet.
const firstDistanceCoach = ref(false);
const choosingDistance = ref(false);
// Transient: the final find at the starting site can hand attention back to
// the same map controls used by the first-counter "Try another distance".
const completionDistanceCoach = ref(false);
let completionCoachTimer = null;
let scrollAfterPanelClose = false;
const showDistanceCoach = computed(
  () =>
    (firstCountCoach.value || choosingDistance.value) &&
    firstDistanceCoach.value &&
    !surveyCountsRevealed.value &&
    !isGraphMode.value &&
    !allFound.value,
);
const tallyRegion = ref(null);
const photoPanel = ref(null);
const mapRegion = ref(null);
const animalCoach = ref(null);
const nextChoiceCard = ref(null);
const choiceAttentionReady = ref(false);
let choiceCueTimer = null;
let choiceCueScrollHandler = null;
let attentionFlight = null;
let attentionAnimation = null;

function cancelAttentionFlight() {
  if (attentionAnimation) attentionAnimation.cancel();
  attentionAnimation = null;
  attentionFlight?.remove();
  attentionFlight = null;
}

// One short, non-interactive visual handoff. It never clones the actual
// buttons, intercepts a click, moves the layout, or blocks the next task.
function transferSearchAttention(name, distance) {
  nextTick(() => {
    if (
      typeof window === "undefined" ||
      selectedSpecies.value !== name ||
      panelDistance.value !== distance ||
      activePoint.value !== distance ||
      hasMadeFind.value ||
      !showSearchCoach.value
    )
      return;
    const source = animalCoach.value;
    const target = photoPanel.value?.$el?.querySelector?.(
      ".quadrat-task-arrival",
    );
    if (!source || !target || !document.body) return;
    const a = source.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const visible = (r) =>
      r.width > 0 &&
      r.height > 0 &&
      r.top >= 0 &&
      r.bottom <= window.innerHeight &&
      r.left >= 0 &&
      r.right <= window.innerWidth;
    if (!visible(b)) {
      // On a small screen the picker and task may not fit together. Bring the
      // target into view instead of flying a highlight off the screen.
      scrollToRegion(photoPanel.value?.$el, "start");
      return;
    }
    if (
      !visible(a) ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
      quietSearchCoach.value
    )
      return;
    cancelAttentionFlight();
    const ring = document.createElement("span");
    ring.setAttribute("aria-hidden", "true");
    Object.assign(ring.style, {
      position: "fixed",
      left: "0",
      top: "0",
      zIndex: "1000",
      pointerEvents: "none",
      boxSizing: "border-box",
      borderRadius: "12px",
      border: "2px solid #ffcc25",
      background: "rgba(255, 240, 168, .55)",
      boxShadow: "0 0 0 4px rgba(255, 230, 124, .45)",
    });
    if (typeof ring.animate !== "function") return;
    document.body.appendChild(ring);
    attentionFlight = ring;
    const frame = (x, y, w, h, opacity, offset) => ({
      transform: `translate(${x}px, ${y}px)`,
      width: `${w}px`,
      height: `${h}px`,
      opacity,
      offset,
    });
    attentionAnimation = ring.animate(
      [
        frame(a.left, a.top, a.width, a.height, 0.8, 0),
        frame(
          (a.left + a.width / 2 + b.left + b.width / 2) / 2 - 14,
          (a.top + a.height / 2 + b.top + b.height / 2) / 2 - 14,
          28,
          28,
          0.95,
          0.48,
        ),
        frame(b.left - 5, b.top - 4, b.width + 10, b.height + 8, 0.8, 0.85),
        frame(b.left - 5, b.top - 4, b.width + 10, b.height + 8, 0, 1),
      ],
      { duration: 650, easing: "ease-in-out", fill: "both" },
    );
    attentionAnimation.onfinish = () => {
      ring.remove();
      if (attentionFlight === ring) {
        attentionFlight = null;
        attentionAnimation = null;
      }
    };
  });
}

// Let students notice the counter before moving their attention to one
// grouped set of choices. This is decorative, never a blocker or click target.
function stopChoiceAttention() {
  clearTimeout(choiceCueTimer);
  choiceCueTimer = null;
  if (choiceCueScrollHandler && typeof window !== "undefined") {
    window.removeEventListener?.("scroll", choiceCueScrollHandler, true);
  }
  choiceCueScrollHandler = null;
  choiceAttentionReady.value = false;
  cancelAttentionFlight();
}

function scheduleChoiceAttention() {
  stopChoiceAttention();
  if (!firstCountCoach.value || typeof window === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    choiceAttentionReady.value = true;
    return;
  }
  // The initial scroll and counter entrance get a little time to settle.
  choiceCueTimer = setTimeout(() => {
    choiceCueTimer = null;
    if (!firstCountCoach.value) return;
    const source = tallyRegion.value?.querySelector?.(
      ".stack-group.is-first-count-coached .cylinder",
    );
    const target = nextChoiceCard.value;
    const a = source?.getBoundingClientRect?.();
    const b = target?.getBoundingClientRect?.();
    const visible = (r) =>
      r &&
      r.width > 0 &&
      r.height > 0 &&
      r.top >= 0 &&
      r.bottom <= window.innerHeight &&
      r.left >= 0 &&
      r.right <= window.innerWidth;
    const settle = () => {
      if (choiceCueScrollHandler)
        window.removeEventListener?.("scroll", choiceCueScrollHandler, true);
      choiceCueScrollHandler = null;
      if (firstCountCoach.value) choiceAttentionReady.value = true;
    };
    // On short/mobile screens, let the card highlight itself. Never force a
    // second scroll or send a flying marker towards an off-screen target.
    if (!visible(a) || !visible(b) || !document.body) {
      settle();
      return;
    }
    const ring = document.createElement("span");
    if (typeof ring.animate !== "function") {
      settle();
      return;
    }
    ring.setAttribute("aria-hidden", "true");
    Object.assign(ring.style, {
      position: "fixed",
      left: "0",
      top: "0",
      zIndex: "1000",
      pointerEvents: "none",
      boxSizing: "border-box",
      borderRadius: "14px",
      border: "3px solid #ffcc25",
      background: "rgba(255, 240, 168, .12)",
      boxShadow: "0 0 0 5px rgba(255, 230, 124, .48)",
    });
    document.body.appendChild(ring);
    attentionFlight = ring;
    const frame = (x, y, w, h, opacity, offset) => ({
      transform: `translate(${x}px, ${y}px)`,
      width: `${w}px`,
      height: `${h}px`,
      opacity,
      offset,
    });
    attentionAnimation = ring.animate(
      [
        frame(a.left - 6, a.top - 6, a.width + 12, a.height + 12, 0.9, 0),
        frame(
          (a.left + a.width / 2 + b.left + b.width / 2) / 2 - 12,
          (a.top + a.height / 2 + b.top + b.height / 2) / 2 - 12,
          24,
          24,
          1,
          0.48,
        ),
        frame(b.left - 3, b.top - 3, b.width + 6, b.height + 6, 0.9, 0.88),
        frame(b.left - 3, b.top - 3, b.width + 6, b.height + 6, 0, 1),
      ],
      { duration: 740, easing: "ease-in-out", fill: "both" },
    );
    attentionAnimation.onfinish = () => {
      ring.remove();
      if (attentionFlight === ring) {
        attentionFlight = null;
        attentionAnimation = null;
        settle();
      }
    };
    // If the learner scrolls during the flight, keep the real controls stable
    // and drop the viewport-fixed decoration immediately.
    choiceCueScrollHandler = () => {
      cancelAttentionFlight();
      settle();
    };
    window.addEventListener?.("scroll", choiceCueScrollHandler, {
      capture: true,
      passive: true,
    });
  }, 1050);
}

function scrollToRegion(element, block = "center") {
  if (!element?.scrollIntoView) return;
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block });
}

// Keep the real sampling positions in view when the completed counts become
// a graph. Anchor on the rock platform, not on the chart below it.
function scrollToSurveyOverview() {
  const map = mapRegion.value;
  if (!allFound.value || !map || panelDistance.value !== null) return;
  const rect = map.getBoundingClientRect();
  // The PRIM7 header floats above the page. Reserve space only if one of its
  // actual controls overlaps the platform horizontally (especially phones).
  let topInset = 16;
  for (const control of document.querySelectorAll('.page-header a, .page-header button')) {
    const bounds = control.getBoundingClientRect();
    if (bounds.width > 0 && bounds.height > 0 && bounds.right > rect.left && bounds.left < rect.right) {
      topInset = Math.max(topInset, bounds.bottom + 8);
    }
  }
  window.scrollTo({
    top: Math.max(0, window.scrollY + rect.top - topInset),
    behavior: prefersReducedMotion() ? "instant" : "smooth",
  });
}

function dismissCountCoach() {
  stopChoiceAttention();
  clearTimeout(completionCoachTimer);
  completionCoachTimer = null;
  completionDistanceCoach.value = false;
  firstCountCoach.value = false;
  firstDistanceCoach.value = false;
  choosingDistance.value = false;
}

// The optional second lesson only applies to a learner who stays at the
// starting quadrat and has not yet demonstrated how to move elsewhere.
// Trigger on a real final click, not simply on selecting a completed species
// or opening a zero-animal / already-completed photograph.
function coachAfterQuadrat(distance) {
  if (allFound.value) {
    dismissCountCoach();
    const name = selectedSpecies.value;
    clearTimeout(completionCoachTimer);
    completionCoachTimer = setTimeout(() => {
      if (!allFound.value || selectedSpecies.value !== name || isGraphMode.value) return;
      scrollAfterPanelClose = panelDistance.value !== null;
      closePanel();
      if (!scrollAfterPanelClose) nextTick(scrollToSurveyOverview);
    }, 650);
    return;
  }
  if (distance !== DISTANCES[0] || firstQuadratReviewed.value) return;
  firstQuadratReviewed.value = true;
  firstCountCoach.value = true;
  firstDistanceCoach.value = true;
  choosingDistance.value = true;
  completionDistanceCoach.value = true;
  // Keep the completed quadrat in view. The existing 5 m cue remains active.
}

function isDistanceCoachTarget(distance) {
  return choosingDistance.value && showDistanceCoach.value && distance === DISTANCES[1];
}

function recordZero(distance) {
  const name = selectedSpecies.value;
  if (!name || !panelReady.value || distance !== panelDistance.value || distance !== activePoint.value || spotsOf(name, distance).length !== 0 || currentSiteComplete.value) return;
  recordedZeros[name] = [...new Set([...(recordedZeros[name] || []), distance])];
  coachAfterQuadrat(distance);
}

function focusPhotoAt(distance) {
  nextTick(() => {
    // A rapid second selection, close or reset invalidates a queued scroll.
    if (
      distance === null ||
      panelDistance.value !== distance ||
      activePoint.value !== distance
    )
      return;
    const element = photoPanel.value?.$el;
    element?.focus?.({ preventScroll: true });
    scrollToRegion(element, "start");
  });
}

function returnToPhoto() {
  tickSearch();
  dismissCountCoach();
  lastTickAt = Date.now();
  focusPhotoAt(panelDistance.value);
}

// During the first guided tally look, off-screen time is not searching.
// If the student scrolls back themselves, both clocks resume automatically.
function reviewingFirstCounter() {
  if (
    (!firstCountCoach.value && !choosingDistance.value) ||
    typeof window === "undefined"
  )
    return false;
  const photo = photoPanel.value?.$el?.querySelector?.(".animal-stage-wrap");
  if (!photo) return false;
  const rect = photo.getBoundingClientRect();
  const visible = Math.max(
    0,
    Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0),
  );
  return visible < Math.min(120, rect.height * 0.25, window.innerHeight * 0.25);
}
// Teach one search at 0 m, then unlock all locations after the first
// observation (including restored data or recorded-counts assistance).
// No extra saved field: reset and existing student progress work as before.
function distanceLocked(distance) {
  return isGraphMode.value || (distance !== DISTANCES[0] && !startComplete.value);
}
// A zero is valid survey data, but is not a first animal click. Keep the
// one-time search coaching available until a real find (or recorded counts).
// Existing saved fields make the guide resilient to refreshes and undoing a find.
const hasMadeFind = computed(
  () =>
    Object.values(creditedFinds).some(Boolean) ||
    Object.values(found).some(Boolean),
);

/* ---------- the line graph ---------- */

const connected = computed(() => connections[selectedSpecies.value] ?? []);
const nextDistance = computed(() => DISTANCES[connected.value.length] ?? null);
const graphComplete = computed(() => allFound.value && connected.value.length === DISTANCES.length);
const complete = computed(() => graphComplete.value && lineReviewed.value);

function clearConnections() {
  lineReviewed.value = false;
  if (selectedSpecies.value) connections[selectedSpecies.value] = [];
}

const unitHeight = computed(() =>
  isGraphMode.value && isCountersHidden.value
    ? Math.max(UNIT_HEIGHT, Math.min(UNIT_HEIGHT * STRETCH_FACTOR, MAX_LINE_PLOT_HEIGHT / maxUnits.value))
    : UNIT_HEIGHT,
);
const rowHeight = computed(() => maxUnits.value * unitHeight.value);
// Label the same numerical intervals with or without counters. The smaller
// ticks still represent one animal; neither the data nor plot height changes.
const surveyTickInterval = computed(() =>
  selectedSpecies.value === "Elephant Snail" ? 1 :
  selectedSpecies.value === "Smooth Limpet" ? 2 : 5,
);

/*
  The column heights glide (a 0.7s CSS ease) when "Hide counters" stretches
  the chart. The points and line are SVG, which CSS can't animate, so the
  unit height they're drawn from follows the same ease frame by frame.
*/
const drawnUnit = ref(unitHeight.value);
let tweenFrame = null;

function ease(t) {
  // cubic-bezier(0.25, 0.1, 0.25, 1), the CSS "ease" curve
  const bezier = (s, p1, p2) =>
    3 * (1 - s) ** 2 * s * p1 + 3 * (1 - s) * s * s * p2 + s ** 3;
  let lo = 0;
  let hi = 1;
  let s = t;
  for (let i = 0; i < 20; i++) {
    s = (lo + hi) / 2;
    if (bezier(s, 0.25, 0.25) < t) lo = s;
    else hi = s;
  }
  return bezier(s, 0.1, 1);
}

watch(unitHeight, (to) => {
  cancelAnimationFrame(tweenFrame);
  const from = drawnUnit.value;
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / 700);
    drawnUnit.value = from + (to - from) * ease(t);
    if (t < 1) tweenFrame = requestAnimationFrame(step);
  };
  tweenFrame = requestAnimationFrame(step);
});

const ground = computed(() => maxUnits.value * drawnUnit.value);
const points = computed(() =>
  DISTANCES.map((distance, i) => ({
    distance,
    x: (i + 0.5) * (100 / DISTANCES.length) + "%",
    y: ground.value - counts.value[i] * drawnUnit.value,
  })),
);
const segments = computed(() =>
  points.value
    .slice(1)
    .map((p, i) => [points.value[i], p])
    .filter(([a, b]) =>
      [a, b].every((p) => connected.value.includes(p.distance)),
    ),
);

const connectHint = ref(""); // after an out-of-order click
const shaking = ref(null);

function connect(distance) {
  if (!selectedSpecies.value || !isGraphMode.value || !allFound.value) return;
  if (connected.value.includes(distance)) return;

  if (distance !== nextDistance.value) {
    shaking.value = null;
    requestAnimationFrame(() => (shaking.value = distance));
    setTimeout(() => (shaking.value = null), 320);
    connectHint.value = `Click the point at ${nextDistance.value} m.`;
    return;
  }
  connections[selectedSpecies.value] = [...connected.value, distance];
}

watch(connected, () => (connectHint.value = ""));

const trendText = computed(() => {
  if (selectedSpecies.value === "Elephant Snail") return "Elephant snail numbers decrease from the low tide mark towards the high tide mark.";
  if (selectedSpecies.value === "Smooth Limpet") return "Smooth limpet numbers rise to 10 m, then fall towards the high tide mark.";
  return "Striped conniwink numbers rise from the low tide mark to 15 m, then fall towards the high tide mark.";
});
const buildInstruction = computed(() => {
  if (!isGraphMode.value) return "";
  if (graphComplete.value) return isCountersHidden.value ? trendText.value : "Remove counters to see the line graph.";
  return connectHint.value || (connected.value.length === 0
    ? "Connect the points, starting at 0 m."
    : `Next, click the point at ${nextDistance.value} m.`);
});

function toggleCounters() {
  if (!graphComplete.value) return;
  isCountersHidden.value = !isCountersHidden.value;
  if (isCountersHidden.value) lineReviewed.value = true;
}

function showDataPoints() {
  if (!allFound.value || isGraphMode.value) return;
  scrollAfterPanelClose = panelDistance.value !== null;
  closePanel();
  dismissCountCoach();
  firstDistanceCoach.value = false;
  isGraphMode.value = true;
  isCountersHidden.value = false;
  clearConnections();
}

/* ---------- choosing a snail, finding animals ---------- */

function selectSpecies(name) {
  if (selectedSpecies.value || !canChooseSpecies.value || !SPECIES.some(s => s.name === name)) return;
  tickSearch();
  const shouldHandoff =
    !hasMadeFind.value &&
    selectedSpecies.value !== name &&
    panelReady.value &&
    panelDistance.value !== null &&
    panelDistance.value === activePoint.value;
  const distance = panelDistance.value;
  cancelAttentionFlight();
  dismissCountCoach(); // save time for the previously selected animal before switching
  selectedSpecies.value = name;
  isGraphMode.value = false;
  isCountersHidden.value = false;
  clearConnections();
  // A student can select an animal after the photograph is open.
  // The active search changes automatically; no timer from elsewhere carries over.
  lastTickAt = Date.now();
  if (shouldHandoff) transferSearchAttention(name, distance);
}

// The counts just changed, so any line built from the old counts is gone:
// back to the counters until the snail is complete again.
function toggleFound(id) {
  // Ignore clicks on an outgoing photo while the person is travelling.
  if (
    !panelReady.value ||
    currentSiteComplete.value ||
    isGraphMode.value ||
    panelDistance.value === null ||
    panelDistance.value !== activePoint.value ||
    !HOTSPOTS.some(
      (spot) =>
        spot.id === id &&
        spot.species === selectedSpecies.value &&
        spot.distance === panelDistance.value,
    )
  )
    return;
  tickSearch();
  cancelAttentionFlight();
  dismissCountCoach();
  // If a student starts changing the data again, treat it as a manual search.
  surveyCountsRevealed.value = false;
  const wasFound = Boolean(found[id]);
  if (wasFound) {
    delete found[id];
  } else {
    found[id] = true;
    // A genuine new find reduces overall difficulty. Do not reward repeatedly
    // toggling the same animal off/on. Keep this history in saved progress.
    if (!creditedFinds[id]) {
      creditedFinds[id] = true;
      struggleMs.value = Math.max(0, struggleMs.value - SUCCESS_RELIEF_MS);
      timeSinceLastFindMs.value = 0;
    }
    const spot = HOTSPOTS.find((h) => h.id === id);
    if (spot) searchIdleMs[clueKey(spot.species, spot.distance)] = 0;
    // Only one active glow; remove it once the animal is found.
    highlighted.value = highlighted.value.filter((hintId) => hintId !== id);
  }
  isGraphMode.value = false;
  isCountersHidden.value = false;
  clearConnections();
  if (!wasFound && currentSiteComplete.value) coachAfterQuadrat(panelDistance.value);
}

/* ---------- the number line and the quadrat panel ---------- */

const selectedDistance = ref(null); // last chosen survey location
// Restored surveys already have data: students should not have to reopen a
// photo just to switch species and view their recorded counts.
const canChooseSpecies = computed(() => selectedDistance.value !== null || hasCollectedData.value);
const activePoint = ref(null); // the point shown as selected
const panelDistance = ref(null); // the open quadrat
// Keep the currently displayed quadrat mounted while walking to a new one.
// Retain its loaded-image status separately from the active search clock.
const loadedPanelDistance = ref(null);
const panelHeaderFloor = ref(0);
const pendingPanelDistance = ref(null);
const travellingTo = computed(() =>
  panelDistance.value !== null ? pendingPanelDistance.value : null,
);
let photoScrollTarget = null; // new map choice should bring its photo into view

// The first instruction belongs directly on the 0 m control. Do not
// reintroduce the full-width banner during the first walk/animation.
const isIntro = computed(
  () =>
    !hasCollectedData.value &&
    activePoint.value === null &&
    panelDistance.value === null,
);
const note = computed(() => {
  if (selectedSpecies.value)
    return `Choose a distance to keep looking for ${selectedSpecies.value}.`;
  return "Choose a distance on the yellow line to continue.";
});

/* ---------- progressive hints and an optional route to the graph ---------- */
let clock = null;
let lastTickAt = Date.now();
const panelReady = ref(false); // only time a search after its photo has loaded
const pageVisible = ref(!document.hidden); // reactive for clue visibility on tab changes

// A zero count is meaningful only after the student has opened the site
// and selected that species, not merely because the dataset contains a zero.
// This also handles selecting a species after its photograph has loaded.
watch([panelReady, selectedSpecies, panelDistance, activePoint], () => {
  const name = selectedSpecies.value;
  const distance = panelDistance.value;
  if (
    !panelReady.value ||
    !name ||
    distance === null ||
    distance !== activePoint.value
  )
    return;
  if (!visited[name]?.includes(distance))
    visited[name] = [...(visited[name] || []), distance];
});

function clueKey(name, distance) {
  return `${name}|${distance}`;
}

const missingInPanel = computed(() => {
  if (!selectedSpecies.value || panelDistance.value === null) return [];
  return spotsOf(selectedSpecies.value, panelDistance.value).filter(
    (spot) => !found[spot.id],
  );
});

// Null while browsing another area, when the photograph is loading, when
// the tab is hidden, or when this search is already finished.
function activeSearchKey() {
  if (
    !pageVisible.value ||
    document.hidden ||
    !panelReady.value ||
    !selectedSpecies.value ||
    panelDistance.value === null ||
    panelDistance.value !== activePoint.value ||
    missingInPanel.value.length === 0 ||
    isGraphMode.value
  )
    return null;
  return clueKey(selectedSpecies.value, panelDistance.value);
}

function tickSearch() {
  const current = Date.now();
  // Cap delayed ticks (sleep/background throttling) so hidden-tab time is not
  // mistaken for work. The interval below ticks every 500 ms.
  const delta = Math.max(0, Math.min(current - lastTickAt, 1100));
  // The overall meter only rises when a child is actually searching a loaded
  // photograph. Switching species/quadrants preserves it; leaving the photo
  // or hiding the tab pauses it. Finding an animal lowers it in toggleFound().
  const key = activeSearchKey();
  if (key && delta > 0 && !reviewingFirstCounter()) {
    // A loaded, incomplete search is sufficient to start BOTH clocks.
    // The legacy started flag is retained in saved state, not a separate gate.
    surveyTimerStarted.value = true;
    if (!surveyCountsRevealed.value && !allSurveyCountsFound.value) {
      struggleMs.value += delta;
      timeSinceLastFindMs.value += delta;
    }
    searchIdleMs[key] = (searchIdleMs[key] || 0) + delta;
    const species = selectedSpecies.value;
    speciesSearchMs[species] = (speciesSearchMs[species] || 0) + delta;
  }
  lastTickAt = current;
}

function onTabVisibilityChange() {
  // Hidden-tab time never adds to the search clock.
  pageVisible.value = !document.hidden;
  lastTickAt = Date.now();
}

function onPanelReady(distance) {
  // The emitting component supplies its own distance. A late load from
  // an outgoing photo must never activate the destination's search clock.
  if (distance === null || distance !== panelDistance.value) return;
  loadedPanelDistance.value = distance;
  if (distance !== activePoint.value || pendingPanelDistance.value !== null)
    return;
  panelReady.value = true;
  lastTickAt = Date.now();
  if (selectedSpecies.value && !hasMadeFind.value) {
    transferSearchAttention(selectedSpecies.value, panelDistance.value);
  }
}

const cluesUsedInPanel = computed(() => {
  if (!selectedSpecies.value || panelDistance.value === null) return 0;
  return cluesShown[clueKey(selectedSpecies.value, panelDistance.value)] || 0;
});

const clueAvailable = computed(() => {
  const key = activeSearchKey();
  if (!key) return false;
  const delay =
    cluesUsedInPanel.value > 0
      ? ANOTHER_CLUE_DELAY_MS
      : FIRST_CLUE_DELAY_MS[selectedSpecies.value] || 60 * 1000;
  return (searchIdleMs[key] || 0) >= delay;
});

// Guide the first search at 0 m, but never prescribe an animal.
// After the first observation, all five distances are available.
const showAnimalCoach = computed(
  () =>
    panelDistance.value !== null &&
    panelDistance.value === activePoint.value &&
    !selectedSpecies.value,
);
const showSearchCoach = computed(
  () =>
    !hasMadeFind.value &&
    !surveyCountsRevealed.value &&
    Boolean(selectedSpecies.value) &&
    panelReady.value &&
    panelDistance.value !== null &&
    panelDistance.value === activePoint.value &&
    missingInPanel.value.length > 0 &&
    !isGraphMode.value,
);
// When a real hint is offered or requested, keep the task visible but
// let the clue button / glowing animal take priority over animated coaching.
const quietSearchCoach = computed(
  () => clueAvailable.value || cluesUsedInPanel.value > 0,
);

function showClue() {
  tickSearch();
  if (!clueAvailable.value) return;
  cancelAttentionFlight();
  dismissCountCoach();
  const key = activeSearchKey();
  if (!key) return;
  const oldIds = previouslyClued[key] || [];
  // Don't repeatedly reveal the same animal until all remaining have had a clue.
  const next =
    missingInPanel.value.find((spot) => !oldIds.includes(spot.id)) ||
    missingInPanel.value[0];
  if (!next) return;
  cluesShown[key] = (cluesShown[key] || 0) + 1;
  previouslyClued[key] = [...new Set([...oldIds, next.id])];
  highlighted.value = [next.id]; // exactly ONE glowing animal, globally
  searchIdleMs[key] = 0; // the next optional clue needs another period of effort
}

// Optional exit only after sustained slow progress. A steady stream of
// successful finds keeps struggleMs low even during a long, happy search.
// Require 45 seconds since the last new find so the prompt cannot interrupt
// the moment of success. This does not affect the local clue timers.
// Eligibility is survey-wide. The shortcut follows the non-empty photo,
// or remains beside the graph when no photo is open. Empty quadrats keep
// their explicit zero-recording action instead.
const canRevealAllCounts = computed(
  () =>
    Boolean(selectedSpecies.value) &&
    !allFound.value &&
    !surveyCountsRevealed.value &&
    !isGraphMode.value &&
    struggleMs.value >= STRUGGLE_THRESHOLD_MS &&
    timeSinceLastFindMs.value >= POST_FIND_PAUSE_MS,
);

// Keep the explicit confirmation in the parent so the two placements
// share the same decision. Changing location/species dismisses it.
const confirmRecordedCounts = ref(false);
watch([canRevealAllCounts, panelDistance, selectedSpecies, travellingTo], () => {
  confirmRecordedCounts.value = false;
});

function revealAllSurveyCounts() {
  tickSearch();
  if (!canRevealAllCounts.value) return;
  completionNavigationLearned.value = true;
  dismissCountCoach();
  firstDistanceCoach.value = false;
  // Supply the selected animal's recorded non-zero counts only. Students
  // must still inspect and confirm any genuinely empty quadrat.
  for (const spot of spotsOf(selectedSpecies.value)) found[spot.id] = true;
  surveyCountsRevealed.value = true;
  highlighted.value = [];
  isGraphMode.value = false;
  isCountersHidden.value = false;
  clearConnections();
  closePanel();
  nextTick(() => {
    if (panelDistance.value !== null) return;
    if (allFound.value) scrollToSurveyOverview();
    else scrollToRegion(mapRegion.value);
  });
}

const pointLeft = (distance) =>
  10 + DISTANCES.indexOf(distance) * (80 / (DISTANCES.length - 1));

function openPanel(distance) {
  if (distanceLocked(distance) || activePoint.value !== distance) return;
  tickSearch();
  // One atomic keyed replacement, not close -> empty row -> open.
  // A redirected walk back to the displayed photo reuses its loaded state.
  pendingPanelDistance.value = null;
  if (panelDistance.value !== distance) {
    panelOpening = panelDistance.value === null;
    panelReady.value = false;
    loadedPanelDistance.value = null;
    panelDistance.value = distance;
  } else {
    panelReady.value = loadedPanelDistance.value === distance;
  }
  lastTickAt = Date.now();
  if (photoScrollTarget === distance) {
    photoScrollTarget = null;
    focusPhotoAt(distance);
  }
}

/* The stage panel grows downward from zero height when it first opens and
   shrinks back when closed, so the number line below glides instead of
   snapping. Switching between quadrats is a keyed replacement of one panel by
   another of the same size, so it is not animated (no height change).

   While a panel is open, the animal buttons sit in the panel's grid row
   (centred beside it), which holds that row at least as tall as the buttons.
   During the grow/shrink the buttons go back to spanning all rows
   (.is-panel-resizing) so the row can follow the panel's height smoothly;
   the buttons themselves slide (FLIP) whenever they change place. */
const PANEL_GROW_MS = 380;
const panelBox = ref(null);
let panelOpening = false; // set when the panel opens from nothing
let panelResizeToken = 0;
let panelResizeAnimation = null;

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Apply a layout change, then slide the element from where it was.
function flipElement(el, mutate) {
  if (!el) {
    mutate();
    return;
  }
  const before = el.getBoundingClientRect().top;
  mutate();
  const delta = before - el.getBoundingClientRect().top;
  if (!delta || !el.animate || prefersReducedMotion()) return;
  el.animate(
    [{ transform: `translateY(${delta}px)` }, { transform: "none" }],
    { duration: PANEL_GROW_MS, easing: "ease-in-out" },
  );
}

function setPanelResizing(on, slideButtons) {
  const box = panelBox.value;
  if (!box) return;
  // Browser scroll anchoring would shift the page to hold content below the
  // panel still while it resizes, fighting the scroll into view (and making
  // the page itself jump). Switch it off for the length of the animation.
  // Turn it back on only after the final layout change below has been
  // rendered, or the browser would "compensate" for that change by scrolling.
  const root = document.documentElement;
  if (on) root.style.overflowAnchor = "none";
  else
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (!box.classList.contains("is-panel-resizing"))
          root.style.overflowAnchor = "";
      }),
    );
  const toggle = () => box.classList.toggle("is-panel-resizing", on);
  if (slideButtons)
    flipElement(box.querySelector("#number-line-animal-buttons"), toggle);
  else toggle();
}

// Grow an element from (or shrink it to) nothing, including its padding,
// border and margins, so the content below moves continuously.
function animateCollapse(el, opening, done, onEnd, emptyGap = 0) {
  if (!el?.animate || prefersReducedMotion()) {
    done();
    onEnd?.();
    return null;
  }
  const cs = getComputedStyle(el);
  const sides = [
    "paddingTop",
    "paddingBottom",
    "marginTop",
    "marginBottom",
    "borderTopWidth",
    "borderBottomWidth",
  ];
  const full = { height: el.offsetHeight + "px" };
  const empty = { height: "0px" };
  for (const side of sides) {
    full[side] = cs[side];
    empty[side] = "0px";
  }
  // Space the closed layout leaves where the element was (see panelRowGap).
  if (emptyGap > 0) empty.marginBottom = emptyGap + "px";
  const previous = {
    overflow: el.style.overflow,
    boxSizing: el.style.boxSizing,
  };
  el.style.overflow = "hidden";
  el.style.boxSizing = "border-box";
  const animation = el.animate(opening ? [empty, full] : [full, empty], {
    duration: PANEL_GROW_MS,
    easing: "ease-in-out",
  });
  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    el.style.overflow = previous.overflow;
    el.style.boxSizing = previous.boxSizing;
    done();
    onEnd?.();
  };
  animation.onfinish = finish;
  animation.oncancel = finish;
  return animation;
}

/* With no panel, the empty panel row still takes a share of the (spanning)
   animal buttons' height; with a zero-height panel in it, it doesn't. Measure
   that difference so the panel's "empty" state reproduces the closed layout
   exactly and the number line has no jump at either end of the animation. */
function panelRowGap(el) {
  const line = mapRegion.value;
  if (!line) return 0;
  const { display, height } = el.style;
  el.style.display = "none";
  const closedTop = line.getBoundingClientRect().top;
  el.style.display = display;
  el.style.height = "0px";
  const emptyTop = line.getBoundingClientRect().top;
  el.style.height = height;
  return Math.max(0, Math.round(closedTop - emptyTop));
}

/* Bring the panel's section to the top of the screen in step with the
   resize. The note above it grows/shrinks at the same time, so a native
   smooth scroll (whose target is fixed when it starts) would overshoot;
   instead the target is re-measured on every frame. */
function scrollPanelBoxIntoView(token) {
  const box = panelBox.value;
  if (!box || typeof window === "undefined") return;
  if (prefersReducedMotion() || !window.requestAnimationFrame) {
    scrollToRegion(box, "start");
    return;
  }
  const margin = parseFloat(getComputedStyle(box).scrollMarginTop) || 0;
  const target = () => window.scrollY + box.getBoundingClientRect().top - margin;
  const startY = window.scrollY;
  const startAt = performance.now();
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  const step = (now) => {
    if (token !== panelResizeToken) return; // a newer resize took over
    const t = Math.min(1, (now - startAt) / PANEL_GROW_MS);
    // "instant": the page sets scroll-behavior: smooth, which would turn
    // each per-frame step into its own (restarted) smooth scroll.
    window.scrollTo({
      top: startY + (target() - startY) * ease(t),
      behavior: "instant",
    });
    if (t < 1) window.requestAnimationFrame(step);
  };
  window.requestAnimationFrame(step);
}

function onPanelEnter(el, done) {
  if (!panelOpening) {
    done();
    return;
  }
  panelOpening = false;
  const token = ++panelResizeToken;
  panelResizeAnimation?.cancel();
  // The buttons were spanning all rows before this panel appeared: keep them
  // there (no slide) until the panel has finished growing.
  setPanelResizing(true, false);
  const gap = panelRowGap(el);
  scrollPanelBoxIntoView(token);
  panelResizeAnimation = animateCollapse(
    el,
    true,
    done,
    () => {
      if (token !== panelResizeToken) return;
      panelResizeAnimation = null;
      setPanelResizing(false, true);
    },
    gap,
  );
}

function onPanelLeave(el, done) {
  // Being replaced by another quadrat: remove at once, no height change.
  if (panelDistance.value !== null) {
    done();
    return;
  }
  const token = ++panelResizeToken;
  panelResizeAnimation?.cancel();
  setPanelResizing(true, true);
  const gap = panelRowGap(el);
  // On survey completion the destination is the map after the photo closes,
  // not the top of the closing photo followed by a second scroll.
  if (!scrollAfterPanelClose) scrollPanelBoxIntoView(token);
  panelResizeAnimation = animateCollapse(
    el,
    false,
    done,
    () => {
      if (token !== panelResizeToken) return;
      panelResizeAnimation = null;
      setPanelResizing(false, false); // panel is gone: the layout is identical
      if (scrollAfterPanelClose) {
        scrollAfterPanelClose = false;
        nextTick(scrollToSurveyOverview);
      }
    },
    gap,
  );
}

// The note above the number line appears as the panel closes (and goes as
// it opens); grow/shrink it too so it does not push the line in one jump.
const onNoteEnter = (el, done) => animateCollapse(el, true, done);
const onNoteLeave = (el, done) => animateCollapse(el, false, done);

function showPanel(distance) {
  openPanel(distance);
}

function closePanel() {
  tickSearch();
  cancelAttentionFlight();
  dismissCountCoach();
  photoScrollTarget = null;
  clearTimeout(personTimer);
  panelReady.value = false;
  loadedPanelDistance.value = null;
  pendingPanelDistance.value = null;
  panelHeaderFloor.value = 0;
  panelDistance.value = null;
  activePoint.value = null;
}

function moveTo(distance) {
  if (distanceLocked(distance)) return;
  scrollAfterPanelClose = false;
  if (distance !== DISTANCES[0]) completionNavigationLearned.value = true;
  tickSearch();
  // Re-clicking the already-open quadrat must not clear panelReady: the
  // keyed child is reused and will not emit another image-ready event.
  if (
    activePoint.value === distance &&
    panelDistance.value === distance &&
    pendingPanelDistance.value === null
  ) {
    returnToPhoto();
    return;
  }
  // Re-clicking a destination in transit shouldn't restart its walk.
  if (activePoint.value === distance) return;
  cancelAttentionFlight();
  dismissCountCoach();
  photoScrollTarget =
    hasCollectedData.value && selectedDistance.value !== null ? distance : null;
  // A clue can add a line to the heading. Retain that small amount of
  // space until the photo is explicitly closed, so even the heading
  // cannot yank the map upwards when the clue disappears during travel.
  const heading = photoPanel.value?.$el?.querySelector?.(
    ".survey-panel-heading",
  );
  const headingHeight = heading?.offsetHeight;
  if (Number.isFinite(headingHeight) && headingHeight > 0)
    panelHeaderFloor.value = Math.max(panelHeaderFloor.value, headingHeight);
  // Mark the beginning of the search; the struggle meter only accumulates
  // while a loaded photograph is actively being searched.
  if (!surveyTimerStarted.value) surveyTimerStarted.value = true;
  lastTickAt = Date.now();
  panelReady.value = false; // stop the local clue clock during the walk
  pendingPanelDistance.value = distance;
  selectedDistance.value = distance;
  activePoint.value = distance;
  movePerson(distance);
}

/*
  The person on the number line: idle at 0 m to start, then
  standing (its gif plays once) -> walking -> placing (investigating gif,
  then the quadrat opens) for every new point.
    - idle + the point already stood on: straight to placing.
    - placing + the point that is open: nothing to do.
    - idle or mid-walk: (re)walk straight to the new point.
*/
const person = reactive({
  state: "idle",
  left: pointLeft(0),
  direction: 1,
});
let personDistance = 0; // where the person is, or is walking to
let personTimer = null;

function enterStanding(target) {
  clearTimeout(personTimer);
  person.state = "standing";
  personTimer = setTimeout(() => enterWalking(target), STANDING_MS);
}

function enterWalking(target) {
  clearTimeout(personTimer);
  const direction = Math.sign(target - personDistance) || person.direction;
  person.direction = direction;
  personDistance = target;
  if (person.left === pointLeft(target)) {
    // already there, so no transition (and no transitionend) will happen
    enterPlacing(target);
    return;
  }
  person.state = "walking";
  person.left = pointLeft(target);
}

function onPersonArrive(event) {
  if (event.propertyName === "left" && person.state === "walking")
    enterPlacing(personDistance);
}

function enterPlacing(target) {
  clearTimeout(personTimer);
  person.state = "placing";
  personTimer = setTimeout(() => showPanel(target), INVESTIGATE_MS);
}

function movePerson(target) {
  if (person.state === "placing" && target === personDistance) {
    if (panelDistance.value === null) showPanel(target);
    return;
  }
  if (person.state === "idle" && target === personDistance) {
    enterPlacing(target);
    return;
  }
  if (person.state === "idle" || person.state === "walking") {
    enterWalking(target);
    return;
  }
  enterStanding(target);
}

function resetPerson() {
  clearTimeout(personTimer);
  person.state = "idle";
  person.left = pointLeft(0);
  person.direction = 1;
  personDistance = 0;
}

/* ---------- reset ---------- */

function clear(object) {
  for (const key of Object.keys(object)) delete object[key];
}

// Older localStorage may contain a completed graph from the former workflow.
// Preserve completed legacy graphs; incomplete ones must explicitly record zero.
function restoreSurvey(saved) {
  if (selectedSpecies.value && !saved?.recordedZeros && connections[selectedSpecies.value]?.length === DISTANCES.length) {
    recordedZeros[selectedSpecies.value] = DISTANCES.filter(d => spotsOf(selectedSpecies.value, d).length === 0);
  }
  if (isGraphMode.value && !allFound.value) {
    isGraphMode.value = false;
    isCountersHidden.value = false;
    clearConnections();
  }
  if (startComplete.value) firstQuadratReviewed.value = true;
  if (graphComplete.value && (!Object.hasOwn(saved || {}, "lineReviewed") || isCountersHidden.value)) lineReviewed.value = true;
}

function reset() {
  tickSearch();
  cancelAttentionFlight();
  dismissCountCoach();
  firstDistanceCoach.value = false;
  photoScrollTarget = null;
  panelReady.value = false;
  loadedPanelDistance.value = null;
  pendingPanelDistance.value = null;
  panelHeaderFloor.value = 0;
  panelDistance.value = null;
  activePoint.value = null;
  selectedDistance.value = null;
  clear(found);
  clear(connections);
  clear(visited);
  clear(recordedZeros);
  firstQuadratReviewed.value = false;
  lineReviewed.value = false;
  scrollAfterPanelClose = false;
  clear(searchStartedAt);
  clear(searchIdleMs);
  clear(speciesSearchMs);
  overallSearchMs.value = 0;
  struggleMs.value = 0;
  timeSinceLastFindMs.value = 0;
  clear(creditedFinds);
  surveyTimerStarted.value = false;
  surveyCountsRevealed.value = false;
  completionNavigationLearned.value = false;
  clear(cluesShown);
  clear(previouslyClued);
  highlighted.value = [];
  lastTickAt = Date.now();
  selectedSpecies.value = null;
  isGraphMode.value = false;
  isCountersHidden.value = false;
  resetPerson();
}

/* ---------- start loading the large images early ---------- */

const preloaded = [];
onMounted(() => {
  const sources = [
    ROCK_PLATFORM,
    ...Object.values(PANELS).map((p) => p.background),
    ...Object.values(PERSON_IMAGES),
  ];
  for (const src of sources) {
    const image = new Image();
    image.decoding = "async";
    image.src = src;
    preloaded.push(image);
  }
  lastTickAt = Date.now();
  clock = setInterval(tickSearch, 500);
  pageVisible.value = !document.hidden;
  document.addEventListener("visibilitychange", onTabVisibilityChange);
});

onBeforeUnmount(() => {
  panelResizeToken++;
  panelResizeAnimation?.cancel();
  document.documentElement.style.overflowAnchor = "";
  dismissCountCoach();
  tickSearch();
  clearTimeout(personTimer);
  clearInterval(clock);
  document.removeEventListener("visibilitychange", onTabVisibilityChange);
  cancelAnimationFrame(tweenFrame);
});
</script>

<template>
  <Activity :complete="complete" :state="state" @reset="reset" @restore="restoreSurvey">
    <Card
      class="number-line-workspace"
      aria-label="Interactive 0 to 20 metre number line"
    >
      <p v-if="!allFound" class="activity-instruction">
        <template v-if="!selectedSpecies">Start at 0 m. Choose one type of snail to count.</template>
        <template v-else>Count your chosen snails in a 1 m² quadrat every 5 m, from the low tide mark towards the high tide mark.</template>
      </p>
      <div class="line-frame">
        <div ref="panelBox" class="line-panel-box" :class="{ 'is-survey-overview': allFound && panelDistance === null }">
          <div
            id="number-line-animal-buttons"
            class="number-line-animal-buttons species-select-row"
            :class="{ 'is-choice-coached': showAnimalCoach }"
            role="group"
            aria-label="Choose which animal to search for and graph"
          >
            <div
              v-if="canChooseSpecies && !allFound"
              class="animal-choice-coach-wrap"
            >
              <span
                ref="animalCoach"
                id="animal-choice-coach"
                class="animal-choice-coach"
                :class="{ 'is-reminder': !showAnimalCoach }"
              >
                <template v-if="selectedSpecies">Your chosen snail</template>
                <template v-else>Choose a type of snail!</template>
              </span>
            </div>
            <div
              v-for="snail in (selectedSpecies ? SPECIES.filter(s => s.name === selectedSpecies) : SPECIES)"
              :key="snail.name"
              class="species-select-button-wrap"
            >
              <button
                type="button"
                class="species-select-button"
                :class="{ 'is-active': selectedSpecies === snail.name }"
                :aria-pressed="selectedSpecies === snail.name"
                :aria-label="
                  foundTotalsBySpecies[snail.name] > 0
                    ? `${snail.name}, ${foundTotalsBySpecies[snail.name]} ${surveyCountsRevealed ? 'recorded' : 'found'} across all distances`
                    : snail.name
                "
                :aria-describedby="
                  canChooseSpecies && !allFound ? 'animal-choice-coach' : null
                "
                :disabled="!canChooseSpecies || Boolean(selectedSpecies)"
                @click="selectSpecies(snail.name)"
              >
                <img class="noselect" :src="snail.image" alt="" />
              </button>
              <span class="species-select-label">{{ snail.name }}</span>
            </div>
          </div>

          <Transition :css="false" @enter="onPanelEnter" @leave="onPanelLeave">
            <NumberLinePanel
              v-if="panelDistance !== null"
              ref="photoPanel"
              :key="panelDistance"
              :distance="panelDistance"
              :reveal-origin="pointLeft(panelDistance)"
              :travelling-to="travellingTo"
              :interactive="panelReady && travellingTo === null && !currentSiteComplete"
              :zero-recorded="currentSiteComplete"
              :style="{
                '--quadrat-heading-min-height': panelHeaderFloor + 'px',
              }"
              :species="selectedSpecies"
              :found="found"
              :highlighted="highlighted"
              :clue-available="clueAvailable"
              :clues-used="cluesUsedInPanel"
              :search-coach="showSearchCoach"
              :search-coach-quiet="quietSearchCoach"
              @find="toggleFound"
              @zero="recordZero"
              @clue="showClue"
              @ready="onPanelReady"
              @close="closePanel"
            >
              <template #recorded-data>
                <RecordedDataOption
                  v-if="canRevealAllCounts && panelReady && travellingTo === null"
                  v-model:confirm="confirmRecordedCounts"
                  in-photo
                  @accept="revealAllSurveyCounts"
                />
              </template>
            </NumberLinePanel>
          </Transition>

          <div
            ref="mapRegion"
            class="line-stage"
            :class="{
              'is-choosing-distance': choosingDistance && showDistanceCoach,
            }"
            :style="{ backgroundImage: `url('${ROCK_PLATFORM}')` }"
            tabindex="-1"
            role="region"
            aria-label="Rock platform: choose a distance"
          >
            <div
              v-if="choosingDistance && showDistanceCoach"
              id="first-distance-coach"
              class="distance-choice-prompt"
              role="status"
            >
              <template v-if="completionDistanceCoach">
                <span class="completion-coach-success">✓ All found at 0 m!</span>
                <span>Next, count at 5 m.</span>
              </template>
              <template v-else>Choose another distance.</template>
            </div>
            <div class="survey-tide-labels" aria-hidden="true"><span>Low tide mark</span><span>High tide mark</span></div>
            <img
              class="person-marker noselect"
              :src="PERSON_IMAGES[person.state]"
              :style="{
                left: person.left + '%',
                transform: `translateX(-50%) scaleX(${person.direction})`,
              }"
              alt="Person on the number line"
              @transitionend="onPersonArrive"
            />

            <div
              class="line-track number-line"
              :style="{ '--survey-track-start': pointLeft(DISTANCES[0]) + '%', '--survey-track-end': (100 - pointLeft(DISTANCES[DISTANCES.length - 1])) + '%' }"
              :class="{ 'is-count-review': firstCountCoach }"
            >
              <button
                v-for="(distance, i) in DISTANCES"
                :key="distance"
                type="button"
                class="line-point"
                :class="{
                  'is-selected': activePoint === distance,
                  'is-start-target': isIntro && distance === 0,
                  'is-distance-coached': isDistanceCoachTarget(distance),
                  'has-survey-progress': Boolean(surveySites[i]),
                  'is-survey-complete': surveySites[i]?.complete,
                }"
                :style="{
                  left: pointLeft(distance) + '%',
                  '--survey-fill': `${surveySites[i]?.percent ?? 0}%`,
                }"
                :disabled="distanceLocked(distance)"
                :title="
                  distanceLocked(distance)
                    ? (isGraphMode ? 'Survey finished' : 'Finish counting at 0 m first.')
                    : null
                "
                :aria-label="
                  distanceLocked(distance)
                    ? `${distance} metres: ${isGraphMode ? 'survey finished' : 'finish counting at 0 metres first'}`
                    : isIntro && distance === 0
                      ? 'Start here: open 0 metres'
                      : surveyPointLabel(distance, surveySites[i])
                "
                :aria-expanded="activePoint === distance"
                :aria-describedby="
                  isDistanceCoachTarget(distance)
                    ? 'first-distance-coach'
                    : null
                "
                @click="moveTo(distance)"
              >
                <span
                  v-if="surveySites[i]?.complete"
                  class="line-point-completion"
                  aria-hidden="true"
                  >{{ surveySites[i].total === 0 ? "0" : "✓" }}</span
                >
                <span class="line-point-label">{{ distance }} m</span>
                <span
                  v-if="isIntro && distance === 0"
                  class="line-start-coach"
                  aria-hidden="true"
                  >Start at 0 m!</span
                >
              </button>
            </div>
          </div>

          <div
            v-if="showTally || (canRevealAllCounts && panelDistance === null)"
            ref="tallyRegion"
            class="number-line-inline-results"
            :class="{ 'has-tally': showTally }"
            :aria-label="showTally ? 'Counts and line graph' : null"
          >
            <div
              v-if="showTally"
              class="first-count-coach-wrap"
              :class="{ 'is-first-review': firstCountCoach }"
            >
              <div class="first-count-coach" role="status">
                <div class="first-count-demo" aria-hidden="true">
                  <img
                    :src="
                      SPECIES.find((animal) => animal.name === selectedSpecies)
                        ?.image
                    "
                    alt=""
                  />
                  <span class="first-count-demo-arrow">→</span>
                  <span
                    class="first-count-demo-counter"
                    :style="{ '--colour': colour }"
                  ></span>
                </div>
                <strong>1 {{ selectedSpecies.toLowerCase() }} = 1 counter</strong>
              </div>
              <span v-if="firstCountCoach" class="first-count-coach-pointer" aria-hidden="true"
                >↓</span
              >
            </div>
            <div class="graph-area">
              
              <div
                v-if="showTally"
                class="bar-stack-chart"
                :class="{
                  'is-empty': !selectedSpecies,
                  'is-graph-mode': selectedSpecies && isGraphMode,
                  'counters-hidden':
                    selectedSpecies && isGraphMode && isCountersHidden,
                }"
                :style="
                  selectedSpecies ? { '--row-height': rowHeight + 'px' } : null
                "
              >
                <div class="survey-y-title"><span>Number of {{ selectedSpecies.toLowerCase() }}s per m²</span></div>
                <div class="y-axis" :class="{ 'is-unit-labelled': surveyTickInterval === 1 }">
                  <template v-if="selectedSpecies">
                    <div
                      v-for="value in maxUnits + 1"
                      :key="value"
                      class="y-axis-tick"
                      :class="{ 'is-minor': (value - 1) % surveyTickInterval !== 0 }"
                      :aria-hidden="(value - 1) % surveyTickInterval !== 0 ? 'true' : null"
                      :style="{ bottom: (value - 1) * unitHeight + 'px' }"
                    >
                      {{ (value - 1) % surveyTickInterval === 0 ? value - 1 : '' }}
                    </div>
                  </template>
                </div>

                <div class="bar-stack-row">
                  <p v-if="!selectedSpecies" class="stack-placeholder">
                    Choose a distance and a snail to count.
                  </p>

                  <template v-else>
                    <!-- keyed by snail: a new snail starts its columns afresh -->
                    <div
                      v-for="(distance, i) in DISTANCES"
                      :key="selectedSpecies + distance"
                      class="stack-group"
                      :class="{
                        'is-current-distance': !allFound && !isGraphMode && selectedDistance === distance,
                        'is-first-count-coached':
                          firstCountCoach && selectedDistance === distance,
                        'is-count-cue-settled':
                          firstCountCoach && choiceAttentionReady,
                      }"
                    >
                      <div class="bar-stack-column">
                        <div
                          v-for="n in counts[i]"
                          :key="n"
                          class="stack-unit"
                          :style="{
                            animationDelay: (n - 1) * 0.05 + 's',
                            '--cylinder-diameter': CYLINDER_DIAMETER + 'px',
                            '--cylinder-height': UNIT_HEIGHT + 'px',
                          }"
                        >
                          <div
                            class="cylinder"
                            :style="{ '--colour': colour }"
                          />
                        </div>
                      </div>
                      <div class="bar-stack-label" :aria-label="`${distance} m: ${surveySites[i]?.complete ? counts[i] + ' recorded' : 'not complete'}`">
                        {{ distance }} m
                      </div>
                    </div>

                    <svg v-if="isGraphMode" class="line-graph-overlay">
                      <line
                        v-for="[a, b] in segments"
                        :key="a.distance + '-' + b.distance"
                        class="line-graph-path"
                        :x1="a.x"
                        :y1="a.y"
                        :x2="b.x"
                        :y2="b.y"
                      />
                      <line
                        v-for="point in points"
                        :key="'tick' + point.distance"
                        class="x-axis-tick-mark"
                        :x1="point.x"
                        :x2="point.x"
                        :y1="ground"
                        :y2="ground + 10"
                      />
                      <circle
                        v-for="point in points"
                        :key="'point' + point.distance"
                        class="line-graph-point"
                        :class="{
                          'is-connected': connected.includes(point.distance),
                          'is-next':
                            isGraphMode && point.distance === nextDistance,
                          'is-shake': shaking === point.distance,
                        }"
                        :cx="point.x"
                        :cy="point.y"
                        r="7"
                        :tabindex="isGraphMode && point.distance === nextDistance ? 0 : -1"
                        :aria-disabled="!isGraphMode || point.distance !== nextDistance"
                        role="button"
                        :aria-label="point.distance + ' metres point'"
                        @click="connect(point.distance)"
                        @keydown.enter.space.prevent="connect(point.distance)"
                      />
                    </svg>
                  </template>
                </div>
              </div>

              <p v-if="showTally" class="survey-axis-title survey-x-title">Distance from low tide mark (m)</p>
              <p v-if="surveyCountsRevealed && !allFound" class="survey-zero-reminder" role="status">Visit the remaining quadrat and record what you see.</p>
              <RecordedDataOption
                v-if="canRevealAllCounts && panelDistance === null"
                v-model:confirm="confirmRecordedCounts"
                @accept="revealAllSurveyCounts"
              />

              <div v-if="allFound" class="graph-build-prompt">
                <p v-if="buildInstruction" class="graph-build-instruction" :class="{ 'is-correction': connectHint }" role="status"><template v-if="isGraphMode && !graphComplete && connected.length === 0 && !connectHint">Distance is <strong>continuous data</strong>, so a line graph can show how counts change. </template>{{ buildInstruction }}</p>
                <div class="graph-toggle-row">
                  <Button
                    v-if="!isGraphMode"
                    class="graph-toggle-button survey-next-action"
                    @click="showDataPoints"
                  >
                    Show data points
                  </Button>
                  <Button
                    v-if="isGraphMode && graphComplete"
                    class="hide-counters-button"
                    :aria-label="isCountersHidden ? 'Show counters' : 'Remove counters'"
                    :class="{ 'is-active': isCountersHidden }"
                    @click="toggleCounters"
                  >
                    {{ isCountersHidden ? "Show counters" : "Remove counters" }}
                  </Button>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      <div class="instruction-card-actions">
        <Button v-if="graphComplete && lineReviewed" @click="reset">Try another snail</Button>
        <Button v-else :is-reset="true" @click="reset" />
      </div>
    </Card>
  </Activity>
</template>

<style scoped>
.instruction-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--space--lg);
  align-items: center;
  margin-bottom: var(--margin--xl);
  background: var(--bg--info);
}

.instruction-card h2 {
  margin: 0 0 var(--margin--sm);
  font-size: var(--font-size--lg);
}

.instruction-card p {
  margin: 0;
  line-height: 1.55;
}

/* ---- Frame: [left arrow] [line stage] [right arrow] ---- */

.line-frame {
  display: flex;
  align-items: center;
  justify-items: center;
  gap: clamp(var(--space--sm), 2vw, var(--space--xl));
  width: 100%;
}

.line-arrow {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  padding: 0;
  background: var(--bg--success--strong);
  border: var(--border--md);
  border-radius: var(--radius--round);
  box-shadow: var(--shadow--sm);
  cursor: pointer;
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease,
    background-color 0.15s ease,
    opacity 0.15s ease;
}

.line-arrow svg {
  width: 22px;
  height: 22px;
  stroke: var(--text);
  stroke-width: 3;
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.line-arrow:hover:not(:disabled),
.line-arrow:focus-visible:not(:disabled) {
  background: var(--bg--highlight);
  outline: none;
}

.line-arrow:active:not(:disabled) {
  box-shadow: var(--shadow--sm);
  transform: translateY(2px);
}

.line-arrow:disabled {
  cursor: not-allowed;
  opacity: 0.38;
  box-shadow: var(--shadow--sm);
  transform: none;
}

/*
    This only needs room for the track, labels below it, and the person
    image above it — the big panel is a separate block sitting above this
    in .line-panel-box now, not overlapping it via absolute positioning.
*/
.line-stage {
  position: relative;
  display: grid;
  grid-template-columns: auto;
  grid-template-rows: 5fr 2fr;
  min-width: 0;
  aspect-ratio: 2172 / 724; /* matches Rockplatform.png exactly */
  padding: 0 var(--padding--xl);
  overflow: visible;
  border: var(--border--md);
  border-radius: var(--radius--md);
  grid-row: 2;
  grid-column: 2;
  width: 100%;
  background-size: cover;
  background-repeat: no-repeat;
}

.line-track {
  position: relative;
  align-self: self-start;
  height: 8px;
  background: var(--bg--highlight--strong);
  border-radius: var(--radius--pill);
  z-index: 1;
}

.line-track::before,
.line-track::after {
  position: absolute;
  top: 50%;
  width: 0;
  height: 0;
  border-top: 13px solid transparent;
  border-bottom: 13px solid transparent;
  content: "";
  transform: translateY(-50%);
}

.line-track::before {
  left: -2px;
  border-right: 18px solid var(--line--highlight);
  transform: translate(-100%, -50%);
}

.line-track::after {
  right: -2px;
  border-left: 18px solid var(--line--highlight);
  transform: translate(100%, -50%);
}

.line-point {
  position: absolute;
  top: 50%;
  width: 22px;
  height: 22px;
  padding: 0;
  background: var(--bg--card);
  border: var(--border-width--xl) solid var(--line--highlight);
  border-radius: var(--radius--round);
  cursor: pointer;
  transform: translate(-50%, -50%);
  transition:
    background-color 0.2s ease,
    border-color 0.2s ease,
    transform 0.2s ease,
    text-shadow 0.2s ease;
  z-index: 2;
}

.line-point:hover,
.line-point:focus-visible,
.line-point.is-selected {
  background: var(--bg--highlight--strong);
  border-color: var(--line--accent);
  outline: none;
  transform: translate(-50%, -50%) scale(1.18);
  text-shadow:
    -2px -2px 0 var(--line),
    2px -2px 0 var(--line),
    -2px 2px 0 var(--line),
    2px 2px 0 var(--line),
    -2px 0px 0 var(--line),
    2px 0px 0 var(--line),
    0px -2px 0 var(--line),
    0px 2px 0 var(--line);
}

/* The original distance buttons are the only survey navigation. Their
   interiors show the selected animal's exact per-quadrat completion. */
.line-point.has-survey-progress {
  box-sizing: border-box;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-width: var(--border-width--lg);
  background: conic-gradient(
    var(--bg--success--strong) 0 var(--survey-fill),
    var(--bg--card) var(--survey-fill) 100%
  );
}
.line-point.has-survey-progress.is-survey-complete {
  background: var(--bg--success--strong);
}
.line-point-completion {
  color: var(--text--on-accent);
  font-family: inherit;
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--black);
  line-height: 1;
  text-shadow: none;
  pointer-events: none;
}

.line-point-label {
  position: absolute;
  top: 27px;
  left: 50%;
  width: max-content;
  color: var(--text--on-accent);
  text-shadow:
    -1px -1px 1px var(--line),
    1px 1px 1px var(--line),
    0 0 3px var(--line);
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
  transform: translateX(-50%);
}

.person-marker {
  position: relative;
  align-self: self-end;
  width: 54px;
  height: 72px;
  object-fit: contain;
  object-position: bottom center;
  transform: translateX(-50%);
  transition: left 3s ease;
  z-index: 1;
}

.line-panel-box {
  scroll-margin-top: 16px;
  display: grid;
  grid-template-columns: minmax(140px, 200px) minmax(0, 1fr);
  grid-template-rows: auto auto auto;
  align-items: start;
  justify-items: center;
  gap: var(--space--lg);
  width: 100%;
  max-width: 800px; /* optional: caps how wide it gets, tune to taste */
  margin-inline: auto; /* centers the box itself within its parent */
}

.activity-note {
  margin: var(--margin--xl) 0 var(--margin--xl);
  padding: var(--padding--lg);
  background: var(--bg--highlight);
  border: var(--border--md);
  border-radius: var(--radius--sm);
  line-height: 1.5;
  text-align: center;
}
.graph-complete-feedback {
  /* display: block; */
  margin: var(--margin--md) 0 var(--margin--xl);
  padding: var(--padding--lg);
  background: var(--bg--success);
  border: var(--border--lg);
  border-radius: var(--radius--md);
  box-shadow: var(--shadow--sm);
  color: var(--text);
  font-weight: var(--font-weight--bold);
  line-height: 1.5;
  text-align: center;
  animation: pop-fade-in 0.5s ease;
}

@media (prefers-reduced-motion: reduce) {
  .graph-complete-feedback {
    animation: none;
  }
}

@media (max-width: 900px) {
  .instruction-card {
    grid-template-columns: 1fr;
  }

  .line-frame {
    gap: var(--space--sm);
  }

  .line-arrow {
    width: 42px;
    height: 42px;
  }

  .line-arrow svg {
    width: 18px;
    height: 18px;
  }

  .person-marker {
    width: 46px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .person-marker,
  .line-point,
  .line-arrow {
    transition-duration: 0.01ms !important;
  }
}

/* ---- Reset button, next to the distance badge ---- */
.instruction-card-actions {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: var(--space--md);
}

.instruction-card-actions > * {
  align-self: center;
  max-width: 200px;
}

/* =================================================================
    Species picker: pick one of 3 animals to search for. Only hotspots
    matching the active species stay clickable everywhere else.
================================================================= */
.species-select-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space--lg);
  margin-bottom: var(--margin--xl);
}

.species-select-button-wrap {
  display: flex;
  flex-direction: column;
  gap: var(--space--md);
  align-items: center;
}

.number-line-animal-buttons {
  grid-row: 1 / 3;
  grid-column: 1;
  flex-direction: column;
  flex-wrap: nowrap;
  justify-content: flex-start;
  justify-self: center;
  align-self: center;
  margin-bottom: 0;
}

.species-select-button-wrap > .species-select-label {
  font-size: var(--font-size--base);
  font-weight: var(--font-weight--black);
  text-align: center;
}

/* A small overview for all three molluscs, even when the photo is closed.
   Full dot = site complete, outlined dot = site still needs work. */
.species-mini-checkpoints {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space--xs);
  min-height: 16px;
  margin-top: -6px;
}
.species-mini-checkpoint {
  display: grid;
  place-items: center;
  box-sizing: border-box;
  width: 15px;
  height: 15px;
  border: 1.5px solid var(--text--muted);
  border-radius: var(--radius--round);
  background: var(--bg--card);
  color: var(--text);
  font-size: var(--font-size--2xs);
  line-height: 1;
  font-weight: var(--font-weight--black);
}
.species-mini-checkpoint.is-partial {
  border-color: var(--line--accent);
  background: var(--bg--info);
}
.species-mini-checkpoint.is-complete {
  border-color: var(--line--success);
  background: var(--bg--success);
}

.species-select-button {
  width: clamp(80px, 9vw, 120px);
  height: clamp(80px, 9vw, 120px);
  padding: clamp(var(--padding--sm), 1.2vw, var(--padding--md));
  overflow: hidden;
  background: var(--bg--card);
  border: var(--border--md);
  border-radius: var(--radius--round);
  box-shadow: var(--shadow--sm);
  cursor: pointer;
  font-family: inherit;
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease,
    background-color 0.15s ease,
    border-color 0.15s ease;
}

.species-select-button img {
  width: 100%;
  object-fit: contain;
  user-select: none;
}

.species-select-button:hover:not(:disabled),
.species-select-button:focus-visible {
  background: var(--bg--highlight);
  outline: none;
}

.species-select-button:active {
  box-shadow: var(--shadow--sm);
  transform: translateY(2px);
}

.species-select-button:disabled {
  cursor: not-allowed;
  opacity: 0.38;
  box-shadow: var(--shadow--sm);
  transform: none;
}

.species-select-button.is-active {
  background: var(--bg--info);
  border-color: var(--line--accent);
  box-shadow: none;
  transform: translateY(3px);
  pointer-events: none;
}

/* =================================================================
    Per-distance counters for the selected species: one cylinder-stack
    column per distance (0/5/10/15/20 m), tall as how many of that
    animal were found there. Rebuilt on every click and every species
    switch. Column height and the y-axis both read from the same fixed
    --row-height custom property, and every cylinder "coin" is the
    same --cylinder-height as the JS constant that draws them, so the
    axis and the bars can never fall out of sync with each other.
================================================================= */
.bar-stack-chart {
  display: flex;
  align-items: flex-start;
  gap: 0;
  width: min(900px, 92%);
  padding: 0;
}
.graph-area {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: var(--space--md);
  transition: height 0.7s ease;
}

.bar-stack-row::before {
  position: absolute;
  top: var(--row-height);
  left: 0;
  right: 0;
  height: 4px;
  background: var(--charcoal);
  content: "";
  z-index: 0;
  transition: top 0.7s ease;
}

.bar-stack-row {
  position: relative;
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  justify-content: space-between;
  flex: 1 1 auto;
  min-width: 0;
  gap: 0;
}

.bar-stack-row .stack-placeholder {
  margin: 0;
  padding: 40px 0;
  color: var(--text--muted);
  text-align: center;
}

.stack-group {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space--sm);

  flex: 1;
  min-width: 0;
}

.bar-stack-column {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;

  width: 100%;
  height: var(--row-height, 200px);
  transition: height 0.7s ease;

  perspective: 700px;
}

/* ---- y-axis: sits to the left of the bars, close in, its line
    running flush down into the chart's bottom border so the two form
    one continuous corner, the way a plotted axis normally looks. One
    tick per whole animal, spaced exactly --cylinder-height apart. ---- */
.y-axis {
  position: relative;
  flex: 0 0 auto;
  width: 0;
  height: var(--row-height, 200px);
  margin-right: var(--space--xs);
  opacity: 0;
  overflow: visible;
  transition:
    opacity 0.2s ease,
    width 0.2s ease,
    margin-right 0.2s ease,
    height 0.7s ease;
}

.bar-stack-chart.is-graph-mode .y-axis {
  width: 44px;
  margin-right: 0;
  opacity: 1;
}

.y-axis::after {
  position: absolute;
  top: 0;
  right: 0;
  bottom: -4px;
  width: 4px;
  background: var(--charcoal);
  content: "";
}

.y-axis-tick {
  position: absolute;
  right: 12px;
  left: 0;
  height: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  color: var(--text--muted);
  font-size: var(--font-size--xs);
  font-weight: var(--font-weight--bold);
  transition: bottom 0.7s ease;
}

.y-axis-tick::after {
  position: absolute;
  top: 0;
  right: -12px;
  width: 9px;
  height: 3px;
  background: var(--charcoal);
  content: "";
  transform: translateY(-50%);
}

/* ---- Line-graph overlay: shown instead of the cylinders once toggled.
    "Hide Counters" reuses this same rule (cylinders are already hidden)
    and just gives the chart more vertical room via a taller
    --row-height, computed in JS, so the line reads more clearly. The
    distance labels stay visible underneath for reference. ---- */
.bar-stack-chart.counters-hidden .bar-stack-column {
  opacity: 0;
}

/* The exact count under each column is redundant once the line graph
    (with its own y-axis) is showing, so hide it and keep just the
    distance label. */
.bar-stack-chart.is-graph-mode .bar-stack-label span {
  display: none;
}

.x-axis-tick-mark {
  stroke: var(--line);
  stroke-width: 3;
}

.line-graph-overlay {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;

  opacity: 0;
  pointer-events: none;
  overflow: visible;
  transition:
    opacity 0.2s ease,
    top 0.7s ease;
}

.bar-stack-chart.is-graph-mode .line-graph-overlay {
  opacity: 1;
  /* The overlay itself stays click-through (pointer-events: none above)
        so it never blocks the cylinders/labels underneath; only the
        plotted points opt back in below. */
  pointer-events: auto;
}

.line-graph-path {
  fill: none;
  stroke: var(--line--accent);
  stroke-width: 3;
  stroke-linecap: round;
  stroke-linejoin: round;
  /* x1/y1/x2/y2 aren't real CSS properties on <line>, so a CSS
       transition here would be silently ignored — the endpoints are
       animated by hand in JS instead (see animateSvgAttrs). */
}

/* Every distance's point is plotted and clickable from the start;
    clicking one connects it into the line in the order points are
    clicked. Unclicked points are hollow so it's clear which ones
    still need connecting. */
.line-graph-point {
  fill: var(--bg--surface);
  stroke: var(--line--accent);
  stroke-width: 3;
  cursor: pointer;
  /* No cx/cy transition here on purpose: this point's position gets
       re-measured and re-drawn every animation frame while the chart's
       own height transition runs (see trackOverlayDuringTransition in
       JS), which is what actually produces its smooth motion. A CSS
       transition restarted by each of those frame-by-frame updates
       fights that instead of helping — it's how the point ended up
       lagging behind the axis. */
  transition:
    fill 0.15s ease,
    stroke-width 0.15s ease;
}

.line-graph-point:hover,
.line-graph-point:focus-visible {
  stroke-width: 4;
  outline: none;
}

.line-graph-point.is-connected {
  fill: var(--bg--accent--strong);
}

.line-graph-point.is-shake {
  animation: nlGraphPointShake 0.3s ease;
}

@keyframes nlGraphPointShake {
  0%,
  100% {
    transform: translateX(0);
  }
  25% {
    transform: translateX(-3px);
  }
  75% {
    transform: translateX(3px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .line-graph-point.is-shake {
    animation: none;
  }
}

.graph-toggle-row {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: var(--space--md);
  margin-top: var(--margin--lg);
}

.graph-toggle-button,
.hide-counters-button {
  padding: var(--padding--md) var(--padding--lg);
  background: var(--bg--surface);
  border: var(--border--md);
  border-radius: var(--radius--sm);
  box-shadow: var(--shadow--sm);
  --ui-color: var(--text);
  font-family: inherit;
  font-size: 0.92rem;
  font-weight: var(--font-weight--bold);
  cursor: pointer;
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease,
    background-color 0.15s ease;
  z-index: 1;
}

.graph-toggle-button:hover:not(:disabled),
.graph-toggle-button:focus-visible:not(:disabled),
.hide-counters-button:hover:not(:disabled),
.hide-counters-button:focus-visible:not(:disabled) {
  background: var(--bg--info);
  outline: none;
}

.graph-toggle-button:active:not(:disabled),
.hide-counters-button:active:not(:disabled) {
  box-shadow: var(--shadow--sm);
  transform: translateY(2px);
}

.graph-toggle-button:disabled,
.hide-counters-button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.hide-counters-button.is-active {
  background: var(--bg--info);
  border-color: var(--line--accent);
  box-shadow: 0 var(--shadow--size--sm) 0 var(--line--accent);
}

.stack-unit {
  position: relative;
  width: var(--cylinder-diameter);
  height: var(--cylinder-height);
  opacity: 0;
  animation: nlBarStackSegmentRise 0.3s ease-out forwards;
}

.cylinder {
  --colour: white;

  position: absolute;
  left: 50%;
  top: 50%;

  width: var(--cylinder-diameter);
  height: var(--cylinder-height);

  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--colour) 20%, transparent) 0%,
    var(--colour) 35%,
    var(--colour) 80%,
    rgba(0, 0, 0, 0.8) 100%
  );

  box-sizing: border-box;
  border: var(--border--md);
  border-radius: 3px;
  transform: translate(-50%, -50%);
}

.bar-stack-label {
  width: fit-content;
  text-align: center;
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
  transition: top 0.7s ease;
}

.bar-stack-label span {
  display: block;
  margin-top: 2px;
  color: var(--text--muted);
  font-weight: var(--font-weight--medium);
  font-size: var(--font-size--xs);
}

@keyframes nlBarStackSegmentRise {
  from {
    opacity: 0;
    translate: 0 8px;
  }
  to {
    opacity: 1;
    translate: 0 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .stack-unit {
    animation: none;
    opacity: 1;
  }
}

@media (max-width: 640px) {
  .bar-stack-row {
    gap: var(--space--lg);
  }

  .bar-stack-label {
    width: 60px;
  }
}

/* =================================================================
   NUMBER LINE ACTIVITY - COMPACT INTEGRATED LAYOUT
   Keeps the original activity logic/visual language, but uses one
   species picker and aligns the 5 distance points with the 5 graph
   columns beneath them.
   ================================================================= */

.number-line-workspace .line-frame {
  align-items: flex-start;
}

.number-line-workspace .line-panel-box {
  grid-template-columns: minmax(120px, 170px) minmax(0, 1fr);
  grid-template-rows: auto auto auto;
  gap: var(--space--lg) var(--space--lg);
  width: 100%;
  max-width: 920px;
}

/* The same three buttons control both searching and graphing. */
.number-line-workspace .number-line-animal-buttons {
  grid-column: 1;
  grid-row: 1 / 4;
  align-self: start;
  padding-top: 2px;
}

.number-line-workspace .number-line-animal-buttons .species-select-button {
  width: clamp(68px, 7vw, 84px);
  height: clamp(68px, 7vw, 84px);
  padding: var(--padding--sm);
}

.number-line-workspace .number-line-animal-buttons .species-select-button-wrap {
  gap: var(--space--sm);
}

.number-line-workspace
  .number-line-animal-buttons
  .species-select-button-wrap
  > .species-select-label {
  max-width: 135px;
  font-size: var(--font-size--sm);
  line-height: 1.2;
}

/* The number-line track uses the full right-column width. The 10/30/50/70/90
   point positions therefore match the centres of five equal graph columns. */
.number-line-workspace .line-stage {
  grid-column: 2;
  grid-row: 2;
  width: 100%;
  padding-inline: 0;
}

.number-line-workspace .line-track {
  width: 100%;
}

/* Step 2 stays directly under the walking track instead of becoming a
   second full-width card with another set of animal buttons. */
.number-line-workspace .number-line-inline-results {
  grid-column: 2;
  grid-row: 3;
  width: 100%;
  min-width: 0;
  margin-top: 2px;
  padding-top: var(--padding--lg);
  border-top: var(--border-width--md) dashed rgba(48, 51, 47, 0.35);
}

.number-line-results-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space--md);
  margin-bottom: var(--margin--sm);
}

.number-line-results-heading .challenge-step-label {
  flex: 0 0 auto;
  margin: 0;
}

.number-line-results-heading p {
  margin: 0;
  color: var(--text--muted);
  font-size: var(--font-size--sm);
  line-height: 1.35;
  text-align: right;
}

.number-line-workspace .graph-area,
.number-line-workspace .bar-stack-chart {
  width: 100%;
}

.number-line-workspace .bar-stack-chart {
  position: relative;
  max-width: none;
}

.number-line-workspace .bar-stack-row {
  width: 100%;
  gap: 0;
}

/* Keep the y-axis out of the flex layout so switching to line-graph mode
   does not shift the five x positions sideways. */
.number-line-workspace .y-axis {
  position: absolute;
  top: 0;
  left: -42px;
  z-index: 4;
  width: 38px;
  margin-right: 0;
  opacity: 0;
  pointer-events: none;
}

.number-line-workspace .bar-stack-chart.is-graph-mode .y-axis {
  width: 38px;
  margin-right: 0;
  opacity: 1;
}

/* Visually connect the person's current distance with the matching count. */
.number-line-workspace .stack-group {
  border-radius: var(--radius--sm);
  transition:
    background-color 0.18s ease,
    box-shadow 0.18s ease;
}

.number-line-workspace .stack-group.is-current-distance {
  background: rgba(255, 240, 168, 0.58);
  box-shadow: inset 0 0 0 2px rgba(255, 205, 29, 0.7);
}

.number-line-workspace .bar-stack-row .stack-placeholder {
  width: 100%;
  padding: var(--padding--xl) var(--padding--md);
}

@media (max-width: 900px) {
  .number-line-workspace .line-panel-box {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto auto auto auto;
    gap: var(--space--md);
  }

  .number-line-workspace .number-line-animal-buttons {
    grid-column: 1;
    grid-row: 1;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: center;
    padding-top: 0;
  }

  .number-line-workspace .line-stage {
    grid-column: 1;
    grid-row: 3;
  }

  .number-line-workspace .number-line-inline-results {
    grid-column: 1;
    grid-row: 4;
  }

  .number-line-results-heading {
    display: block;
  }

  .number-line-results-heading p {
    margin-top: var(--margin--sm);
    text-align: left;
  }

  .number-line-workspace .y-axis {
    left: 0;
  }
}

/* =================================================================
   NUMBER LINE ACTIVITY - V3 POLISH
   Clear empty/reset state, a simple reveal-points -> connect-points
   flow, more breathing room around controls, and better alignment of
   the species picker while a quadrat is open.
   ================================================================= */

/* The empty/reset state is a prompt, not a half-built graph. */
.number-line-workspace .bar-stack-chart.is-empty .bar-stack-row::before {
  display: none;
}

.number-line-workspace .bar-stack-chart.is-empty {
  min-height: 58px;
}

/* Step 3 appears only after every animal of the selected species has
   been found, so students do not see a disabled graph button early. */
.number-line-workspace .graph-build-prompt {
  width: min(680px, 100%);
  margin: var(--margin--xl) auto var(--space--xs);
  padding: var(--padding--lg);
  background: var(--bg--info);
  border: var(--border--md);
  border-radius: var(--radius--md);
  text-align: center;
}

.number-line-workspace .graph-build-prompt[hidden] {
  display: none !important;
}

.number-line-workspace .graph-build-prompt .challenge-step-label {
  margin-bottom: var(--margin--sm);
}

.number-line-workspace .graph-build-instruction {
  margin: 0;
  color: var(--text);
  line-height: 1.45;
}

.number-line-workspace .graph-build-prompt .graph-toggle-row {
  margin-top: var(--margin--md);
}

/* Only offered once a student has checked every quadrat and spent long
   enough searching without finding every animal of the selected type. */
.number-line-workspace .find-all-prompt {
  width: min(680px, 100%);
  margin: var(--margin--xl) auto var(--space--xs);
  padding: var(--padding--lg);
  background: var(--bg--highlight);
  border: var(--border--md);
  border-radius: var(--radius--md);
  text-align: center;
}

.number-line-workspace .find-all-prompt[hidden] {
  display: none !important;
}

.number-line-workspace .find-all-prompt .challenge-step-label {
  margin-bottom: var(--margin--sm);
}

.number-line-workspace .find-all-instruction {
  margin: 0;
  color: var(--text);
  line-height: 1.45;
}

.number-line-workspace .find-all-prompt .graph-toggle-row {
  margin-top: var(--margin--md);
}

/* Give the graph controls their own space instead of visually merging
   with the reset control below the activity. */
.number-line-workspace .number-line-inline-results {
  padding-bottom: var(--padding--md);
}

.number-line-workspace .instruction-card-actions {
  margin-top: var(--margin--xl);
}

/* Make the next point visually obvious during the connect-the-points
   step. The JS also rejects out-of-order clicks with a short shake. */
.number-line-workspace .line-graph-point.is-next:not(.is-connected) {
  fill: var(--bg--highlight);
  stroke-width: 5;
  filter: drop-shadow(0 0 3px var(--yellow));
}

/* While a quadrat is open, centre the animal selector beside it rather
   than leaving it pinned to the panel's top. */
@media (min-width: 901px) {
  .number-line-workspace
    .line-panel-box:has(.stage-panel)
    .number-line-animal-buttons {
    grid-row: 1;
    align-self: center;
  }
  /* While the panel grows/shrinks, keep the buttons spanning every row so the
     panel's row (and the number line under it) follows the panel smoothly. */
  .number-line-workspace
    .line-panel-box.is-panel-resizing
    .number-line-animal-buttons {
    grid-row: 1 / 4;
    align-self: start;
  }
}
/* First-screen coaching: a small clickable extension of the real 0 m
   button, not a duplicate navigation system or a blocking tutorial. */
.number-line-workspace .line-frame {
  margin-top: var(--margin--lg);
}
.line-point.is-start-target {
  z-index: 3;
}
.line-point.is-start-target::before {
  content: "";
  position: absolute;
  inset: -9px;
  border: var(--border-width--lg) solid var(--yellow--soft, #fff0a8);
  border-radius: var(--radius--round);
  pointer-events: none;
  animation: line-start-pulse 2.2s ease-in-out infinite;
}
.line-start-coach {
  position: absolute;
  z-index: 5;
  bottom: 22px;
  left: calc(100% + 12px);
  display: block;
  width: max-content;
  max-width: 160px;
  padding: var(--padding--sm) var(--padding--md);
  background: var(--yellow--soft, #fff0a8);
  border: var(--border-width--md) solid var(--charcoal, #30332f);
  border-radius: var(--radius--sm);
  box-shadow: 0 2px 0 var(--charcoal, #30332f);
  color: var(--text, #30332f);
  font-family: inherit;
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
  line-height: 1.2;
  text-align: center;
  text-shadow: none;
  white-space: nowrap;
  cursor: pointer;
}
.line-start-coach::before {
  content: "";
  position: absolute;
  left: -9px;
  bottom: 3px;
  width: 13px;
  height: 13px;
  background: inherit;
  border-left: var(--border-width--md) solid var(--charcoal, #30332f);
  border-bottom: var(--border-width--md) solid var(--charcoal, #30332f);
  transform: skewY(-20deg) rotate(45deg);
}
@keyframes line-start-pulse {
  0% {
    transform: scale(0.8);
    opacity: 1;
  }
  100% {
    transform: scale(1.6);
    opacity: 0;
  }
}
/* Preserve the original tally and graph layout after the first observation. */
.number-line-workspace .number-line-inline-results.has-tally {
  animation: tally-first-reveal 0.35s ease-out;
}
@keyframes tally-first-reveal {
  from {
    opacity: 0;
    transform: translateY(5px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
@media (max-width: 480px) {
  .line-start-coach {
    bottom: 16px;
    left: calc(100% + 9px);
    padding: var(--padding--sm);
    font-size: var(--font-size--sm);
  }
}
@media (prefers-reduced-motion: reduce) {
  .line-point.is-start-target::before,
  .number-line-workspace .number-line-inline-results.has-tally {
    animation: none;
  }
}
/* The second tutorial cue points to the group, not one preferred animal.
   In-flow so it never covers the photo or intercepts any animal button. */
.animal-choice-coach-wrap {
  display: flex;
  justify-content: center;
  max-width: 100%;
  margin: 0 0 var(--space--xs);
}
.animal-choice-coach {
  position: relative;
  display: block;
  box-sizing: border-box;
  width: max-content;
  max-width: min(158px, 100%);
  padding: var(--padding--sm) var(--padding--md);
  border: var(--border-width--md) solid var(--charcoal, #30332f) !important;
  border-radius: var(--radius--sm);
  box-shadow: 0 2px 0 var(--charcoal, #30332f);
  background: var(--yellow--soft, #fff0a8);
  color: var(--text, #30332f);
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
  line-height: 1.25;
  text-align: center;
}
/* No downward pointer: the instruction belongs to all three choices. */
@media (max-width: 900px) {
  .animal-choice-coach-wrap {
    flex: 0 0 100%;
  }
  .animal-choice-coach {
    max-width: 100%;
  }
}

/* Trial 3: keep the initial route focused on 0 m. Disabled checkpoints
   retain their labels and geometry; no misleading hover or progress fill. */
.line-point:disabled,
.line-point:disabled:hover {
  background: #eeeae0;
  border-color: #b9b49f;
  cursor: not-allowed;
  transform: translate(-50%, -50%);
}
/* Give all three choices exactly the same visual emphasis. The ring is
   outside the button, never intercepts clicks and does not change layout. */
.number-line-animal-buttons.is-choice-coached
  .species-select-button:not(:disabled) {
  outline: 3px solid var(--yellow--soft, #fff0a8);
  outline-offset: 2px;
  box-shadow:
    var(--shadow--sm),
    0 0 0 5px var(--yellow--soft, #fff0a8);
  animation: animal-choice-pulse 2.4s ease-in-out infinite;
}
@keyframes animal-choice-pulse {
  0%,
  100% {
    box-shadow:
      var(--shadow--sm),
      0 0 0 4px var(--yellow--soft, #fff0a8);
  }
  50% {
    box-shadow:
      var(--shadow--sm),
      0 0 0 9px var(--yellow--soft, #fff0a8);
  }
}
.number-line-animal-buttons.is-choice-coached
  .species-select-button:focus-visible {
  outline-color: var(--line--accent);
}
@media (prefers-reduced-motion: reduce) {
  .number-line-animal-buttons.is-choice-coached
    .species-select-button:not(:disabled) {
    animation: none;
  }
}
/* Trial 5: a compact visual beside the first count, not a banner or a button. */
.first-count-coach-wrap {
  position: relative;
  padding-bottom: var(--padding--md);
  margin-bottom: var(--space--xs);
}
.first-count-coach {
  position: relative;
  display: grid;
  justify-items: center;
  gap: var(--space--xs);
  width: max-content;
  max-width: 100%;
  box-sizing: border-box;
  margin: var(--space--xs) 0 0;
  padding: var(--padding--sm) var(--padding--md) var(--padding--sm);
  border-left: var(--border-width--lg) solid var(--yellow, #ffcc25);
  border-radius: 0 var(--radius--sm) var(--radius--sm) 0;
  background: #fff8db;
  color: var(--text, #30332f);
  font-size: var(--font-size--sm);
  line-height: 1.25;
  text-align: left;
}
.first-count-demo {
  display: flex;
  align-items: center;
  gap: var(--space--sm);
}
.first-count-demo img {
  display: block;
  width: 31px;
  height: 31px;
  object-fit: contain;
}
.first-count-demo-arrow {
  font-weight: var(--font-weight--bold);
  font-size: 1.1rem;
}
.first-count-demo-counter {
  display: block;
  width: 49px;
  height: 10px;
  box-sizing: border-box;
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--colour) 20%, var(--bg--surface)),
    var(--colour) 35%,
    var(--colour) 80%,
    #30332f
  );
  border: var(--border-width--md) solid var(--charcoal, #30332f);
  border-radius: 3px;
}
.first-count-coach-pointer {
  position: absolute;
  bottom: -1px;
  left: 10%;
  transform: translateX(-50%);
  font-size: 1.15rem;
  font-weight: var(--font-weight--bold);
  color: #8a6911;
  line-height: 1;
  pointer-events: none;
}
.number-line-workspace .stack-group.is-first-count-coached {
  animation: first-counter-pulse 2.6s ease-in-out infinite;
}
@keyframes first-counter-pulse {
  0%,
  100% {
    box-shadow: inset 0 0 0 2px var(--yellow, #ffcc25);
  }
  50% {
    box-shadow:
      inset 0 0 0 4px var(--yellow, #ffcc25),
      0 0 0 3px var(--yellow--soft, #fff0a8);
  }
}
.number-line-workspace .bar-stack-label span {
  font-size: var(--font-size--base);
  font-weight: var(--font-weight--bold);
  color: var(--text, #30332f);
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}
.first-count-return-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space--xs);
  padding: var(--padding--sm) var(--padding--md);
  max-width: 100%;
  background: var(--charcoal, #30332f);
  color: #fff;
  border: var(--border-width--md) solid var(--charcoal, #30332f);
  border-radius: var(--radius--sm);
  box-shadow: 0 2px 0 #131512;
  font: inherit;
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
  line-height: 1.3;
  cursor: pointer;
}
.first-count-return-button:hover {
  background: #484c44;
}
.first-count-return-button:focus-visible {
  outline: 3px solid var(--purple, #754bff);
  outline-offset: 3px;
}
@media (max-width: 900px) {
  .number-line-results-heading {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space--sm);
  }
  .number-line-results-heading p {
    margin: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .number-line-workspace .stack-group.is-first-count-coached {
    animation: none;
    box-shadow: inset 0 0 0 3px var(--yellow, #ffcc25);
  }
}
/* The alternate distances have a quiet, non-interactive ring during the
   first tally review. No ongoing prompt or animation once searching resumes. */
.line-point.is-distance-coached:not(:disabled) {
  box-shadow: 0 0 0 3px var(--yellow--soft, #fff0a8);
}
.line-point.is-distance-coached:focus-visible {
  outline: 3px solid var(--purple, #754bff);
  outline-offset: 4px;
}
/* Trial 9: focus first on the count, then on a pair of genuine actions. */
.first-count-next {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-start;
  align-items: center;
  gap: var(--space--sm) var(--space--md);
  margin-top: var(--margin--lg);
  padding: var(--padding--md) 0 2px;
  animation: first-count-actions-arrive 0.45s ease-out both;
}
.first-count-next-label {
  color: var(--text, #30332f);
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
}
.first-count-next .first-count-return-button,
.first-count-distance-button {
  min-height: 40px;
  text-align: center;
}
.first-count-distance-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space--sm);
  max-width: 100%;
  padding: var(--padding--sm) var(--padding--md);
  border: var(--border-width--md) solid var(--charcoal, #30332f);
  border-radius: var(--radius--sm);
  background: var(--yellow--soft, #fff0a8);
  color: var(--text, #30332f);
  box-shadow: 0 2px 0 var(--charcoal, #30332f);
  font: inherit;
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
  line-height: 1.3;
  cursor: pointer;
}
.first-count-distance-button:hover {
  background: var(--yellow, #ffcc25);
}
.first-count-distance-button:focus-visible {
  outline: 3px solid var(--purple, #754bff);
  outline-offset: 3px;
}
@keyframes first-count-actions-arrive {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
.distance-choice-prompt {
  position: absolute;
  z-index: 3;
  bottom: 36%;
  left: 50%;
  transform: translateX(-50%);
  box-sizing: border-box;
  width: max-content;
  max-width: 90%;
  padding: var(--padding--sm) var(--padding--md);
  background: #fff8db;
  border-left: var(--border-width--lg) solid var(--yellow, #ffcc25);
  border-radius: 0 7px 7px 0;
  color: var(--text, #30332f);
  font-size: clamp(0.71rem, 1.9vw, 0.85rem);
  line-height: 1.25;
  font-weight: var(--font-weight--bold);
  text-align: center;
  pointer-events: none;
}
/* A short acknowledgement in the existing map bubble, not a new control. */
.completion-coach-success {
  display: block;
  margin-bottom: 2px;
  color: #176447;
}
.line-stage:focus {
  outline: none;
}
.line-stage:focus-visible {
  outline: 2px solid var(--purple, #754bff);
  outline-offset: 4px;
}
.line-point.is-distance-coached:not(:disabled) {
  animation: new-distance-pulse 2.4s ease-in-out infinite;
}
@keyframes new-distance-pulse {
  0%,
  100% {
    box-shadow: 0 0 0 3px var(--yellow--soft, #fff0a8);
  }
  50% {
    box-shadow: 0 0 0 7px var(--yellow--soft, #fff0a8);
  }
}
@media (max-width: 520px) {
  .first-count-next-label {
    flex: 1 1 100%;
  }
  .first-count-next button {
    flex: 1 1 145px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .line-point.is-distance-coached:not(:disabled),
  .first-count-next {
    animation: none;
  }
}
/* Trial 8: leave a quiet task reminder, and show real saved counts
   without bringing back the five little checkpoint dots. */
.animal-choice-coach.is-reminder {
  border-color: transparent;
  background: #fff8db;
  box-shadow: none;
  color: var(--text, #30332f);
  font-weight: var(--font-weight--semibold);
}
.number-line-workspace .species-saved-count {
  display: inline-flex;
  align-items: center;
  gap: var(--space--xs);
  margin-top: -3px;
  color: var(--text, #30332f);
  font-size: var(--font-size--xs);
  font-weight: var(--font-weight--semibold);
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.species-saved-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  flex: 0 0 8px;
  background: var(--species-colour);
  border: var(--border-width--sm) solid var(--charcoal, #30332f);
  border-radius: var(--radius--round);
}
.tally-species-summary strong {
  color: var(--text, #30332f);
  font-weight: var(--font-weight--bold);
}

/* Trial 11: one spotlight around both choices, with enough space to
   breathe. The counter keeps its warm tint but stops pulsing once the
   handoff reaches the decision card. No shadow on adjacent buttons overlaps. */
.number-line-workspace
  .stack-group.is-first-count-coached.is-count-cue-settled {
  animation: none;
  box-shadow: inset 0 0 0 2px var(--yellow, #ffcc25);
}
.first-count-next {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-content: stretch;
  justify-items: stretch;
  align-items: stretch;
  gap: var(--space--sm);
  box-sizing: border-box;
  width: min(100%, 350px);
  margin: var(--margin--lg) auto var(--margin--sm);
  padding: var(--padding--md) var(--padding--lg) var(--padding--lg);
  border: var(--border-width--md) solid #e8ce79;
  border-radius: var(--radius--sm);
  background: #fff9df;
  box-shadow: 0 var(--shadow--size--sm) 0 rgba(48, 51, 47, 0.08);
  animation: first-count-actions-arrive 0.35s ease-out both;
}
.first-count-next-label {
  text-align: center;
  font-size: var(--font-size--base);
}
.first-count-next-actions {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space--sm);
  min-width: 0;
}
.first-count-next .first-count-return-button,
.first-count-next .first-count-distance-button {
  width: 100%;
  min-width: 0;
  min-height: 42px;
  box-sizing: border-box;
  animation: none;
  white-space: normal;
}
.first-count-next .first-count-distance-button {
  background: #fffdfa;
}
.first-count-next .first-count-distance-button:hover {
  background: var(--yellow--soft, #fff0a8);
}
.first-count-next.is-choice-attention {
  border-color: #e7b81f;
  animation: first-count-card-breathe 2.8s ease-in-out infinite;
}
@keyframes first-count-card-breathe {
  0%,
  100% {
    box-shadow:
      0 0 0 3px rgba(255, 204, 37, 0.28),
      0 var(--shadow--size--sm) 0 rgba(48, 51, 47, 0.08);
  }
  50% {
    box-shadow:
      0 0 0 7px rgba(255, 204, 37, 0.38),
      0 var(--shadow--size--sm) 0 rgba(48, 51, 47, 0.08);
  }
}
.first-count-next.is-choice-attention:focus-within {
  animation: none;
  box-shadow: 0 0 0 3px rgba(255, 204, 37, 0.38);
}
@media (prefers-reduced-motion: reduce) {
  .first-count-next,
  .first-count-next.is-choice-attention {
    animation: none;
    box-shadow: 0 0 0 3px rgba(255, 204, 37, 0.4);
  }
}

.survey-tide-labels { position:absolute; top:8px; left:10px; right:10px; display:flex; justify-content:space-between; pointer-events:none; }
.survey-tide-labels span { background:rgba(255,255,255,.92); color:#30332f; padding:var(--space--xs) var(--padding--sm); border-radius:6px; font-size: var(--font-size--xs); font-weight: var(--font-weight--bold); }
.number-line-workspace .survey-axis-title { width:100%; text-align:center; font-size: var(--font-size--sm); font-weight: var(--font-weight--bold); margin:2px 0; }
.number-line-workspace .survey-x-title { margin-top:var(--margin--sm); }
.number-line-workspace .first-count-coach-wrap:not(.is-first-review) { padding-bottom:0; margin-bottom:var(--margin--sm); }
.number-line-workspace .first-count-coach-wrap:not(.is-first-review) .first-count-coach { background:#f5f6f3; border-color:#b1b9b1; }
.number-line-workspace .species-select-button.is-active:disabled { opacity:1; filter:none; cursor:default; }
.number-line-workspace .bar-stack-chart .y-axis { opacity:1; }
.number-line-workspace .graph-build-prompt { background:transparent; border:0; box-shadow:none; padding:var(--space--xs) 0; margin-top:var(--margin--sm); }
/* Match the instruction treatment in the later graphs without adding another panel. */
.number-line-workspace .graph-build-prompt .graph-build-instruction {
  background: #f4f7f6; border-left: var(--border-width--lg) solid #698378; border-radius: 7px;
  padding: var(--padding--sm) var(--padding--md); font-weight: 650; font-size: var(--font-size--sm); line-height: 1.4;
}
.number-line-workspace .graph-build-prompt .graph-build-instruction.is-correction {
  background: #fff0df; border-left-color: #c86b24;
}
.number-line-workspace .survey-next-action, .number-line-workspace .line-graph-point.is-next:not(.is-connected) { animation:survey-next-pulse 2s ease-in-out infinite; }
@keyframes survey-next-pulse { 0%,100%{filter:drop-shadow(0 0 2px #d6a327);} 50%{filter:drop-shadow(0 0 7px #ffcc25);} }
@media(prefers-reduced-motion:reduce){ .number-line-workspace .survey-next-action,.number-line-workspace .line-graph-point.is-next:not(.is-connected){animation:none; outline:2px solid #d6a327;} }


/* Keep the graph and map centres aligned on narrow displays; reserve room for y-axis numbers. */
.number-line-workspace .line-point.is-survey-complete:disabled { background: var(--bg--success--strong); border-color: var(--line--highlight); opacity:1; cursor:default; }
.number-line-workspace .graph-build-prompt .graph-toggle-row { margin-top:var(--margin--sm); }
.number-line-workspace .graph-build-prompt:has(.survey-next-action) .graph-toggle-row { margin-top:0; }
@media(max-width:900px){
  .number-line-workspace .line-stage,.number-line-workspace .number-line-inline-results { width:calc(100% - 30px); margin-left:var(--margin--xl); }
  .number-line-workspace .y-axis { left:-29px; width:25px; }
  .number-line-workspace .bar-stack-chart.is-graph-mode .y-axis { width:25px; }
  .number-line-workspace .y-axis-tick { font-size: var(--font-size--2xs); right:8px; }
  .number-line-workspace .y-axis-tick::after { right:-8px; width:6px; }
}
/* Finished survey: one compact, aligned platform-to-graph workspace.
   These rules never affect searching or the 5m guidance. */
.number-line-workspace .is-survey-overview .number-line-inline-results {
  padding-top: var(--padding--sm);
  padding-bottom: var(--space--xs);
  margin-top: 0;
}
.number-line-workspace .is-survey-overview .first-count-coach-wrap {
  margin: 0 0 var(--space--xs);
  padding: 0;
}
.number-line-workspace .is-survey-overview .first-count-coach {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--space--sm) var(--space--md);
  margin: 0 auto;
  padding: var(--space--xs) var(--padding--sm);
  text-align: center;
}
.number-line-workspace .is-survey-overview .first-count-demo img {
  width: 25px;
  height: 25px;
}
.number-line-workspace .is-survey-overview .graph-area { gap: var(--space--xs); }
.number-line-workspace .is-survey-overview .survey-x-title { margin-top: var(--space--xs); }
.number-line-workspace .is-survey-overview .graph-build-prompt { margin-top: 2px; }
.number-line-workspace .is-survey-overview .stack-unit { max-width: 85%; }
.number-line-workspace .is-survey-overview .cylinder { max-width: 100%; }

/* Full unit marks preserve the counter-to-number mapping without labelling
   every value on the larger scales. Match the intervals in both views. */
.number-line-workspace .y-axis-tick.is-minor::after {
  width: 5px;
  height: 1px;
  background: var(--text--muted, #68736a);
}
/* The eight-unit elephant stack has 10px between labels. Keep them
   distinct while the counters are present; the line-only view is larger. */
.number-line-workspace .bar-stack-chart:not(.counters-hidden) .y-axis-tick {
  line-height: 1;
}
.number-line-workspace .bar-stack-chart:not(.counters-hidden) .y-axis.is-unit-labelled .y-axis-tick {
  font-size: var(--font-size--2xs);
}
@media (max-width: 900px) {
  .number-line-workspace .y-axis-tick.is-minor::after { width: 3px; }
}
/* The visible track begins at 0 m and ends at 20 m. The full-width
   positioning surface still matches the five graph column centres. */
.number-line-workspace .line-track { background: transparent; }
.number-line-workspace .line-track::before {
  left: var(--survey-track-start, 10%); right: var(--survey-track-end, 10%);
  width: auto; height: 8px; border: 0; border-radius: var(--radius--pill);
  background: var(--bg--highlight--strong); transform: translateY(-50%); pointer-events: none;
}
.number-line-workspace .line-track::after { content: none; }
/* Keep the y-axis title beside the numerical scale, not above the graph.
   Short counter stacks wrap the title into more than one vertical line. */
.number-line-workspace .survey-y-title {
  position: absolute; top: 0; left: -86px; width: 42px;
  height: var(--row-height); display: flex; align-items: center; justify-content: center;
  pointer-events: none; color: var(--text); font-size: var(--font-size--xs); font-weight: var(--font-weight--bold); line-height: 1.1;
}
.number-line-workspace .survey-y-title span {
  writing-mode: vertical-rl; transform: rotate(180deg);
  max-height: 100%; text-align: center;
}
@media (max-width:900px) {
  /* Reserve equal space for the platform and graph to preserve alignment. */
  .number-line-workspace .line-stage,.number-line-workspace .number-line-inline-results {
    width: calc(100% - 66px); margin-left: 66px;
  }
  .number-line-workspace .survey-y-title { left: -65px; width: 34px; font-size: var(--font-size--xs); }
}
</style>
