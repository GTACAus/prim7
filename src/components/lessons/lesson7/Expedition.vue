<script setup>
/*
  Lesson 7: the Expedition Log game. Four missions, each a series of stages
  shown one at a time in the centre console:
    - mission log (left): missions, the current mission's stages, depth
    - stage console (centre): the stage itself
    - Checklist (right): drawing rules, unlocked by Mission 2 stage 4, with
      CHECK / RESET / NEXT underneath
  CHECK validates the current stage (see stage types in expedition.js) and
  logs it; NEXT moves to the next stage, or unlocks the next mission.

    <Expedition :glossary="glossary" />

  Progress (one reactive object, see createFreshState) is saved to
  localStorage under prim7:lesson7. The hidden teacher menu (click the
  lesson title five times) jumps to / unlocks missions.
*/
import { asset } from "@/utils/asset.js";
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  reactive,
  ref,
  watch,
  watchEffect,
} from "vue";
import Modal from "@/components/ui/Modal.vue";
import Card from "@/components/ui/Card.vue";
import Callout from "@/components/ui/Callout.vue";
import MissionPanel from "./SidePanels/MissionPanel.vue";
import SciencePanel from "./SidePanels/SciencePanel.vue";
import DragDrop from "@/components/activities/DragDrop.vue";
import DragItem from "@/components/activities/DragItem.vue";
import DropSlot from "@/components/activities/DropSlot.vue";
import StudentEntry from "@/components/ui/StudentEntry.vue";
import SelectItems from "@/components/activities/SelectItems.vue";
import Media from "@/components/ui/Media.vue";
import Grid from "@/components/layout/Grid.vue";
import MissionStage from "./MissionStage.vue";
import RustSymbolMatch from "./RustSymbolMatch.vue";
import RustDiagram from "./RustDiagram.vue";
import UnknownSpecies from "./UnknownSpecies.vue";
import FieldGuide from "./FieldGuide.vue";
import DrawingUpload from "./DrawingUpload.vue";
import LessonEndCard from "@/components/content/LessonEndCard.vue";
import { useHomeStore } from "@/stores/home.js";
import { openGlossary, openModal } from "@/composables/useModal.js";
import {
  FROGFISH_LABELS,
  RUST_SYMBOL_ROUNDS,
  SPECIES_OPTION_COUNT,
  createFreshState,
  mission5SpeciesPool,
  missionConfig,
  staticSrc,
} from "./expedition.js";
import bannerSubmarineImg from "@/assets/lesson7/expedition-banner-submarine.png";

const props = defineProps({
  glossary: { type: Object, default: null },
});

const IMG = asset("images/lesson7/");
const VIDEO = asset("videos/lesson7/");

/* ---------- saved state ---------- */

const STORAGE_KEY = "prim7:lesson7";

function load() {
  const fresh = createFreshState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return fresh;
    const state = {
      ...fresh,
      ...saved,
      selections: { ...fresh.selections, ...saved.selections },
      mission5: { ...fresh.mission5, ...saved.mission5 },
    };
    // a save from the single-answer version kept one pick, not a list
    if (!Array.isArray(state.selections.cameraDamage))
      state.selections.cameraDamage = [];
    // tracking and capturing are transient: a reload resumes before / after them
    const m5 = state.mission5;
    if (m5.phase === "tracking") m5.phase = m5.speciesId ? "observe" : "sonar";
    if (m5.phase === "capture") m5.phase = "drawing";
    return state;
  } catch (error) {
    console.warn("Could not restore Expedition Log progress:", error);
    return fresh;
  }
}

const state = reactive(load());

watch(
  state,
  () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.warn("Could not save Expedition Log progress:", error);
    }
  },
  { deep: true },
);

// Tell the home page when every mission is finished (or no longer is, after a reset).
const home = useHomeStore();
watch(
  () => missionConfig.every((_, i) => state.completedMissions[i] === true),
  (done) => home.setLessonComplete("lesson7", done),
  { immediate: true },
);

const mission = computed(() => missionConfig[state.currentMissionIndex]);
const stage = computed(
  () => mission.value?.stages[state.currentStageIndex] ?? null,
);
const isActive = (id) =>
  state.started && !overviewOpen.value && stage.value?.id === id;
const missionIndexOf = (s) =>
  missionConfig.findIndex((m) => m.stages.includes(s));
const isLastStageOf = (s) => {
  const m = missionConfig[missionIndexOf(s)];
  return m.stages[m.stages.length - 1] === s;
};
const stageById = (id) =>
  missionConfig.flatMap((m) => m.stages).find((s) => s.id === id);

// the yellow instruction box of a stage (HTML, from expedition.js)
const promptOf = (id) => stageById(id)?.prompt ?? "";

/* ---------- feedback ---------- */

const feedback = reactive({}); // stage id -> { variant, title, text }
const marks = reactive({}); // stage id -> "correct" | "incorrect" on the picked card

function clearFeedback() {
  if (stage.value) delete feedback[stage.value.id];
}

const stageScreen = ref(null);
async function scrollToFeedback(stageId) {
  await nextTick();
  const box = stageScreen.value?.querySelector(
    `[data-stage-id="${stageId}"] .stage-feedback`,
  );
  if (!box) return;
  const container = stageScreen.value.getBoundingClientRect();
  const rect = box.getBoundingClientRect();
  if (rect.bottom > container.bottom)
    stageScreen.value.scrollBy({ top: rect.bottom, behavior: "smooth" });
  else if (rect.top < container.top)
    stageScreen.value.scrollBy({ top: rect.top, behavior: "smooth" });
}

/* ---------- multiple-choice stages ---------- */

const CHOICES = {
  "m2-choose-scientific-drawing": [
    {
      value: "option-1",
      image: IMG + "mission2/choose_drawing/rust-drawing-option-1.png",
      alt: "Scientific drawing option 1",
      title: "Option A",
    },
    {
      value: "option-2",
      image: IMG + "mission2/choose_drawing/rust-drawing-option-3.png",
      alt: "Scientific drawing option 2",
      title: "Option B",
    },
    {
      value: "option-3",
      image: IMG + "mission2/choose_drawing/rust-drawing-option-2.png",
      alt: "Scientific drawing option 3",
      title: "Option C",
    },
  ],
  "m4-identify": [
    {
      value: "perch",
      image: IMG + "mission4/yellowfin-tuna.png",
      alt: "Fish A",
      title: "Fish A",
    },
    {
      value: "pike-perch",
      image: IMG + "mission4/yellowperch.png",
      alt: "Fish B",
      title: "Fish B",
    },
    {
      value: "rudd",
      image: IMG + "mission4/bluestripe-snapper.png",
      alt: "Fish C",
      title: "Fish C",
    },
  ],
  "m4-clownfish": [
    {
      value: "colour",
      image: IMG + "mission4/clownfish-labelled-colour.png",
      alt: "Clownfish drawing A in full colour, with labels",
      title: "Drawing A",
      text: "Full of colour",
    },
    {
      value: "over-detailed",
      image: IMG + "mission4/clownfish-labelled-detail.png",
      alt: "Clownfish drawing B with lots of shading and extra detail, with labels",
      title: "Drawing B",
      text: "Lots of extra detail",
    },
    {
      value: "scientific",
      image: IMG + "mission4/clownfish-labelled-scientific.png",
      alt: "Clownfish drawing C with clear lines and only the main parts, with labels",
      title: "Drawing C",
      text: "Clear lines and only the main parts",
    },
    {
      value: "outline",
      image: IMG + "mission4/clownfish-outline.png",
      alt: "Clownfish drawing D, a very simple outline of a fish",
      title: "Drawing D",
      text: "A very simple outline",
    },
  ],
};

/* Correct animal plus some others, shuffled once and saved so a reload keeps them. */
const speciesChoices = computed(() => {
  const m5 = state.mission5;
  if (!m5.speciesId) return [];
  return m5.optionIds.map((id, i) => {
    const species = mission5SpeciesPool.find((s) => s.id === id);
    return {
      value: id,
      image: staticSrc(species),
      alt: "Option " + String.fromCharCode(65 + i),
      title: "Option " + String.fromCharCode(65 + i),
    };
  });
});

watchEffect(() => {
  const m5 = state.mission5;
  if (!m5.speciesId) return;
  if (
    m5.optionIds.length === SPECIES_OPTION_COUNT &&
    m5.optionIds.includes(m5.speciesId)
  )
    return;
  const others = mission5SpeciesPool
    .filter((s) => s.id !== m5.speciesId)
    .map((s) => s.id)
    .sort(() => Math.random() - 0.5)
    .slice(0, SPECIES_OPTION_COUNT - 1);
  m5.optionIds = [...others, m5.speciesId].sort(() => Math.random() - 0.5);
});

const answerOf = (s) =>
  s.id === "m5-identify" ? state.mission5.speciesId : s.answer;

function choose(stageId, value) {
  const s = stageById(stageId);
  state.selections[s.selectionKey] = value;
  delete marks[stageId];
  // changing a logged answer means it has to be checked again
  if (state.completedStages[stageId]) {
    state.completedStages[stageId] = false;
    if (isLastStageOf(s)) state.completedMissions[missionIndexOf(s)] = false;
  }
  clearFeedback();
}

function choiceClass(stageId, value) {
  const s = stageById(stageId);
  if (state.selections[s.selectionKey] !== value) return null;
  const mark =
    marks[stageId] ?? (state.completedStages[stageId] ? "correct" : null);
  return ["selected", mark, "surface--light"];
}

const fishPreview = computed(() =>
  CHOICES["m4-identify"].find((c) => c.value === state.selections.shallowFish1),
);

/* ---------- drag-and-drop stages ---------- */

const diagramLabels = ref(null);
const labelBoard = ref(null);
let labelBoardObserver = null;
watch(labelBoard, () => watchLabelBoard());

/* Leader lines on the diagram-labelling board: each runs from its slot to
   the right-hand edge of the matching diagram part, measured from the DOM so
   the lines stay connected however the board is sized. */
function watchLabelBoard() {
  const board = labelBoard.value;
  if (!(board instanceof Element) || typeof ResizeObserver === "undefined")
    return;
  labelBoardObserver?.disconnect();
  labelBoardObserver = new ResizeObserver(layoutLabelLines);
  labelBoardObserver.observe(board);
}

function layoutLabelLines() {
  const board = labelBoard.value;
  if (!(board instanceof Element)) return;
  const box = board.getBoundingClientRect();
  if (!box.width || !box.height) return;
  const pieces = board.querySelectorAll(
    ".diagram-label-diagram .im-diagram-piece",
  );
  const lastOf = (piece, selector) => {
    const all = piece?.querySelectorAll(selector);
    return all?.length ? all[all.length - 1] : null;
  };
  // pieces are drawn in order: jars, liquid, steel wool, lids
  const targets = {
    jar: lastOf(pieces[0], "path"),
    "steel-wool": lastOf(pieces[2], "path"),
    "jar-lid": lastOf(pieces[3], "rect"),
  };
  const slots = {
    jar: "label-jar",
    "steel-wool": "label-steel-wool",
    "jar-lid": "label-jar-lid",
  };
  const pctX = (px) => ((px - box.left) / box.width) * 100;
  const pctY = (px) => ((px - box.top) / box.height) * 100;
  for (const [key, target] of Object.entries(targets)) {
    const line = board.querySelector(`[data-dl-line="${key}"]`);
    const slot = board.querySelector(`[data-dd-slot="${slots[key]}"]`);
    if (!line || !slot || !target) continue;
    const t = target.getBoundingClientRect();
    const sl = slot.getBoundingClientRect();
    const slotY = sl.top + sl.height / 2;
    const y = Math.min(Math.max(slotY, t.top + 4), t.bottom - 4);
    line.setAttribute("x1", pctX(sl.left + sl.width / 2));
    line.setAttribute("y1", pctY(slotY));
    line.setAttribute("x2", pctX(t.right));
    line.setAttribute("y2", pctY(y));
  }
}
const batfishLabels = ref(null);
const dragDrops = {
  "m2-drag-and-drop": { ref: diagramLabels, slots: 3 },
  "m4-batfish-labels": { ref: batfishLabels, slots: 5 },
};

function onPlacements(stageId, placements) {
  state.selections[stageById(stageId).selectionKey] = placements;
  clearFeedback();
}

const placedCount = (stageId) =>
  Object.keys(state.selections[stageById(stageId).selectionKey] ?? {}).length;

/* ---------- other stage activities ---------- */

const rustRounds = RUST_SYMBOL_ROUNDS.length;
const symbolIndex = computed({
  get: () => state.selections.rustSymbolMatchTest?.index ?? 0,
  set: (index) => {
    state.selections.rustSymbolMatchTest = { index };
    clearFeedback();
  },
});

function onSymbolIncorrect() {
  feedback["m2-symbol-match"] = {
    variant: "try-again",
    title: "Try again",
    text: "Not that one. Look at the shape and try again.",
  };
}

const frogfishDone = computed(() =>
  FROGFISH_LABELS.every(
    (l) => l.given || state.selections.frogfishLabels[l.key]?.length,
  ),
);

watch(
  () => JSON.stringify(state.selections.frogfishLabels),
  () => {
    // changing a submitted answer means CHECK again before NEXT
    if (!frogfishDone.value && state.completedStages["m4-frogfish-labels"]) {
      state.completedStages["m4-frogfish-labels"] = false;
      state.completedMissions[2] = false;
    }
    clearFeedback();
  },
);

watch(() => state.mission5.drawingFinished, clearFeedback);

/* Mission 2 stage 1: pick every kind of damage seen in the ROV footage.
   CHECK passes only when exactly the right ones are picked; then each
   picked option is marked right or wrong. */
const DAMAGE_OPTIONS = [
  { id: "parts-missing", label: "Parts missing" },
  { id: "cracked-lens", label: "Cracked lens", correct: true },
  { id: "rust", label: "Rust", correct: true },
  { id: "broken", label: "Broken down completely" },
  { id: "fish", label: "Fish ate it" },
];
const DAMAGE_ANSWERS = DAMAGE_OPTIONS.filter((o) => o.correct).map((o) => o.id);

const damageCorrect = () => {
  const picked = state.selections.cameraDamage;
  return (
    picked.length === DAMAGE_ANSWERS.length &&
    DAMAGE_ANSWERS.every((id) => picked.includes(id))
  );
};

function damageTryAgain() {
  const picked = state.selections.cameraDamage;
  const wrong = picked.filter((id) => !DAMAGE_ANSWERS.includes(id)).length;
  const missed = DAMAGE_ANSWERS.filter((id) => !picked.includes(id)).length;
  if (wrong)
    return "Some choices don't match. Replay the footage and look again.";
  return `You missed ${missed === 1 ? "one type of damage" : "some damage"}. Replay the footage.`;
}

// after CHECK: picked options show ✓ or ✗ (unpicked right answers stay hidden)
function damageMark(option, selected) {
  if (!selected || !feedback["m2-rust-alert"]) return null;
  return option.correct ? "is-right" : "is-wrong";
}

function onDamageChange() {
  // a changed answer has to be checked again
  if (state.completedStages["m2-rust-alert"])
    state.completedStages["m2-rust-alert"] = false;
  clearFeedback();
}

/* The ROV footage waits behind its "Access ROV Footage" button. */
const rovVideo = ref(null);
const rovStarted = ref(false);
function playRov() {
  rovStarted.value = true;
  if (!rovVideo.value) return;
  rovVideo.value.currentTime = 0;
  rovVideo.value.play().catch(() => {});
}

/* "New mission unlocked": the first time each mission after the first
   opens, a short video plays; Mission 2 then opens with its alert. */
const introMission = ref(null); // index of the mission whose video is showing
const introVideo = ref(null);
const cameraDownOpen = ref(false);

async function showMissionIntro(index) {
  if (state.seenMissionIntros.includes(index)) return;
  state.seenMissionIntros.push(index);
  introMission.value = index;
  await nextTick();
  introVideo.value?.play().catch(() => {});
}

function closeMissionIntro() {
  const index = introMission.value;
  introVideo.value?.pause();
  introMission.value = null;
  if (missionConfig[index]?.id === "mission-2") cameraDownOpen.value = true;
}

/* "Go to shallow waters": bubbles, then the shallow-water footage loops. */
const showBubbles = ref(false);
const bubblesVisible = ref(false);
const waterVisible = ref(false);
const bubblesVideo = ref(null);
const waterVideo = ref(null);
let waterTimers = [];

function clearWaterTimers() {
  waterTimers.forEach(clearTimeout);
  waterTimers = [];
}

async function goShallowWaters() {
  clearWaterTimers();
  state.selections.shallowWatersPressed = true;
  showBubbles.value = true;
  bubblesVisible.value = false;
  waterVisible.value = false;
  clearFeedback();
  await nextTick();
  waterTimers.push(
    setTimeout(() => {
      waterVideo.value?.play().catch(() => {});
      bubblesVisible.value = false;
      waterVisible.value = true;
      waterTimers.push(setTimeout(() => (showBubbles.value = false), 300));
      // The transition is the activity: NEXT unlocks only after it plays.
      if (state.selections.shallowWatersPressed) {
        state.completedStages["m2-camera-fixed"] = true;
        state.completedMissions[1] = true;
      }
    }, 1500),
  );
}

function playBubbles() {
  if (!showBubbles.value) return;
  bubblesVisible.value = true;
  bubblesVideo.value?.play().catch(() => {});
}

function resetShallowWaters() {
  clearWaterTimers();
  showBubbles.value = false;
  bubblesVisible.value = false;
  waterVisible.value = false;
  state.selections.shallowWatersPressed = false;
}

/* ---------- CHECK / RESET / NEXT ---------- */

function validate(s) {
  switch (s.type) {
    case "read":
      return true;
    case "multiple-choice":
      return (
        Boolean(answerOf(s)) && state.selections[s.selectionKey] === answerOf(s)
      );
    case "button-reveal":
      return state.selections.shallowWatersPressed;
    case "damage-check":
      return damageCorrect();
    case "short-answer":
      return Boolean(state.selections[s.selectionKey]?.trim());
    case "text-response":
      return frogfishDone.value;
    case "dragdrop":
      return dragDrops[s.id].ref.value?.done ?? false;
    case "item-match":
      return symbolIndex.value >= rustRounds;
    case "finale":
      return (
        state.mission5.phase === "drawing" && state.mission5.drawingFinished
      );
    default:
      return false;
  }
}

function tryAgainMessage(s) {
  if (s.tryAgainMessage) return s.tryAgainMessage;
  switch (s.type) {
    case "multiple-choice":
      return "Not quite. Look again and try another answer.";
    case "button-reveal":
      return "Press the button before checking.";
    case "dragdrop":
      return placedCount(s.id) === dragDrops[s.id].slots
        ? "Some labels are in the wrong spot. Follow the lines and try again."
        : "Place every label before checking.";
    case "item-match":
      return "Choose the matching symbol.";
    case "damage-check":
      return damageTryAgain();
    case "text-response":
      return "Fill in every label first.";
    case "finale":
      return "Finish your drawing, then tick the box.";
    default:
      return "Try again.";
  }
}

const frogfishOpen = ref(false);

function check() {
  const s = stage.value;
  if (!s) return;

  // once the frogfish is done, CHECK reopens the comparison example
  if (s.id === "m4-frogfish-labels" && state.completedStages[s.id]) {
    frogfishOpen.value = true;
    return;
  }

  if (!validate(s)) {
    feedback[s.id] = {
      variant: "try-again",
      title: "Not quite yet",
      text: tryAgainMessage(s),
    };
    if (s.type === "multiple-choice") marks[s.id] = "incorrect";
    scrollToFeedback(s.id);
    return;
  }

  state.completedStages[s.id] = true;

  if (s.type === "finale") {
    // Complete moves straight on to identifying the animal
    unlockStage(state.currentStageIndex + 1);
    state.currentStageIndex++;
    return;
  }

  const isLast = state.currentStageIndex === mission.value.stages.length - 1;
  if (isLast) state.completedMissions[state.currentMissionIndex] = true;

  const finalMission = state.currentMissionIndex === missionConfig.length - 1;
  feedback[s.id] = {
    variant: "success",
    title: s.successTitle || (isLast ? "Mission complete!" : "Done!"),
    text:
      s.successMessage ||
      (isLast
        ? finalMission
          ? "You have finished the expedition."
          : "Press NEXT to unlock the next mission."
        : "Press NEXT to continue."),
  };
  if (s.type === "multiple-choice") marks[s.id] = "correct";
  scrollToFeedback(s.id);

  if (s.id === "m4-frogfish-labels") frogfishOpen.value = true;
}

function unlockStage(index) {
  const mi = state.currentMissionIndex;
  state.unlockedStageIndices[mi] = Math.max(
    state.unlockedStageIndices[mi],
    index,
  );
}

function next() {
  const s = stage.value;
  if (!s || !state.completedStages[s.id]) return;
  const mi = state.currentMissionIndex;
  const isLast = state.currentStageIndex === mission.value.stages.length - 1;

  if (!isLast) {
    unlockStage(state.currentStageIndex + 1);
    state.currentStageIndex++;
    return;
  }
  if (!state.completedMissions[mi] || mi >= missionConfig.length - 1) return;

  state.unlockedMissionIndex = Math.max(state.unlockedMissionIndex, mi + 1);
  state.currentMissionIndex = mi + 1;
  state.currentStageIndex = 0;
  showMissionIntro(mi + 1);
}

// stages with nothing to do are complete as soon as they open
watchEffect(() => {
  const s = stage.value;
  if (!state.started || !s?.autoComplete || state.completedStages[s.id]) return;
  state.completedStages[s.id] = true;
  if (isLastStageOf(s)) state.completedMissions[missionIndexOf(s)] = true;
});

const openFish = ref(null); // the field guide's open species file
const unknownSpecies = ref(null);

function reset() {
  const s = stage.value;
  if (!s) return;

  if (s.id === "m5-field-guide") return;
  if (s.id === "m5-finale" || s.id === "m5-identify") {
    state.completedStages["m5-field-guide"] = false;
    state.completedMissions[3] = false;
  }

  state.completedStages[s.id] = false;
  if (state.currentStageIndex === mission.value.stages.length - 1)
    state.completedMissions[state.currentMissionIndex] = false;

  switch (s.type) {
    case "multiple-choice":
      state.selections[s.selectionKey] = "";
      delete marks[s.id];
      break;
    case "button-reveal":
      resetShallowWaters();
      break;
    case "damage-check":
      state.selections.cameraDamage = [];
      break;
    case "short-answer":
      state.selections[s.selectionKey] = "";
      break;
    case "text-response":
      state.selections.frogfishLabels = {};
      break;
    case "dragdrop":
      state.selections[s.selectionKey] = {};
      dragDrops[s.id].ref.value?.reset();
      break;
    case "item-match":
      symbolIndex.value = 0;
      break;
    case "finale":
      // speciesId is kept on purpose, so Reset does not reroll the animal
      unknownSpecies.value?.clearTimers();
      unknownSpecies.value?.resetSonar();
      Object.assign(state.mission5, {
        phase: "sonar",
        contactId: "",
        observeEnded: false,
        drawingFinished: false,
      });
      state.completedStages["m5-identify"] = false;
      state.selections.species = "";
      delete marks["m5-identify"];
      state.unlockedStageIndices[state.currentMissionIndex] = 0;
      state.completedMissions[state.currentMissionIndex] = false;
      break;
  }
  clearFeedback();
}

// reaching the field guide (after identifying the animal) completes the expedition
watchEffect(() => {
  if (
    stage.value?.id === "m5-field-guide" &&
    state.completedStages["m5-identify"]
  ) {
    state.completedStages["m5-field-guide"] = true;
    state.completedMissions[3] = true;
  }
});

/* ---------- controls ---------- */

function hasInput(s) {
  switch (s.type) {
    case "multiple-choice":
      return Boolean(state.selections[s.selectionKey]);
    case "damage-check":
      return state.selections.cameraDamage.length > 0;
    case "short-answer":
      return Boolean(state.selections[s.selectionKey]?.trim());
    case "button-reveal":
      return state.selections.shallowWatersPressed;
    case "text-response":
      return frogfishDone.value;
    case "dragdrop":
      return placedCount(s.id) > 0;
    case "item-match":
      return symbolIndex.value >= rustRounds;
    case "finale":
      return (
        state.mission5.phase === "drawing" && state.mission5.drawingFinished
      );
    default:
      return true;
  }
}

function hasResettableInput(s) {
  switch (s.type) {
    case "read":
      return !s.autoComplete && Boolean(state.completedStages[s.id]);
    case "short-answer":
      return Boolean(state.selections[s.selectionKey]);
    case "text-response":
      return Object.keys(state.selections.frogfishLabels).length > 0;
    case "item-match":
      return symbolIndex.value > 0;
    case "finale":
      return (
        state.mission5.phase !== "sonar" || Boolean(state.completedStages[s.id])
      );
    default:
      return hasInput(s);
  }
}

/* ---------- teacher stage overview ----------
   After "Show all sections", teachers get a grid of every stage in the
   current mission. Clicking a card opens that stage; the "All stages" banner
   button brings the grid back. */

const overviewOpen = ref(false);
const overviewThumbs = ref({}); // stage id -> { tag, attrs } of its first image / video

function toggleOverview() {
  if (!state.teacherMode) return;
  state.started = true;
  overviewOpen.value = !overviewOpen.value;
}

// Thumbnails come from each stage's own first video or image
async function readThumbnails() {
  await nextTick();
  const thumbs = {};
  for (const s of mission.value?.stages ?? []) {
    const body = stageScreen.value?.querySelector(
      '[data-stage-id="' + s.id + '"] .mission-window-body',
    );
    const media =
      body?.querySelector("video[src]") || body?.querySelector("img[src]");
    if (!media) continue;
    const attrs = {};
    for (const attr of media.attributes) {
      if (attr.name === "controls" || attr.name.startsWith("data-v-")) continue;
      attrs[attr.name] = attr.value;
    }
    thumbs[s.id] = { tag: media.tagName.toLowerCase(), attrs };
  }
  overviewThumbs.value = thumbs;
}

watch(
  () => [overviewOpen.value, state.currentMissionIndex],
  ([open]) => {
    if (!open) return;
    readThumbnails();
    if (stageScreen.value) stageScreen.value.scrollTop = 0;
  },
  { immediate: true },
);

const controls = computed(() => {
  const s = stage.value;
  if (state.started && overviewOpen.value)
    return {
      check: { label: "Check", disabled: true },
      reset: { label: "Reset", disabled: true },
      next: { disabled: true },
      status: ["Teacher view.", " Choose a stage."],
    };
  if (!state.started)
    return {
      check: { label: "Check", disabled: true },
      reset: { label: "Reset", disabled: true },
      next: { disabled: true },
      status: ["Ready?", " Start the expedition."],
    };

  if (s.id === "m2-camera-fixed") {
    const ready = Boolean(state.completedStages[s.id]);
    return {
      check: { hidden: true },
      reset: {
        label: "Reset",
        disabled: !state.selections.shallowWatersPressed,
      },
      next: { disabled: !ready },
      status: ready
        ? ["Camera ready!", " Press NEXT."]
        : ["Camera test.", " Use the button in the stage."],
    };
  }

  if (s.id === "m5-field-guide")
    return {
      check: { hidden: true },
      reset: { hidden: true },
      next: { hidden: true },
      status: ["Field guide.", " Choose an animal."],
    };

  const completed = Boolean(state.completedStages[s.id]);
  const isLast = state.currentStageIndex === mission.value.stages.length - 1;
  const finalMission = state.currentMissionIndex === missionConfig.length - 1;

  if (s.type === "finale" && !completed) {
    const m5 = state.mission5;
    const status = {
      sonar: ["Sonar ready.", " Send a ping, then choose a signal."],
      tracking: ["Tracking...", ""],
      observe: m5.observeEnded
        ? ["Signal lost.", " Find another animal."]
        : ["Animal spotted!", " Take a photo!"],
      capture: ["Taking photo...", ""],
      drawing: ["Draw your animal.", " Tick the box when done."],
    }[m5.phase];
    return {
      check: { label: "Complete", disabled: !hasInput(s) },
      reset: {
        label: "Reset",
        disabled: m5.phase === "sonar" && !m5.speciesId,
      },
      next: { disabled: true },
      status,
    };
  }

  const reopensExample = s.id === "m4-frogfish-labels" && completed;
  let status;
  if (!completed)
    status = [`${s.label}`, " Press CHECK when ready."];
  else if (!isLast) status = ["Done!", " Press NEXT."];
  else if (finalMission) status = ["Expedition complete!", ""];
  else
    status = ["Mission complete!", " Press NEXT."];

  return {
    check: {
      label: s.type === "finale" ? "Complete" : "Check",
      disabled: reopensExample ? false : completed || !hasInput(s),
    },
    // stages with nothing to do (autoComplete) have nothing to reset either
    reset: {
      label: "Reset",
      disabled: s.autoComplete || (!hasResettableInput(s) && !completed),
    },
    next: { disabled: !completed || (isLast && finalMission) },
    status,
  };
});

/* ---------- navigation ---------- */

function start() {
  state.started = true;
  state.currentMissionIndex = 0;
  state.currentStageIndex = 0;
}

function setMission(index) {
  if (index > state.unlockedMissionIndex) return;
  state.started = true;
  state.currentMissionIndex = index;
  state.currentStageIndex = Math.min(
    state.unlockedStageIndices[index] || 0,
    missionConfig[index].stages.length - 1,
  );
}

function setStage(index) {
  if (index > (state.unlockedStageIndices[state.currentMissionIndex] || 0))
    return;
  overviewOpen.value = false;
  state.currentStageIndex = index;
}

// on narrow screens the mission log and the checklist become drawers
// (see SidePanels/SidePanel.vue)
const NARROW = "(max-width: 1000px)";
const media = window.matchMedia(NARROW);
const narrow = ref(media.matches);
const onMedia = () => (narrow.value = media.matches);
media.addEventListener("change", onMedia);

// whether each drawer is open (from the panels' @toggle), so the stage
// behind an open drawer can be made inert
const missionPanelOpen = ref(false);
const sciencePanelOpen = ref(false);

// bring the mission into view whenever the stage changes
const missionEls = ref([]);
watch(
  () => [state.started, state.currentMissionIndex, state.currentStageIndex],
  async () => {
    if (!state.started) return;
    await nextTick();
    missionEls.value[state.currentMissionIndex]?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  },
);

/* ---------- teacher menu ---------- */

const modal = ref(null);
const main = ref(null);

function unlockMissionsUpTo(upTo) {
  for (let i = 0; i <= upTo; i++) {
    state.unlockedMissionIndex = Math.max(state.unlockedMissionIndex, i);
    if (i < upTo) {
      state.unlockedStageIndices[i] = missionConfig[i].stages.length - 1;
      state.completedMissions[i] = true;
    }
  }
  main.value?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function teacherJump(id) {
  const index = missionConfig.findIndex((m) => m.id === id);
  if (index < 0) return;
  unlockMissionsUpTo(index);
  overviewOpen.value = false;
  setMission(index);
}

function teacherShowAll() {
  unlockMissionsUpTo(missionConfig.length - 1);
  missionConfig.forEach(
    (m, i) => (state.unlockedStageIndices[i] = m.stages.length - 1),
  );
  state.teacherMode = true;
  state.started = true;
  overviewOpen.value = true;
}

function teacherResetView() {
  Object.assign(state, createFreshState());
  overviewOpen.value = false;
  for (const key of Object.keys(feedback)) delete feedback[key];
  for (const key of Object.keys(marks)) delete marks[key];
  diagramLabels.value?.reset();
  batfishLabels.value?.reset();
  resetShallowWaters();
  unknownSpecies.value?.clearTimers();
  openFish.value = null;
  rovStarted.value = false;
  introMission.value = null;
  cameraDownOpen.value = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

provide("lessonPage", {
  sections: computed(() =>
    missionConfig.map((m) => ({ id: m.id, label: m.nav.subtitle })),
  ),
  teacherJump,
  teacherShowAll,
  teacherResetView,
});

let teacherClicks = 0;
let teacherTimer = null;
function onDocumentClick(event) {
  if (!event.composedPath().some((node) => node?.id === "teacherTrigger"))
    return;
  teacherClicks++;
  clearTimeout(teacherTimer);
  if (teacherClicks >= 5) {
    teacherClicks = 0;
    modal.value?.open("teacher", {}, event.target);
  } else {
    teacherTimer = setTimeout(() => (teacherClicks = 0), 1800);
  }
}

/* ---------- full screen ---------- */

const zoomStage = ref(null);
const fullscreen = ref(false);

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else zoomStage.value?.requestFullscreen?.();
}

function onFullscreenChange() {
  fullscreen.value = Boolean(document.fullscreenElement);
  if (fullscreen.value) return;
  // jump (not glide) back to the console after leaving full screen
  const html = document.documentElement;
  const previous = html.style.scrollBehavior;
  html.style.scrollBehavior = "auto";
  main.value?.scrollIntoView({ block: "start" });
  html.style.scrollBehavior = previous;
}

/* ---------- touch gestures ----------
   iPad Safari leaves full screen when you swipe down, and pinching zooms the
   whole page (it ignores user-scalable=no). Block both while this lesson is
   open. A downward swipe still scrolls anything that can scroll up; it is
   only blocked when it would otherwise pull the page (and full screen) down. */

let touchY = 0;

function canScrollUp(target) {
  for (let el = target; el && el !== document.body; el = el.parentElement) {
    if (el.scrollTop <= 0) continue;
    const { overflowY } = getComputedStyle(el);
    if (overflowY === "auto" || overflowY === "scroll") return true;
  }
  return false;
}

function onTouchStart(event) {
  if (event.touches.length > 1) event.preventDefault();
  touchY = event.touches[0]?.clientY ?? 0;
}

function onTouchMove(event) {
  // pinch zoom
  if (event.touches.length > 1 || (event.scale ?? 1) !== 1) {
    event.preventDefault();
    return;
  }
  // swipe down to leave full screen
  if (!document.fullscreenElement && !document.webkitFullscreenElement) return;
  const y = event.touches[0].clientY;
  const down = y > touchY;
  touchY = y;
  if (down && event.cancelable && !canScrollUp(event.target))
    event.preventDefault();
}

const preventGesture = (event) => event.preventDefault();

/* ---------- scroll zoom ----------
   As the console scrolls up from the bottom of the window to the top, it
   stretches from its natural size to (nearly) fill the window, and the page
   header slides away. */

const MAX_WIDTH_FRACTION = 0.97;
const MAX_HEIGHT_FRACTION = 0.98;
const TOP_GAP = 16; // #expedition-main's sticky top
const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;
let natural = { left: 0, width: 0, height: 0 };
let ticking = false;

/* An element's box in the window, from its layout (offsetLeft etc.) rather than
   getBoundingClientRect(), which includes CSS transforms on its ancestors. The
   page's enter transition (App.vue) scales the whole page while this mounts, so
   a getBoundingClientRect() measurement then would be shrunk and shifted. */
function layoutBox(el) {
  let left = 0;
  let top = 0;
  for (let node = el; node; node = node.offsetParent) {
    left += node.offsetLeft + (node.offsetParent?.clientLeft ?? 0);
    top += node.offsetTop + (node.offsetParent?.clientTop ?? 0);
  }
  return {
    left: left - window.scrollX,
    top: top - window.scrollY,
    width: el.offsetWidth,
    height: el.offsetHeight,
  };
}

function measure() {
  const el = main.value;
  if (!el) return;
  el.style.width = "";
  el.style.marginLeft = "";
  el.style.height = "";
  const box = layoutBox(el);
  natural = { left: box.left, width: box.width, height: box.height };
  updateZoom();
}

function updateZoom() {
  ticking = false;
  const el = main.value;
  if (!el || !zoomStage.value) return;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const progress = Math.min(
    1,
    Math.max(0, (vh - layoutBox(zoomStage.value).top) / vh),
  );

  const targetWidth = vw * MAX_WIDTH_FRACTION;
  const targetLeft = (vw - targetWidth) / 2;
  const naturalRight = natural.left + natural.width;
  const left = natural.left + (targetLeft - natural.left) * progress;
  const right =
    naturalRight + (targetLeft + targetWidth - naturalRight) * progress;
  el.style.width = right - left + "px";
  el.style.marginLeft = left - natural.left + "px";

  const available = vh - TOP_GAP;
  el.style.height =
    Math.min(
      natural.height +
        (available * MAX_HEIGHT_FRACTION - natural.height) * progress,
      available,
    ) + "px";

  const header = document.querySelector(".page-header");
  if (header)
    header.style.transform = `translateY(${(-200 * progress + layoutBox(header).top).toFixed(2)}%)`;
}

function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(updateZoom);
}

/* ---------- lifecycle ---------- */

const absolute = (src) => new URL(src, window.location.href).href;

function onKeydown(event) {
  if (event.key !== "Escape") return;
  frogfishOpen.value = false;
  cameraDownOpen.value = false;
  if (introMission.value !== null) closeMissionIntro();
}

onMounted(async () => {
  document.addEventListener("click", onDocumentClick, true);
  document.addEventListener("fullscreenchange", onFullscreenChange);
  document.addEventListener("keydown", onKeydown);
  document.addEventListener("touchstart", onTouchStart, { passive: false });
  document.addEventListener("touchmove", onTouchMove, { passive: false });
  document.addEventListener("gesturestart", preventGesture);
  document.addEventListener("gesturechange", preventGesture);

  // put saved labels back once the drop slots exist
  await nextTick();
  diagramLabels.value?.setPlacements(state.selections.diagramLabels);
  watchLabelBoard();
  window.addEventListener("resize", layoutLabelLines);
  layoutLabelLines();
  batfishLabels.value?.setPlacements(state.selections.batfishLabels);

  // after a reload the shallow-water footage just plays (no bubbles)
  if (state.selections.shallowWatersPressed) {
    waterVisible.value = true;
    waterVideo.value?.play().catch(() => {});
    // Restore a transition that was interrupted by reloading the page.
    if (!state.completedStages["m2-camera-fixed"]) {
      state.completedStages["m2-camera-fixed"] = true;
      state.completedMissions[1] = true;
    }
  }

  if (reduceMotion) return;
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", measure);
  measure();
});

onBeforeUnmount(() => {
  labelBoardObserver?.disconnect();
  window.removeEventListener("resize", layoutLabelLines);
  document.removeEventListener("click", onDocumentClick, true);
  document.removeEventListener("fullscreenchange", onFullscreenChange);
  document.removeEventListener("keydown", onKeydown);
  document.removeEventListener("touchstart", onTouchStart);
  document.removeEventListener("touchmove", onTouchMove);
  document.removeEventListener("gesturestart", preventGesture);
  document.removeEventListener("gesturechange", preventGesture);
  window.removeEventListener("scroll", onScroll);
  window.removeEventListener("resize", measure);
  media.removeEventListener("change", onMedia);
  clearTimeout(teacherTimer);
  clearWaterTimers();
  const header = document.querySelector(".page-header");
  if (header) header.style.transform = "";
});
</script>

<template>
  <div
    ref="zoomStage"
    class="expedition-zoom-stage"
    :class="{ 'no-zoom': reduceMotion }"
  >
    <!-- inside the zoom stage so they still show in full screen -->
    <Modal
      ref="modal"
      label="Lesson 7 &middot; Drawing Scientifically"
      title="Key science language"
      :glossary="props.glossary"
      pdf-label="Project Possum resource"
      note="Jumping between activities changes navigation only. Reset student view clears every answer on this page."
    />

    <!-- "New mission unlocked" video, the first time each new mission opens -->
    <div
      v-if="introMission !== null"
      class="expedition-dialog mission-intro-dialog"
      role="dialog"
      aria-modal="true"
      aria-label="New mission unlocked"
    >
      <div class="expedition-dialog-content mission-intro-content">
        <video
          ref="introVideo"
          class="mission-intro-video"
          :src="VIDEO + 'new-mission-unlocked.mp4'"
          playsinline
          autoplay
          @ended="closeMissionIntro"
          @error="closeMissionIntro"
        ></video>
        <div class="expedition-dialog-actions">
          <button
            type="button"
            class="expedition-button"
            @click="closeMissionIntro"
          >
            <span>Start {{ missionConfig[introMission].nav.title }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Mission 2 opens with this alert -->
    <div
      v-if="cameraDownOpen"
      class="expedition-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cameraDownTitle"
      @click.self="cameraDownOpen = false"
    >
      <div class="expedition-dialog-content camera-down-content pop-in">
        <p class="mission-label">Mission 02 alert</p>
        <h2 id="cameraDownTitle">Camera Down!</h2>
        <img
          :src="IMG + 'mission2/rusted-hercules.png'"
          alt="The damaged submarine camera"
        />
        <p>
          The camera from the submarine is damaged. Look closely at it. What do
          you think is going wrong?
        </p>
        <div class="expedition-dialog-actions">
          <button
            type="button"
            class="expedition-button"
            @click="cameraDownOpen = false"
          >
            <span>Inspect the camera</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Frogfish reference example: shown after students submit their own labels -->
    <div
      id="frogfishExampleModal"
      class="frogfish-example-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="frogfishExampleTitle"
      :aria-hidden="!frogfishOpen"
      :style="{ display: frogfishOpen ? 'grid' : 'none' }"
      @click.self="frogfishOpen = false"
    >
      <div class="frogfish-example-content">
        <div class="frogfish-example-header">
          <div>
            <h2 id="frogfishExampleTitle">Check with an example</h2>
            <p>Compare your labels with this example.</p>
          </div>
          <button
            type="button"
            class="frogfish-example-close"
            aria-label="Close example"
            @click="frogfishOpen = false"
          >
            ×
          </button>
        </div>
        <div class="frogfish-image-stage frogfish-example-stage surface--light">
          <img
            :src="IMG + 'mission4/frogfish-diagram.png'"
            alt="Example frogfish scientific drawing with labels"
          />
          <span
            v-for="entry in FROGFISH_LABELS"
            :key="entry.key"
            class="frogfish-label-entry frogfish-example-label"
            :style="{
              '--frog-left': entry.left,
              '--frog-top': entry.top,
              '--frog-width': entry.width,
            }"
            >{{ entry.example }}</span
          >
        </div>
        <div class="frogfish-example-actions">
          <button
            type="button"
            class="expedition-button"
            @click="frogfishOpen = false"
          >
            <span>Continue</span>
          </button>
        </div>
      </div>
    </div>

    <div id="expedition-main" class="expedition-main" ref="main">
      <header class="expedition-banner" aria-label="Expedition Log header">
        <div class="banner-lead">
          <div class="banner-submarine">
            <img :src="bannerSubmarineImg" alt="" aria-hidden="true" />
            <span class="periscope-glow" aria-hidden="true"></span>
          </div>
          <div class="banner-copy">
            <h1>Expedition Log</h1>
            <h2>Deep Sea Explorers</h2>
          </div>
        </div>
        <div class="banner-actions">
          <button
            type="button"
            class="expedition-button"
            @click="toggleFullscreen"
          >
            <span>{{ fullscreen ? "Close Full Screen" : "Full Screen" }}</span>
          </button>
          <button
            type="button"
            class="expedition-button field-guide-button"
            @click="openGlossary"
          >
            <span>Field guide</span>
          </button>
          <button
            v-if="state.teacherMode"
            type="button"
            class="expedition-button stage-overview-button"
            :aria-pressed="overviewOpen"
            @click="toggleOverview"
          >
            <span>{{ overviewOpen ? "Close stages" : "All stages" }}</span>
          </button>
        </div>
      </header>

      <div class="game-shell">
        <!-- ==================================================
             LEFT: mission navigation / game progress
             ================================================== -->
        <MissionPanel
          :state="state"
          :narrow="narrow"
          @select-mission="setMission"
          @select-stage="setStage"
          @toggle="missionPanelOpen = $event"
        />

        <!-- ==================================================
             CENTRE: one reusable stage; missions swap inside it
             ================================================== -->
        <section
          class="console-panel stage-panel"
          :inert="
            narrow && (missionPanelOpen || sciencePanelOpen) ? true : undefined
          "
          aria-label="Mission stage"
        >
          <div ref="stageScreen" class="stage-screen">
            <section v-if="!state.started" class="start-screen">
              <Card class="start-card">
                <p class="start-eyebrow">Expedition Log · Deep Sea Explorers</p>
                <h3>Click start to dive into the deep</h3>
                <p>
                  <strong>CHECK</strong> your answer,
                  <strong>RESET</strong> to try again, and
                  <strong>NEXT</strong> to move on.
                </p>
                <button
                  type="button"
                  class="expedition-button start-button"
                  @click="start"
                >
                  <span>START EXPEDITION</span>
                </button>
              </Card>
            </section>

            <!-- Teacher-only grid of every stage in the current mission -->
            <section
              v-if="state.started && overviewOpen"
              class="stage-overview"
              aria-label="All stages in this mission"
            >
              <div class="stage-overview-header">
                <p class="mission-label">
                  Mission
                  {{ String(state.currentMissionIndex + 1).padStart(2, "0") }}
                </p>
                <h3>{{ mission.title }}</h3>
                <p>Choose a stage to open it.</p>
              </div>
              <div class="stage-overview-grid">
                <button
                  v-for="(s, si) in mission.stages"
                  :key="s.id"
                  type="button"
                  class="stage-overview-card"
                  :class="{
                    current: si === state.currentStageIndex,
                    complete: state.completedStages[s.id],
                  }"
                  @click="setStage(si)"
                >
                  <div
                    class="stage-overview-media"
                    :class="{ 'is-empty': !overviewThumbs[s.id] }"
                  >
                    <component
                      :is="overviewThumbs[s.id].tag"
                      v-if="overviewThumbs[s.id]"
                      v-bind="overviewThumbs[s.id].attrs"
                    />
                    <template v-else>{{
                      String(si + 1).padStart(2, "0")
                    }}</template>
                  </div>
                  <span class="stage-progress-chip surface--light">
                    Stage {{ si + 1 }} of {{ mission.stages.length }}
                  </span>
                  <strong>{{ s.label }}</strong>
                  <p class="stage-progress-complete-label">Complete</p>
                </button>
              </div>
            </section>

            <section
              v-for="(m, i) in missionConfig"
              :id="m.id"
              :key="m.id"
              ref="missionEls"
              class="section expedition-mission"
              :class="{
                active:
                  state.started &&
                  !overviewOpen &&
                  i === state.currentMissionIndex,
                locked: i > state.unlockedMissionIndex,
                completed: state.completedMissions[i],
              }"
            >
              <!-- ================= MISSION 1: BRIEFING ================= -->
              <template v-if="m.id === 'mission-1'">
                <MissionStage
                  id="m1-exploration"
                  bar="Mission 1"
                  label="Mission 01"
                  chip="Stage 1 of 2"
                  :prompt="promptOf('m1-exploration')"
                  :active="isActive('m1-exploration')"
                  :feedback="feedback['m1-exploration']"
                >
                  <h3>What is deep sea exploration?</h3>
                  <p class="mission-subtitle">
                    The deep sea is hard to explore. Scientists use underwater
                    robots and cameras to discover what lives there.
                    <strong>Biological taxonomists</strong> find and name species.
                    Today, that is your job!
                  </p>
                  <Grid cols="2" gap="lg">
                    <Media
                      class="media-card"
                      :framed="false"
                      :src="IMG + 'mission1/deep-sea.png'"
                      alt="The deep-sea floor"
                      caption="The deep sea"
                    />
                    <Card class="story-copy">
                      <p>
                        The <strong>Challenger Deep</strong> is almost
                        <strong>11 kilometres</strong> below the surface!
                        In 1960, Jacques Piccard and Don Walsh became the
                        first people to reach it.
                      </p>
                      <p>Many deep-sea animals have special ways to survive.</p>
                    </Card>
                    <Card class="story-copy">
                      <h4>Ready to dive?</h4>
                      <p>
                        <strong>0–200 m:</strong> Sunlight reaches the water.
                        <strong>200–1,000 m:</strong> The light fades.
                        <strong>Below 1,000 m:</strong> No sunlight!
                      </p>
                    </Card>
                    <Media
                      class="media-card"
                      :framed="false"
                      :src="IMG + 'mission1/hercules-rov.jpg'"
                      alt="Remotely operated vehicle Hercules exploring underwater"
                      caption="Remotely operated vehicle “Hercules”"
                    />
                  </Grid>
                </MissionStage>

                <MissionStage
                  id="m1-failure"
                  bar="Mission 1"
                  label="Mission 01"
                  chip="Stage 2 of 2"
                  :prompt="promptOf('m1-failure')"
                  :active="isActive('m1-failure')"
                  :feedback="feedback['m1-failure']"
                >
                  <h3>What can go wrong?</h3>
                  <p class="mission-subtitle">
                    Deep water pressure can damage cameras. Footage can be lost.
                    What could scientists do instead?
                  </p>
                  <div class="media-compare">
                    <figure class="media-card">
                      <div
                        class="glitch-frame"
                        :style="{
                          '--glitch-src': `url('${absolute(IMG + 'mission1/camera-footage.webp')}')`,
                        }"
                      >
                        <img
                          :src="IMG + 'mission1/camera-footage.webp'"
                          alt="Scrambled camera footage from the remotely operated vehicle Hercules"
                        />
                      </div>
                      <figcaption>Scrambled camera feed</figcaption>
                    </figure>
                    <Media
                      class="media-card"
                      :framed="false"
                      :src="IMG + 'mission1/camera-footage.webp'"
                      alt="Clear camera footage from the remotely operated vehicle Hercules"
                      caption="Clear camera feed"
                    />
                  </div>
                  <Card class="story-copy" style="margin-top: 16px">
                    <h4>What happens if the image is lost?</h4>
                    <p>
                      Cameras have a metal case and a glass window.
                      High water pressure or leaks can cause them to fail.
                    </p>
                  </Card>
                  <Card class="story-copy" style="margin-top: 16px">
                    <h4>Think about it</h4>
                    <p>How else could scientists record what they see?</p>
                    <label class="terminal-input surface--light">
                      <span class="visually-hidden">Your answer</span>
                      <textarea
                        v-model="state.selections.backupAnswer"
                        :disabled="Boolean(state.completedStages['m1-failure'])"
                        rows="2"
                        maxlength="300"
                        placeholder="Type your answer here..."
                      ></textarea>
                    </label>
                  </Card>
                </MissionStage>
              </template>

              <!-- ================= MISSION 2: RUST INVESTIGATION ================= -->
              <template v-else-if="m.id === 'mission-2'">
                <MissionStage
                  id="m2-rust-alert"
                  bar="Mission 2"
                  label="Mission 02"
                  chip="Stage 1 of 8"
                  :prompt="promptOf('m2-rust-alert')"
                  :active="isActive('m2-rust-alert')"
                  :feedback="feedback['m2-rust-alert']"
                >
                  <h3>Inspect the camera</h3>
                  <p class="mission-subtitle">
                    Our underwater robot (ROV) has found the camera.
                    Let's see what happened!
                  </p>
                  <div class="rov-layout">
                    <div class="rov-video">
                      <video
                        :ref="(el) => (rovVideo = el)"
                        class="media-card"
                        :src="VIDEO + 'rov-footage.mp4'"
                        :poster="IMG + 'mission2/rusted-hercules.png'"
                        :controls="false"
                        playsinline
                        preload="metadata"
                        aria-label="ROV footage of the damaged camera"
                      ></video>
                      <button
                        v-if="!rovStarted"
                        type="button"
                        class="expedition-button rov-access-button"
                        @click="playRov"
                      >
                        <span>▶ Access ROV Footage</span>
                      </button>
                      <button
                        v-else
                        type="button"
                        class="expedition-button rov-replay-button"
                        @click="playRov"
                      >
                        <span>↻ Replay footage</span>
                      </button>
                    </div>
                    <Card tag="fieldset"
                      class="damage-question"
                      :class="{ checked: Boolean(feedback['m2-rust-alert']) }"
                    >
                      <legend>What damage do you see on the camera?</legend>
                      <p>Choose all that apply.</p>
                      <SelectItems
                        v-model:selected="state.selections.cameraDamage"
                        :items="DAMAGE_OPTIONS"
                        type="button"
                        list-class="damage-options"
                        item-class="damage-option surface--light"
                        @change="onDamageChange"
                      >
                        <template #item="{ item, selected }">
                          <span
                            class="damage-option-label"
                            :class="damageMark(item, selected)"
                            >{{ item.label }}</span
                          >
                        </template>
                      </SelectItems>
                    </Card>
                  </div>
                </MissionStage>

                <MissionStage
                  id="m2-rust-experiment"
                  bar="Mission 2"
                  label="Mission 02"
                  chip="Stage 2 of 8"
                  :prompt="promptOf('m2-rust-experiment')"
                  :active="isActive('m2-rust-experiment')"
                  :feedback="feedback['m2-rust-experiment']"
                >
                  <h3>Set up a fair test</h3>
                  <p class="mission-subtitle">
                    The camera is rusty. Let's test how different liquids
                    affect <strong>steel wool</strong>. In this
                    <strong>fair test</strong>, only the liquid changes.
                  </p>
                  <Media
                    class="media-card"
                    :framed="false"
                    :src="IMG + 'mission2/rust-experiment.png'"
                    alt="Three jars containing steel wool in water, saltwater and oil"
                    caption="Our fair-test set-up: steel wool in water, saltwater and oil"
                  />
                </MissionStage>

                <MissionStage
                  id="m2-symbol-match"
                  bar="Mission 2"
                  label="Mission 02"
                  chip="Stage 3 of 8"
                  :prompt="promptOf('m2-symbol-match')"
                  :active="isActive('m2-symbol-match')"
                  :feedback="feedback['m2-symbol-match']"
                >
                  <h3>Build the experiment diagram</h3>
                  <p class="mission-subtitle">
                    Scientists use simple <strong>symbols</strong> to show
                    equipment in a diagram.
                  </p>
                  <RustSymbolMatch
                    v-model:index="symbolIndex"
                    @incorrect="onSymbolIncorrect"
                  />
                </MissionStage>

                <MissionStage
                  id="m2-drag-and-drop"
                  bar="Mission 2"
                  label="Mission 02"
                  chip="Stage 4 of 8"
                  :prompt="promptOf('m2-drag-and-drop')"
                  :active="isActive('m2-drag-and-drop')"
                  :feedback="feedback['m2-drag-and-drop']"
                >
                  <h3>Add labels</h3>
                  <p class="mission-subtitle">
                    Labels help others understand your diagram.
                  </p>
                  <DragDrop
                    :ref="(el) => (diagramLabels = el)"
                    class="dd-activity diagram-label-dd"
                    @change="onPlacements('m2-drag-and-drop', $event)"
                  >
                    <div
                      :ref="(el) => (labelBoard = el)"
                      class="diagram-label-board surface--light"
                    >
                      <!-- the diagram built in the previous stage -->
                      <RustDiagram
                        class="diagram-label-diagram"
                        view-box="-120 -110 480 440"
                        :pieces="symbolIndex"
                        aria-label="Completed rust experiment diagram"
                      />
                      <svg
                        class="diagram-label-lines"
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                      >
                        <line
                          data-dl-line="jar-lid"
                          x1="90"
                          y1="35"
                          x2="70"
                          y2="35"
                        ></line>
                        <line
                          data-dl-line="jar"
                          x1="90"
                          y1="50"
                          x2="70"
                          y2="50"
                        ></line>
                        <line
                          data-dl-line="steel-wool"
                          x1="90"
                          y1="65"
                          x2="65"
                          y2="58"
                        ></line>
                      </svg>
                      <DropSlot
                        name="label-jar-lid"
                        answer="jar-lid"
                        style="--dd-x: 90%; --dd-y: 35%"
                        aria-label="Drop the label for the jar lid here"
                      />
                      <DropSlot
                        name="label-jar"
                        answer="jar"
                        style="--dd-x: 90%; --dd-y: 50%"
                        aria-label="Drop the label for the jar here"
                      />
                      <DropSlot
                        name="label-steel-wool"
                        answer="steel-wool"
                        style="--dd-x: 90%; --dd-y: 65%"
                        aria-label="Drop the label for the steel wool here"
                      />
                    </div>
                    <div
                      class="dd-tray label-tray diagram-label-tray"
                      data-dd-tray
                      aria-label="Diagram labels"
                    >
                      <DragItem class="label-token" name="jar">Jar</DragItem>
                      <DragItem class="label-token" name="jar-lid"
                        >Jar Lid</DragItem
                      >
                      <DragItem class="label-token" name="steel-wool"
                        >Steel Wool</DragItem
                      >
                    </div>
                  </DragDrop>
                </MissionStage>

                <MissionStage
                  id="m2-draw-rust-experiment"
                  bar="Mission 2"
                  label="Mission 02"
                  chip="Stage 5 of 8"
                  :prompt="promptOf('m2-draw-rust-experiment')"
                  :active="isActive('m2-draw-rust-experiment')"
                  :feedback="feedback['m2-draw-rust-experiment']"
                >
                  <h3>Draw the test</h3>
                  <p class="mission-subtitle">
                    Use the symbols and labels you just practised.
                  </p>
                  <div class="draw-stage-grid">
                    <Media
                      class="media-card"
                      :framed="false"
                      :src="IMG + 'mission2/rust-experiment.png'"
                      alt="Rust experiment showing steel wool in water, saltwater and oil"
                      caption="Use this experiment set-up for your drawing."
                    />
                    <Card class="story-copy">
                      <h4>Your worksheet</h4>
                      <p>Use simple lines, symbols and clear labels.</p>
                      <DrawingUpload label="Preview a photo (optional)" />
                    </Card>
                  </div>
                </MissionStage>

                <MissionStage
                  id="m2-choose-scientific-drawing"
                  bar="Mission 2"
                  label="Mission 02"
                  chip="Stage 6 of 8"
                  :prompt="promptOf('m2-choose-scientific-drawing')"
                  :active="isActive('m2-choose-scientific-drawing')"
                  :feedback="feedback['m2-choose-scientific-drawing']"
                >
                  <h3>Choose the best diagram</h3>
                  <p class="mission-subtitle">
                    Which drawing would help another scientist repeat the test?
                    Look for simple lines and labels.
                  </p>
                  <div class="mission-image-container">
                    <img
                      :src="IMG + 'mission2/rust-experiment.png'"
                      alt="Reference image of the rust experiment with steel wool in water, saltwater and oil"
                      style="max-width: 420px"
                    />
                  </div>
                  <div
                    class="choice-grid"
                    role="group"
                    aria-label="Scientific drawing options"
                  >
                    <button
                      v-for="c in CHOICES['m2-choose-scientific-drawing']"
                      :key="c.value"
                      type="button"
                      class="choice-card media-choice"
                      :class="
                        choiceClass('m2-choose-scientific-drawing', c.value)
                      "
                      :aria-pressed="
                        state.selections.rustScientificDrawing === c.value
                      "
                      @click="choose('m2-choose-scientific-drawing', c.value)"
                    >
                      <img class="choice-image" :src="c.image" :alt="c.alt" />
                      <h4>{{ c.title }}</h4>
                    </button>
                  </div>
                </MissionStage>

                <MissionStage
                  id="m2-rust-results"
                  bar="Mission 2"
                  label="Mission 02"
                  chip="Stage 7 of 8"
                  :prompt="promptOf('m2-rust-results')"
                  :active="isActive('m2-rust-results')"
                  :feedback="feedback['m2-rust-results']"
                >
                  <h3>The results are in!</h3>
                  <p class="mission-subtitle">
                    After <strong>24 hours</strong>, the team checked each jar.
                  </p>
                  <Media
                    class="media-card"
                    :framed="false"
                    :src="IMG + 'mission2/rust-experiment-after.png'"
                    alt="Rust experiment after 24 hours showing steel wool in water, saltwater and oil"
                    caption="Rust experiment after 24 hours"
                  />
                  <Card class="story-copy" style="margin-top: 16px">
                    <h4>What did you find?</h4>
                    <p>Which liquid caused the most rust? Which caused the least?</p>
                    <label class="terminal-input surface--light">
                      <span class="visually-hidden">Your conclusion</span>
                      <textarea
                        v-model="state.selections.rustConclusion"
                        :disabled="
                          Boolean(state.completedStages['m2-rust-results'])
                        "
                        rows="2"
                        maxlength="300"
                        placeholder="Type your answer here..."
                      ></textarea>
                    </label>
                  </Card>
                </MissionStage>

                <MissionStage
                  id="m2-camera-fixed"
                  bar="Mission 2"
                  label="Mission 02"
                  chip="Stage 8 of 8"
                  :active="isActive('m2-camera-fixed')"
                  :feedback="feedback['m2-camera-fixed']"
                >
                  <h3>
                    {{
                      state.completedStages["m2-camera-fixed"]
                        ? "Mission 2 Complete"
                        : "Test the repaired camera"
                    }}
                  </h3>
                  <Card class="story-copy">
                    <h4>Camera repaired!</h4>
                    <p>Let's test it in shallow water before we dive deeper.</p>
                  </Card>
                  <p
                    class="activity-prompt surface--light"
                    v-html="promptOf('m2-camera-fixed')"
                  ></p>
                  <div
                    v-if="state.selections.shallowWatersPressed"
                    class="shallow-waters-media"
                  >
                    <video
                      v-if="showBubbles"
                      :ref="(el) => (bubblesVideo = el)"
                      :src="asset('videos/lesson5/bubbles.mp4')"
                      muted
                      playsinline
                      preload="metadata"
                      :class="{ 'is-visible': bubblesVisible }"
                      aria-label="Bubbles rising through the water"
                      @canplay="playBubbles"
                    ></video>
                    <video
                      :ref="(el) => (waterVideo = el)"
                      :src="asset('videos/lesson5/shallow-waters.mp4')"
                      muted
                      playsinline
                      loop
                      preload="metadata"
                      :class="{ 'is-visible': waterVisible }"
                      aria-label="Camera footage of the shallow ocean waters"
                    ></video>
                  </div>
                  <div v-else class="shallow-waters-start">
                    <button
                      type="button"
                      class="choice-card media-choice"
                      @click="goShallowWaters"
                    >
                      <h4>GO TO SHALLOW WATERS</h4>
                    </button>
                  </div>
                </MissionStage>
              </template>

              <!-- ================= MISSION 3: SHALLOW-WATER CAMERA TRIALS ================= -->
              <template v-else-if="m.id === 'mission-4'">
                <MissionStage
                  id="m4-identify"
                  bar="Mission 3"
                  label="Mission 03"
                  chip="Stage 1 of 4"
                  :prompt="promptOf('m4-identify')"
                  :active="isActive('m4-identify')"
                  :feedback="feedback['m4-identify']"
                >
                  <h3>Camera ready — spot the fish!</h3>
                  <Callout class="m4-preamble surface--light">
                    <strong>System update:</strong> We're in shallow water.
                    The camera has spotted a fish!
                  </Callout>
                  <div class="m4-feature-cues" aria-label="Features to compare">
                    <span>Look at:</span>
                    <span>Body</span>
                    <span>Fins</span>
                    <span>Mouth</span>
                    <span>Markings</span>
                  </div>
                  <Card tag="article" class="shallow-fish-question">
                    <h4>Live camera</h4>
                    <p>Compare the fish with the pictures below.</p>
                    <div class="m4-camera-footage">
                      <Media
                        :src="asset('videos/lesson5/visdeurbel-fish-1.mp4')"
                        alt="Underwater camera footage showing a fish to identify"
                        :controls="false"
                        autoplay
                        loop
                        style="width: 100%; display: block"
                      />
                    </div>
                    <div v-if="fishPreview" class="m4-fish-preview pop-in">
                      <p>
                        <strong>{{ fishPreview.title }}</strong>
                      </p>
                      <img :src="fishPreview.image" :alt="fishPreview.alt" />
                    </div>
                    <div
                      class="choice-grid"
                      role="group"
                      aria-label="Choose the fish that matches the underwater footage"
                    >
                      <button
                        v-for="c in CHOICES['m4-identify']"
                        :key="c.value"
                        type="button"
                        class="choice-card media-choice"
                        :class="choiceClass('m4-identify', c.value)"
                        :aria-pressed="
                          state.selections.shallowFish1 === c.value
                        "
                        @click="choose('m4-identify', c.value)"
                      >
                        <img class="choice-image" :src="c.image" :alt="c.alt" />
                        <h4>{{ c.title }}</h4>
                      </button>
                    </div>
                  </Card>
                </MissionStage>

                <MissionStage
                  id="m4-clownfish"
                  bar="Mission 3"
                  label="Mission 03"
                  chip="Stage 2 of 4"
                  :prompt="promptOf('m4-clownfish')"
                  :active="isActive('m4-clownfish')"
                  :feedback="feedback['m4-clownfish']"
                >
                  <div class="mission-image-zoom-container">
                    <button
                      type="button"
                      class="mission-image-trigger"
                      aria-label="Zoom in on a photo of the clownfish"
                      @click="
                        openModal('image', {
                          src: IMG + 'mission4/clownfish.png',
                          title: 'Clownfish',
                          alt: 'Photo of a clownfish',
                        })
                      "
                    >
                      <img :src="IMG + 'mission4/clownfish.png'" alt="" />
                    </button>
                    <p>Click the image to zoom in</p>
                  </div>
                  <h3>Choose the best scientific drawing</h3>
                  <p class="mission-subtitle">
                    A good scientific drawing shows the important features
                    with clear, simple lines.
                  </p>
                  <div class="drawing-choice-grid">
                    <button
                      v-for="c in CHOICES['m4-clownfish']"
                      :key="c.value"
                      type="button"
                      class="choice-card m4-clownfish-choice"
                      :class="choiceClass('m4-clownfish', c.value)"
                      :aria-pressed="
                        state.selections.clownfishDiagram === c.value
                      "
                      @click="choose('m4-clownfish', c.value)"
                    >
                      <img class="choice-image" :src="c.image" :alt="c.alt" />
                      <h4>{{ c.title }}</h4>
                      <p>{{ c.text }}</p>
                    </button>
                  </div>
                </MissionStage>

                <MissionStage
                  id="m4-batfish-labels"
                  bar="Mission 3"
                  label="Mission 03"
                  chip="Stage 3 of 4"
                  :prompt="promptOf('m4-batfish-labels')"
                  :active="isActive('m4-batfish-labels')"
                  :feedback="feedback['m4-batfish-labels']"
                >
                  <div class="mission-image-zoom-container">
                    <button
                      type="button"
                      class="mission-image-trigger"
                      aria-label="Zoom in on a photo of the red-lipped batfish"
                      @click="
                        openModal('image', {
                          src: IMG + 'mission4/red-lipped-batfish.jpg',
                          title: 'Red-lipped batfish',
                          alt: 'Photo of a red-lipped batfish',
                        })
                      "
                    >
                      <img
                        :src="IMG + 'mission4/red-lipped-batfish.jpg'"
                        alt=""
                      />
                    </button>
                    <p>Click the image to zoom in</p>
                  </div>
                  <h3>Label the red-lipped batfish</h3>
                  <p class="mission-subtitle">
                    Scientists label body parts to show what they found.
                    Let's practise with this unusual fish.
                  </p>
                  <DragDrop
                    :ref="(el) => (batfishLabels = el)"
                    class="dd-activity m4-batfish-dd"
                    @change="onPlacements('m4-batfish-labels', $event)"
                  >
                    <div class="dd-board">
                      <div class="dd-target m4-batfish-target surface--light">
                        <span class="dd-caption">Scientific drawing</span>
                        <img
                          class="m4-batfish-diagram"
                          :src="IMG + 'mission4/red-lipped-batfish-diagram.png'"
                          alt="Front-view scientific drawing of a red-lipped batfish with five label lines"
                        />
                        <!-- drop zones beside the ends of the five leader lines in the 4:3 image -->
                        <DropSlot
                          name="batfish-eye"
                          answer="eye"
                          style="--dd-x: 16.2%; --dd-y: 21.4%; --dd-w: 24.7%"
                          aria-label="Drop the label for the eye here"
                        />
                        <DropSlot
                          name="batfish-dorsal"
                          answer="dorsal-fin"
                          style="--dd-x: 79.7%; --dd-y: 13.1%; --dd-w: 25%"
                          aria-label="Drop the label for the dorsal fin here"
                        />
                        <DropSlot
                          name="batfish-snout"
                          answer="snout"
                          style="--dd-x: 88%; --dd-y: 35.7%; --dd-w: 23%"
                          aria-label="Drop the label for the snout here"
                        />
                        <DropSlot
                          name="batfish-pectoral"
                          answer="pectoral-fin"
                          style="--dd-x: 16%; --dd-y: 86.6%; --dd-w: 24.5%"
                          aria-label="Drop the label for the pectoral fin here"
                        />
                        <DropSlot
                          name="batfish-mouth"
                          answer="mouth"
                          style="--dd-x: 82.5%; --dd-y: 83.1%; --dd-w: 22.5%"
                          aria-label="Drop the label for the mouth and red lips here"
                        />
                      </div>
                    </div>
                    <div
                      class="dd-tray label-tray"
                      data-dd-tray
                      aria-label="Batfish labels"
                    >
                      <DragItem class="label-token" name="eye">Eye</DragItem>
                      <DragItem class="label-token" name="mouth"
                        >Mouth (red lips)</DragItem
                      >
                      <DragItem class="label-token" name="snout"
                        >Snout</DragItem
                      >
                      <DragItem class="label-token" name="dorsal-fin"
                        >Dorsal fin</DragItem
                      >
                      <DragItem class="label-token" name="pectoral-fin"
                        >Pectoral fin</DragItem
                      >
                    </div>
                  </DragDrop>
                </MissionStage>

                <MissionStage
                  id="m4-frogfish-labels"
                  bar="Mission 3"
                  label="Mission 03"
                  chip="Stage 4 of 4"
                  :prompt="promptOf('m4-frogfish-labels')"
                  :active="isActive('m4-frogfish-labels')"
                  :feedback="feedback['m4-frogfish-labels']"
                >
                  <div class="mission-image-zoom-container">
                    <button
                      type="button"
                      class="mission-image-trigger"
                      aria-label="Zoom in on a photo of the frogfish"
                      @click="
                        openModal('image', {
                          src: IMG + 'mission4/Frogfish.webp',
                          title: 'Frogfish',
                          alt: 'Photo of a frogfish',
                        })
                      "
                    >
                      <img :src="IMG + 'mission4/Frogfish.webp'" alt="" />
                    </button>
                    <p>Click the image to zoom in</p>
                  </div>
                  <h3>Label the frogfish</h3>
                  <p class="mission-subtitle">
                    This time, there is <strong>no word bank</strong>.
                    One label is done for you.
                  </p>
                  <div class="frogfish-labelling-grid">
                    <div class="frogfish-image-stage surface--light">
                      <img
                        class="m4-frogfish-diagram"
                        :src="IMG + 'mission4/frogfish-diagram.png'"
                        alt="Scientific drawing of a frogfish with six label lines"
                      />
                      <div
                        v-for="entry in FROGFISH_LABELS"
                        :key="entry.key"
                        class="frogfish-label-entry"
                        :style="{
                          '--frog-left': entry.left,
                          '--frog-top': entry.top,
                          '--frog-width': entry.width,
                        }"
                      >
                        <span
                          v-if="entry.given"
                          class="ir-answer frogfish-given-label"
                          :aria-label="entry.aria"
                          >{{ entry.given }}</span
                        >
                        <StudentEntry
                          v-else
                          v-model:answers="
                            state.selections.frogfishLabels[entry.key]
                          "
                          :multiple-inputs="false"
                          :maxlength="30"
                          placeholder="Type label"
                          :aria-label="entry.aria"
                          :input-props="{ autocomplete: 'off' }"
                        />
                      </div>
                    </div>
                  </div>
                </MissionStage>
              </template>

              <!-- ================= MISSION 4: UNKNOWN SPECIES ================= -->
              <template v-else-if="m.id === 'mission-5'">
                <MissionStage
                  id="m5-finale"
                  bar="Mission 4"
                  label="Mission 04"
                  chip="Final mission"
                  :active="isActive('m5-finale')"
                  :feedback="feedback['m5-finale']"
                >
                  <h3>Into the deep sea!</h3>
                  <p class="mission-subtitle">
                    Down here it's too dark to see far. Let's use
                    <strong>sonar</strong> to find an animal.
                  </p>
                  <div class="depth-journey" aria-label="From sunny shallow water to dark deep water">
                    <span>☀️ Shallow water</span>
                    <span aria-hidden="true">↓</span>
                    <span>🌑 Deep sea</span>
                  </div>
                  <UnknownSpecies
                    :ref="(el) => (unknownSpecies = el)"
                    :m5="state.mission5"
                    @find-another="state.selections.species = ''"
                  />
                </MissionStage>

                <MissionStage
                  id="m5-identify"
                  bar="Mission 4"
                  label="Mission 04"
                  chip="Identify the species"
                  :prompt="promptOf('m5-identify')"
                  :active="isActive('m5-identify')"
                  :feedback="feedback['m5-identify']"
                >
                  <h3>Which animal did you see?</h3>
                  <p class="mission-subtitle">
                    Can your partner find the animal using only your drawing?
                  </p>
                  <div class="choice-grid species-choice-grid">
                    <button
                      v-for="c in speciesChoices"
                      :key="c.value"
                      type="button"
                      class="choice-card media-choice"
                      :class="choiceClass('m5-identify', c.value)"
                      :aria-pressed="state.selections.species === c.value"
                      @click="choose('m5-identify', c.value)"
                    >
                      <img class="choice-image" :src="c.image" :alt="c.alt" />
                      <h4>{{ c.title }}</h4>
                    </button>
                  </div>
                  <Card
                    v-if="state.completedStages['m5-identify']"
                    class="m5-complete-card surface--light"
                  >
                    <template
                      v-for="species in mission5SpeciesPool.filter(
                        (s) => s.id === state.mission5.speciesId,
                      )"
                      :key="species.id"
                    >
                      <img :src="staticSrc(species)" :alt="species.name" />
                      <div>
                        <p class="mission-label">Mission complete!</p>
                        <h4>You found the animal!</h4>
                        <p>Keep your scientific drawing.</p>
                        <span class="m5-species-reveal"
                          >Field Guide Match: {{ species.name }}</span
                        >
                        <p
                          v-if="species.scientificName"
                          class="m5-scientific-name"
                        >
                          {{ species.scientificName }}
                        </p>
                        <p>{{ species.note }}</p>
                      </div>
                    </template>
                  </Card>
                </MissionStage>

                <MissionStage
                  id="m5-field-guide"
                  bar="Mission 4"
                  :dots="true"
                  :active="isActive('m5-field-guide')"
                  :feedback="feedback['m5-field-guide']"
                >
                  <h3>Deep-Sea Field Guide</h3>
                  <p class="mission-subtitle">
                    Explore animals from different ocean depths.
                  </p>
                  <p
                    class="activity-prompt surface--light"
                    v-html="promptOf('m5-field-guide')"
                  ></p>

                  <FieldGuide v-model:selected="openFish" />
                  <LessonEndCard
                    class="expedition-end-card"
                    :lesson-number="7"
                    practiced-intro="You practised how to:"
                    :practiced="[
                      'Look closely and write down what you see',
                      'Draw and label a scientific drawing',
                      'Work out which deep-sea creature you saw',
                    ]"
                  />
                </MissionStage>
              </template>
            </section>
          </div>
        </section>

        <!-- ==================================================
             RIGHT: Checklist (reference only) and the controls
             ================================================== -->
        <SciencePanel
          :state="state"
          :narrow="narrow"
          :controls="controls"
          @check="check"
          @reset="reset"
          @next="next"
          @toggle="sciencePanelOpen = $event"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.banner-actions {
  display: inline-flex;
  flex-direction: column;
  gap: var(--space--md);
  align-items: center;
}

/* tablets: slightly smaller buttons so the banner needs less height */
@media (max-width: 1000px), (max-height: 820px) {
  .banner-actions {
    gap: var(--space--sm);
  }
  .banner-actions .expedition-button {
    min-width: 96px;
    padding: var(--space--xs) var(--padding--lg);
    font-size: var(--font-size--sm);
  }
}
</style>

<style>
/* Drag-and-drop styles for this lesson. Scoped to the lesson 7 page, not this
   component: the drag ghost lives on <body>. Kept before the block below so
   the cascade order is unchanged. */
/* ==================================================
   GENERIC DRAG AND DROP ACTIVITY STYLES
   Pair with scripts/lesson5_scripts/drag_and_drop.js

   Behavioural classes the script toggles (reusable anywhere):
     .dd-hover        slot currently under a dragged item
     .dd-filled       slot that holds an item
     .dd-placed       item that is sitting in a slot
     .dd-dragging     the original item while its ghost is being dragged
     .dd-selected     item picked up by click / keyboard
     .dd-ghost        the floating copy that follows the pointer
     .dd-is-dragging / .dd-has-selection   on the activity root

   Layout helpers for the "reference | build area + tray" arrangement:
     .dd-board, .dd-reference, .dd-target, .dd-tray
   Position a slot inside .dd-target with --dd-x / --dd-y (percent, centre of the slot).
   Override --dd-item-size on the root to resize every icon and slot.
   ================================================== */

[data-page="lesson7"] {
  .dd-activity {
    --dd-item-size: 68px;
    --dd-ink: var(--charcoal, #30332f);
    --dd-accent: var(--exp-cyan, #39d3ff);
    margin-top: var(--margin--lg);
  }

  /* ---------- two-box board ---------- */

  .dd-board {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space--lg);
  }

  .dd-reference,
  .dd-target {
    position: relative;
    aspect-ratio: 4 / 3;
    border: var(--border-width--lg) solid var(--dd-ink);
    border-radius: var(--radius--md);
    box-shadow: 0 var(--shadow--size--sm) 0 rgba(48, 51, 47, 0.2);
    overflow: hidden;
  }

  .dd-reference {
    display: grid;
    place-items: center;
    background: #071a30;
    color: var(--exp-muted, #aac6d8);
    font-weight: var(--font-weight--bold);
    text-align: center;
  }

  .dd-reference img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .dd-target {
    background:
      repeating-linear-gradient(
        0deg,
        rgba(48, 51, 47, 0.06) 0 1px,
        transparent 1px 28px
      ),
      repeating-linear-gradient(
        90deg,
        rgba(48, 51, 47, 0.06) 0 1px,
        transparent 1px 28px
      ),
      var(--bg--surface);
  }

  .dd-caption {
    position: absolute;
    top: 8px;
    left: 12px;
    z-index: 1;
    font-size: var(--font-size--xs);
    font-weight: var(--font-weight--extrabold);
    letter-spacing: var(--letter-spacing--sm);
    text-transform: uppercase;
    color: var(--dd-ink);
    opacity: 0.6;
    pointer-events: none;
  }

  /* ---------- slots ---------- */

  [data-dd-slot] {
    display: grid;
    place-items: center;
    box-sizing: border-box;
    width: var(--dd-item-size);
    height: var(--dd-item-size);
    border: var(--border-width--lg) dashed rgba(48, 51, 47, 0.45);
    border-radius: var(--radius--round);
    background: rgba(57, 211, 255, 0.08);
    transition:
      background 0.15s ease,
      border-color 0.15s ease,
      transform 0.15s ease;
  }

  .dd-target [data-dd-slot] {
    position: absolute;
    left: var(--dd-x, 50%);
    top: var(--dd-y, 50%);
    transform: translate(-50%, -50%);
  }

  [data-dd-slot].dd-filled {
    border-style: solid;
    border-color: transparent;
    background: transparent;
  }

  [data-dd-slot].dd-hover,
  .dd-has-selection [data-dd-slot]:not(.dd-filled):hover {
    border-style: solid;
    border-color: var(--dd-accent);
    background: rgba(57, 211, 255, 0.28);
  }

  .dd-target [data-dd-slot].dd-hover {
    transform: translate(-50%, -50%) scale(1.1);
  }

  [data-dd-slot]:focus-visible,
  [data-dd-item]:focus-visible {
    outline: 3px solid var(--dd-accent);
    outline-offset: 3px;
  }

  /* strictSlots: brief shake on a slot that just refused a wrong item. */
  [data-dd-slot].dd-rejected {
    border-color: #d64545;
    animation: dd-reject-shake 0.4s ease;
  }

  .dd-target [data-dd-slot].dd-rejected {
    animation-name: dd-reject-shake-positioned;
  }

  @media (prefers-reduced-motion: reduce) {
    [data-dd-slot].dd-rejected {
      animation: none;
    }
  }

  /* ---------- items ---------- */

  .dd-tray {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--space--lg);
    min-height: calc(var(--dd-item-size) + 28px);
    margin-top: var(--margin--lg);
    padding: var(--padding--lg);
    border: var(--border-width--lg) solid var(--dd-ink);
    border-radius: var(--radius--md);
    background: var(--blue--soft, #dff3ff);
    box-shadow: 0 var(--shadow--size--sm) 0 rgba(48, 51, 47, 0.2);
  }

  [data-dd-item] {
    display: grid;
    place-items: center;
    box-sizing: border-box;
    width: var(--dd-item-size);
    height: var(--dd-item-size);
    border: var(--border-width--lg) solid var(--dd-ink);
    border-radius: var(--radius--round);
    background: white;
    box-shadow: 0 var(--shadow--size--sm) 0 rgba(48, 51, 47, 0.3);
    cursor: grab;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    transition:
      transform 0.12s ease,
      box-shadow 0.12s ease;
  }

  [data-dd-item]:hover:not(.dd-placed) {
    transform: translateY(-2px);
  }

  [data-dd-item] svg,
  [data-dd-item] img {
    width: 78%;
    height: 78%;
    pointer-events: none;
  }

  [data-dd-item].dd-placed {
    width: 100%;
    height: 100%;
    background: transparent;
    box-shadow: none;
    border: none;
  }

  [data-dd-item].dd-selected {
    border-color: var(--dd-accent);
    box-shadow: 0 0 0 4px rgba(57, 211, 255, 0.45);
  }

  [data-dd-item].dd-dragging {
    opacity: 0.3;
  }

  .dd-is-dragging [data-dd-item] {
    cursor: grabbing;
  }

  .dd-ghost {
    position: fixed;
    z-index: 10000;
    margin: 0;
    pointer-events: none;
    cursor: grabbing;
    transform: scale(1.12);
    box-shadow: 0 10px 18px rgba(0, 0, 0, 0.3);
  }

  @media (max-width: 800px) {
    .dd-board {
      grid-template-columns: 1fr;
    }

    .dd-activity {
      --dd-item-size: 58px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    [data-dd-slot],
    [data-dd-item] {
      transition: none;
    }
  }

  /* ==================================================
     ITEM MATCH (multiple-choice) ACTIVITY
     One reference image at a time, buttons below it instead of a side tray.
     ================================================== */

  /* Pieces of the rust diagram (RustDiagram): the jar labels. */
  .im-diagram-piece text {
    font-size: var(--font-size--sm);
    font-weight: var(--font-weight--bold);
    fill: var(--dd-ink, #30332f);
  }
}

@keyframes dd-reject-shake-positioned {
  0%,
  100% {
    transform: translate(-50%, -50%);
  }
  20% {
    transform: translate(calc(-50% - 6px), -50%);
  }
  40% {
    transform: translate(calc(-50% + 5px), -50%);
  }
  60% {
    transform: translate(calc(-50% - 4px), -50%);
  }
  80% {
    transform: translate(calc(-50% + 3px), -50%);
  }
}
</style>

<style>
/* Lesson 7 (Expedition Log). Colours come from the "dark" theme in
   src/styles/themes.css (--exp-* variables).
   Scoped to the lesson 7 page ([data-page]) rather than to this component:
   these rules also style the page around the game (Lesson7View, the header),
   the child components and the drag ghost, which lives on <body>. */

/* ==================================================
   EXPEDITION LOG (lesson 7)

   Colours come from the "expedition" theme
   (src/styles/themes.css), which is switched on by
   meta.theme in the route. Shared components (intro,
   modals, header buttons) restyle themselves from the
   theme variables; only the game itself is styled here.
   ================================================== */

[data-page="lesson7"] {
  .expedition-page.page {
    padding: var(--padding--lg) 0 0;

    font-family: "IBM Plex Mono", monospace;
  }

  /* ---------- Top banner ---------- */

  .expedition-banner {
    position: relative;
    overflow: hidden;
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: var(--space--lg);
    /* never squashed below its content: with overflow hidden a flex item
       may otherwise shrink to fit short screens (iPad) and clip the buttons */
    flex-shrink: 0;
    min-height: fit-content;
    padding: var(--padding--lg) var(--padding--xl);
    margin-bottom: var(--margin--md);

    background-image: url("@/assets/lesson7/expedition-banner.png");
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
    border: var(--border-width--lg) solid var(--exp-cyan);
    border-radius: var(--radius--lg);
    box-shadow: var(--exp-shadow);
    color: var(--text--on-accent);
  }

  .expedition-banner::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 5px;
    background: linear-gradient(
      90deg,
      var(--bg--success--strong),
      var(--bg--info--strong),
      var(--bg--accent--strong),
      var(--bg--danger--strong)
    );
  }

  /* the submarine sits just left of the title, the pair centred together */
  .banner-lead {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 100px;
    min-width: 0;
  }

  .banner-submarine {
    position: relative;
    display: block;
    flex: 0 0 auto;
    width: 120px;
    height: auto;
  }

  /* light shining from the periscope lens: move it with --glow-x / --glow-y
     (percentages of the submarine image) and resize it with --glow-size */
  .periscope-glow {
    --glow-x: 61%;
    --glow-y: 14%;
    --glow-size: 40px;

    position: absolute;
    left: var(--glow-x);
    top: var(--glow-y);
    width: var(--glow-size);
    height: var(--glow-size);
    transform: translate(-50%, -50%);
    border-radius: var(--radius--round);
    pointer-events: none;

    background: radial-gradient(
      circle,
      rgba(255, 252, 220, 0.95) 0%,
      rgba(255, 242, 183, 0.6) 25%,
      rgba(255, 225, 134, 0.2) 50%,
      transparent 70%
    );
    filter: blur(2px);
    animation: periscope-glow 2.4s ease-in-out infinite;
  }

  .banner-submarine img {
    width: 100%;
  }

  .banner-copy {
    text-align: center;
  }

  .expedition-banner h1 {
    margin: 0;
    color: var(--text--on-accent);
    font-size: clamp(1.5rem, 5vw, 4.8rem);
    line-height: 0.95;
    letter-spacing: -0.04em;
    text-transform: uppercase;
    text-shadow: 0 5px 0 rgba(0, 0, 0, 0.32);
  }

  .expedition-banner h2 {
    margin: var(--margin--sm) 0 0;
    color: var(--exp-cyan);
    font-size: clamp(0.5rem, 2vw, 1.55rem);
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .field-guide-button {
    --background-colour: var(--yellow);
    color: var(--exp-navy-dark) !important;
  }

  /* ---------- teacher stage overview ---------- */

  .stage-overview-button {
    --background-colour: var(--bg--accent--strong);
  }

  .stage-overview {
    min-height: 600px;
    padding: var(--padding--xl);
    color: var(--exp-white);
    animation: pop-fade-in 0.35s ease;
  }

  .stage-overview-header {
    width: min(920px, 100%);
    margin: 0 auto var(--margin--lg);
  }

  .stage-overview-header h3 {
    margin: var(--space--xs) 0 var(--margin--sm);
    font-family: "Oxanium", sans-serif;
    font-size: clamp(1.4rem, 2.6vw, 2rem);
  }

  .stage-overview-header p:last-child {
    margin: 0;
    color: var(--exp-muted);
  }

  .stage-overview-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
    gap: var(--space--lg);
    width: min(920px, 100%);
    margin: 0 auto;
  }

  .stage-overview-card {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space--md);
    padding: var(--padding--md);
    background: var(--mission-bg);
    border: var(--border-width--lg) solid rgba(117, 221, 232, 0.35);
    border-radius: var(--radius--md);
    box-shadow: 0 var(--shadow--size--md) 0 rgba(0, 0, 0, 0.3);
    color: var(--exp-white);
    font: inherit;
    text-align: left;
    cursor: pointer;
    transition:
      transform 0.15s ease,
      border-color 0.15s ease;
  }

  .stage-overview-card:hover,
  .stage-overview-card:focus-visible {
    transform: translateY(-3px);
    border-color: var(--exp-cyan);
  }

  .stage-overview-card.current {
    border-color: var(--line--highlight);
  }

  .stage-overview-card.complete .stage-progress-chip {
    background: var(--mint);
  }

  .stage-overview-card .stage-progress-complete-label {
    --background-colour: var(--mint);
    position: absolute;
    top: 5px;
    right: 5px;
    display: none;
    margin: 0;
    padding: var(--space--xs) var(--padding--md);
    background:
      linear-gradient(
        180deg,
        rgba(255, 255, 255, 0.45) 0%,
        rgba(255, 255, 255, 0) 45%,
        rgba(0, 0, 0, 0.12) 100%
      ),
      var(--background-colour, var(--exp-cyan));
    border: none;
    border-radius: var(--radius--lg);
    box-shadow:
      0 4px 0 color-mix(in srgb, var(--background-colour) 55%, black 45%),
      inset 0 1px 0 rgba(255, 255, 255, 0.5),
      inset 0 -4px 6px rgba(0, 0, 0, 0.18);
    color: var(--exp-navy);
    font-size: small;
    font-weight: var(--font-weight--bold);
    animation: glow-pulse 3s ease-in-out infinite;
  }

  .stage-overview-card.complete .stage-progress-complete-label {
    display: inline;
  }

  .stage-overview-card strong {
    font-family: "Oxanium", sans-serif;
    font-size: var(--font-size--base);
    line-height: 1.25;
  }

  .stage-overview-media {
    width: 100%;
    aspect-ratio: 16 / 10;
    overflow: hidden;
    background: rgba(57, 211, 255, 0.08);
    border-radius: var(--radius--sm);
  }

  .stage-overview-media :is(img, video) {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    pointer-events: none;
  }

  .stage-overview-media.is-empty {
    display: grid;
    place-items: center;
    color: var(--exp-cyan);
    font-family: "Share Tech Mono", monospace;
    font-size: 2.4rem;
  }

  .expedition-banner h1,
  .expedition-banner h2,
  .console-heading,
  .mission-label {
    font-family: "Press Start 2P", sans-serif;
    font-weight: var(--font-weight--bold);
  }

  .mission-window-bar,
  .m5-status-strip,
  .live-badge,
  .image-captured-badge {
    font-family: "Share Tech Mono", monospace;
  }

  /* ---------- Scroll-driven zoom for .expedition-main ---------- */

  .expedition-zoom-stage {
    position: relative;
    /* Natural (unzoomed) width: same as the page content width on the other
       lessons. The console grows from this to nearly the full window as you
       scroll (see updateZoom in Expedition.vue). */
    width: min(1180px, 94%);
    margin: 0 auto;
    height: 100vh;
  }

  .expedition-zoom-stage {
    /* no double-tap zoom */
    touch-action: manipulation;
  }

  .expedition-zoom-stage:fullscreen {
    width: 100%;
    margin: 0;
    overscroll-behavior: none;
  }

  .expedition-zoom-stage.no-zoom {
    height: auto;
  }

  .expedition-main {
    position: sticky;
    top: 16px;
    z-index: 5;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    max-height: calc(100vh - 16px);
    will-change: width, height, margin-left;
  }

  .expedition-zoom-stage.no-zoom .expedition-main {
    position: static;
    width: auto !important;
    height: auto !important;
    margin-left: 0 !important;
    max-height: none;
  }

  /* The fixed page header slides up out of the way in step with the
         same scroll progress that drives the zoom above. */
  .page-header {
    will-change: transform;
  }

  /* ---------- Main game shell ---------- */

  .game-shell {
    display: grid;
    grid-template-columns:
      minmax(245px, 0.3fr)
      minmax(0, 1fr)
      minmax(235px, 0.3fr);
    grid-template-rows: minmax(0, 1fr);
    gap: var(--space--md);
    flex: 1 1 auto;
    min-height: 0;
  }

  .console-panel {
    position: relative;
    min-width: 0;
    background: var(--exp-navy-dark);
    border: var(--border-width--lg) solid var(--exp-cyan);
    border-radius: var(--radius--md);
    box-shadow: var(--exp-shadow);
    color: var(--text--on-accent);
    overflow: hidden;
  }

  .console-heading {
    display: flex;
    align-items: center;
    gap: var(--space--sm);
    min-height: 52px;
    margin: 0;
    padding: var(--padding--md) var(--padding--lg);
    border-bottom: var(--border-width--md) solid rgba(117, 221, 232, 0.35);
    background: rgba(255, 255, 255, 0.025);
    color: var(--text--on-accent);
    font-size: var(--font-size--sm);
    font-weight: var(--font-weight--extrabold);
    letter-spacing: var(--letter-spacing--sm);
    text-transform: uppercase;
  }

  .console-heading .light {
    width: 10px;
    height: 10px;
    border-radius: var(--radius--round);
    background: var(--bg--success--strong);
    box-shadow:
      18px 0 0 var(--yellow),
      36px 0 0 var(--orange);
    margin-right: 34px;
  }

  /* ---------- Main stage ---------- */

  .stage-panel {
    display: grid;
    grid-template-rows: minmax(0, 1fr);
    overflow: hidden;
  }

  .stage-screen {
    position: relative;
    min-height: 0;
    overflow: auto;
    background:
      linear-gradient(rgba(5, 18, 35, 0.72), rgba(5, 18, 35, 0.88)),
      radial-gradient(
        circle at 60% 10%,
        rgba(57, 211, 255, 0.12),
        transparent 28rem
      );
  }

  .start-screen {
    min-height: 600px;
    display: grid;
    place-items: center;
    padding: 38px;
    text-align: center;
  }

  /* The prototype uses the HTML hidden attribute to swap the start
         screen out for the active mission. Keep this after .start-screen
         so the author stylesheet cannot accidentally force it visible. */
  .start-screen[hidden] {
    display: none !important;
  }

  .start-card {
    --ui-bg: linear-gradient(145deg, rgba(10, 174, 217, 0.96), rgba(78, 50, 232, 0.88));
    --ui-border-color: var(--exp-cyan);
    --ui-border-width: var(--border-width--lg);
    --ui-radius: var(--radius--lg);
    --ui-shadow: 0 10px 0 rgba(0, 0, 0, 0.34);
    --ui-padding: 42px var(--padding--xl);
    --ui-color: var(--text--on-accent);
    --ui-margin: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    width: min(760px, 92%);
  }

  .start-card .start-eyebrow {
    margin: 0 0 var(--margin--md);
    color: var(--yellow--soft);
    font-weight: var(--font-weight--extrabold);
    text-transform: uppercase;
    letter-spacing: 0.12em;
  }

  .start-card h3 {
    margin: 0 auto var(--margin--xl);
    max-width: 680px;
    color: var(--text--on-accent);
    font-family: "Press Start 2P", "Courier New", monospace;
    font-size: clamp(1.1rem, 2.6vw, 2.1rem);
    font-weight: var(--font-weight--regular);
    line-height: 1.5;
    text-transform: uppercase;
    text-shadow: 0 4px 0 rgba(0, 0, 0, 0.35);
  }

  .start-card p {
    max-width: 620px;
    margin: 0 auto var(--margin--xl);
    color: rgba(255, 255, 255, 0.9);
    line-height: 1.6;
  }

  .start-button {
    --background-colour: var(--bg--success--strong);
    color: var(--text--on-accent) !important;
    font-size: 1.1rem;
    letter-spacing: var(--letter-spacing--sm);
    text-transform: uppercase;
  }

  .expedition-mission.section {
    display: none;
    min-height: 600px;
    margin: 0;
    padding: var(--padding--xl);
    border: 0;
    border-radius: 0;
    box-shadow: none;
    background: transparent;
    color: var(--text--on-accent);
  }

  /* one grid cell that every MissionStage shares, so a stage swiping out
     and the next swiping in overlap (see MissionStage.vue); clip sideways
     so the swipe never adds a horizontal scrollbar */
  .expedition-mission.active {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    overflow-x: clip;
  }

  .mission-image-container {
    display: grid;
    place-items: center;
    margin-top: var(--margin--lg);
  }

  .mission-image-container img {
    width: 50%;
    border-radius: var(--radius--sm);
  }

  /* Stacks the camera gif over the static rusted-hercules image, both
         confined to this box so the gif can't overlap the surrounding text.
         The stack sizes itself to the base image (the only element still in
         normal flow - the gif is pulled out with position:absolute), capped
         by max-width/max-height so a tall source image can never grow past
         the container's 300px height and push into the prompt below it. */
  .mission-image-container .rust-camera-stack {
    position: relative;
    display: inline-grid;
    max-width: 50%;
    max-height: 100%;
  }

  .mission-image-container .rust-camera-stack img {
    display: block;
    aspect-ratio: 1 / 1;
    max-width: 100%;
    max-height: 100%;
    width: 400px;
    border-radius: var(--radius--sm);
    object-fit: contain;
  }

  .rust-camera-gif {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0.6;
  }

  .rust-camera-base {
    background: var(--exp-navy);
  }

  .mission-label {
    display: inline-block;
    margin: 0 0 var(--margin--sm);
    padding: var(--space--xs) var(--padding--md);
    border-radius: var(--radius--pill);
    background: var(--bg--accent--strong);
    color: var(--text--on-accent) !important;
    font-size: var(--font-size--xs);
    font-weight: var(--font-weight--extrabold);
    letter-spacing: var(--letter-spacing--sm);
    text-transform: uppercase;
  }

  .mission-image-zoom-container {
    float: right;
    display: flex;
    flex-direction: column;
    align-items: center;
    margin: 0 0 var(--margin--md) var(--margin--lg);
    max-width: 150px;
  }

  .mission-image-zoom-container p {
    margin: var(--space--xs) 0 0;
    text-align: center;
  }

  .mission-image-trigger {
    width: 80%;
    height: 120px;
    padding: 0;
    overflow: hidden;
    border: var(--border-width--md) solid var(--mission-border);
    border-radius: var(--radius--sm);
    background: var(--mission-bg-alt);
    cursor: zoom-in;
  }

  .mission-image-trigger img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .mission-subtitle {
    margin: 0 0 var(--margin--xl);
    color: var(--mission-muted);
    line-height: 1.55;
  }

  .choice-card {
    position: relative;
    padding: var(--padding--lg);
    border: var(--border-width--lg) solid var(--mission-border);
    border-radius: var(--radius--md);
    background: var(--mission-bg-alt);
    box-shadow: 0 var(--shadow--size--sm) 0 var(--mission-shadow);
  }

  .choice-card h4 {
    margin: 0 0 var(--margin--sm);
    font-size: var(--font-size--base);
    color: var(--mission-text);
  }

  .choice-card p {
    margin: 0;
    color: var(--mission-muted);
    line-height: 1.5;
    font-size: 0.92rem;
  }

  .choice-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space--lg);
    margin-top: var(--margin--lg);
  }

  .choice-card {
    width: 100%;
    text-align: left;
    font-family: inherit;
    cursor: pointer;
    transition: 0.18s ease;
  }

  .choice-card h4 {
    text-align: center;
  }

  .choice-card:hover {
    transform: translateY(-3px);
    box-shadow: 0 var(--shadow--size--md) 0 var(--mission-shadow);
  }

  .choice-card.selected,
  .choice-card.correct,
  .choice-card.incorrect {
    color: var(--text);
  }

  .choice-card.selected h4,
  .choice-card.correct h4,
  .choice-card.incorrect h4,
  .choice-card.selected p,
  .choice-card.correct p,
  .choice-card.incorrect p {
    color: var(--text);
  }

  .choice-card.selected {
    background: var(--bg--highlight);
    border-color: var(--line--accent);
    box-shadow: 0 var(--shadow--size--md) 0 var(--line--accent);
  }

  .choice-card.correct {
    background: var(--bg--success);
    border-color: var(--line--success);
  }

  .choice-card.incorrect {
    background: var(--bg--danger);
    border-color: var(--line--danger);
  }

  .expedition-button {
    position: relative;
    width: fit-content;
    min-width: 120px;
    padding: var(--padding--sm) var(--padding--xl);

    background:
      linear-gradient(
        180deg,
        rgba(255, 255, 255, 0.35) 0%,
        rgba(255, 255, 255, 0) 45%,
        rgba(0, 0, 0, 0.15) 100%
      ),
      color-mix(
        in srgb,
        var(--background-colour, var(--exp-cyan)) 70%,
        transparent
      ) !important;
    color: var(--text--on-accent);

    border: none;
    border-radius: var(--radius--lg);

    box-shadow:
      0 4px 0
        color-mix(
          in srgb,
          var(--background-colour, var(--exp-cyan)) 55%,
          black 45%
        ),
      inset 0 1px 0 rgba(255, 255, 255, 0.5),
      inset 0 -4px 6px rgba(0, 0, 0, 0.18);

    font-family: inherit;
    font-size: var(--font-size--base);
    font-weight: var(--font-weight--bold);
    cursor: pointer;
    text-shadow: 0 1px 1px rgba(0, 0, 0, 0.25);

    transition:
      color 0.15s ease,
      transform 0.15s ease,
      box-shadow 0.15s ease,
      background 0.15s ease,
      filter 0.15s ease;
  }

  .expedition-button:not(:disabled):hover {
    background:
      linear-gradient(
        180deg,
        rgba(255, 255, 255, 0.45) 0%,
        rgba(255, 255, 255, 0) 45%,
        rgba(0, 0, 0, 0.12) 100%
      ),
      var(--background-colour, var(--exp-cyan)) !important;
    animation: glow-pulse 1.8s ease-in-out infinite;
    cursor: pointer;
  }

  .expedition-button::before {
    position: absolute;
    left: 50%;
    top: 50%;
    translate: -50% -50%;
    display: grid;
    place-items: center;
    line-height: 1;
    font-size: var(--font-size--xl);
    width: 40px;
    height: 40px;
    border-radius: var(--radius--round);
    border: var(--border-width--sm) solid rgba(255, 255, 255, 0.35);
    opacity: 0.35;

    z-index: 1;
    transition:
      color 0.15s ease,
      transform 0.15s ease;
  }

  .sonar-contact.selected::before {
    inset: 3px;
    background: var(--bg--success--strong);
    box-shadow:
      0 0 10px var(--green),
      0 0 28px rgba(0, 199, 122, 0.9);
  }

  /* Glitch frame inside the creature feed: match the image's object-fit: contain + 14px padding */
  .creature-feed .glitch-frame {
    z-index: 1;
    width: 100%;
    height: 390px;
  }

  .creature-feed .glitch-frame::before,
  .creature-feed .glitch-frame::after {
    inset: 14px;
    background-size: contain;
    background-repeat: no-repeat;
    z-index: 2;
  }

  .m5-complete-card[hidden],
  .camera-side-card[hidden] {
    display: none;
  }

  .m5-complete-card {
    --ui-bg: linear-gradient(145deg, var(--bg--success), var(--bg--info));
    --ui-border-color: var(--line);
    --ui-border-width: var(--border-width--lg);
    --ui-radius: var(--radius--md);
    --ui-shadow: var(--shadow--md);
    --ui-padding: var(--padding--xl);
    --ui-margin: var(--margin--lg) 0 0;
    display: grid;
    grid-template-columns: minmax(220px, 0.9fr) minmax(0, 1.1fr);
    gap: var(--space--xl);
    align-items: center;
  }

  .m5-complete-card img {
    width: 100%;
    max-height: 300px;
    object-fit: contain;
    border: var(--border--lg);
    border-radius: var(--radius--md);
    background: #031827;
  }

  .m5-complete-card h4 {
    margin: 0 0 var(--margin--sm);
    font-size: var(--font-size--xl);
  }

  .m5-complete-card p {
    margin: 0 0 var(--margin--md);
    color: var(--text);
    line-height: 1.55;
  }

  .m5-complete-card .m5-scientific-name {
    font-style: italic;
    font-weight: var(--font-weight--bold);
  }

  .m5-species-reveal {
    display: inline-block;
    margin: var(--space--xs) 0 var(--margin--md);
    padding: var(--padding--sm) var(--padding--md);
    border: var(--border--md);
    border-radius: var(--radius--pill);
    background: var(--bg--highlight--strong);
    color: var(--text);
    font-weight: var(--font-weight--black);
  }

  @media (max-width: 1280px) {
    .creature-console,
    .drawing-mission-grid,
    .m5-complete-card {
      grid-template-columns: 1fr;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .sonar-sweep,
    .sonar-contact::before,
    .sonar-contact::after,
    .tracking-spinner,
    .creature-feed img {
      animation: none !important;
    }
  }

  .stage-progress-chip {
    display: inline-block;
    padding: var(--space--xs) var(--padding--md);
    border: var(--border--md);
    border-radius: var(--radius--pill);
    background: var(--mint);
    color: var(--text);
    font-size: var(--font-size--xs);
    font-weight: var(--font-weight--extrabold);
    text-transform: uppercase;
  }

  .story-grid,
  .media-compare {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space--lg);
    margin-top: var(--margin--lg);
  }

  .story-copy {
    --ui-bg: var(--mission-bg-alt);
    --ui-border-color: var(--mission-border);
    --ui-border-width: var(--border-width--lg);
    --ui-radius: var(--radius--md);
    --ui-shadow: 0 var(--shadow--size--sm) 0 var(--mission-shadow);
    --ui-padding: var(--padding--lg);
    --ui-margin: 0;
  }

  .story-copy h4 {
    margin: 0 0 var(--margin--sm);
    color: var(--mission-text);
  }

  .story-copy p {
    margin: 0;
    color: var(--mission-muted);
    line-height: 1.55;
  }

  .story-copy p + p {
    margin-top: var(--margin--md);
  }

  /* Mission 1: a 2 x 2 grid of equal boxes; the photos fill their box */
  .story-grid-equal {
    grid-auto-rows: 1fr;
  }

  .story-grid-equal .media-card {
    display: flex;
    flex-direction: column;
  }

  .story-grid-equal .media-card img {
    flex: 1 1 auto;
    min-height: 220px;
    height: 100%;
    aspect-ratio: auto;
  }

  /* photos fill the whole column (no margins either side) */
  .media-compare {
    gap: var(--space--lg);
  }

  .media-compare .media-card {
    width: 100%;
  }

  .media-compare .media-card img {
    width: 100%;
    aspect-ratio: 4 / 3;
  }

  .draw-stage-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
    gap: var(--space--lg);
    align-items: start;
  }

  .shallow-waters-start {
    display: flex;
    justify-content: center;
    margin-top: var(--margin--xl);
  }

  .shallow-waters-start .choice-card {
    width: min(360px, 100%);
  }

  /* ---------- Mission 2: ROV footage + damage question ---------- */

  .rov-layout {
    display: grid;
    grid-template-columns: minmax(0, 1.6fr) minmax(220px, 1fr);
    gap: var(--space--lg);
    align-items: stretch;
  }

  .rov-video {
    position: relative;
    overflow: hidden;
    border-radius: var(--radius--md);
  }

  .rov-video video {
    display: block;
    width: 100%;
    height: 100%;
    min-height: 260px;
    aspect-ratio: 16 / 9;
    object-fit: cover;
  }

  .rov-access-button {
    position: absolute;
    left: 50%;
    top: 50%;
    translate: -50% -50%;
    --background-colour: var(--bg--success--strong);
    padding: var(--padding--lg) var(--padding--xl);
    font-size: 1.1rem;
    animation: glow-pulse 1.8s ease-in-out infinite;
  }

  .damage-question {
    --ui-bg: var(--exp-panel);
    --ui-border-color: var(--mission-border);
    --ui-border-width: var(--border-width--lg);
    --ui-radius: var(--radius--md);
    --ui-shadow: none;
    --ui-padding: var(--padding--lg);
    --ui-margin: 0;
  }

  .damage-question legend {
    float: left;
    width: 100%;
    color: var(--text);
    margin-bottom: var(--space--xs);
    font-weight: var(--font-weight--extrabold);
    font-size: var(--font-size--base);
  }

  .damage-question > p {
    clear: both;
    color: var(--text);
    margin: 0 0 var(--margin--md);
  }

  .damage-options {
    display: grid;
    gap: var(--space--sm);
  }

  .damage-option {
    display: flex;
    align-items: center;
    gap: var(--space--md);
    width: 100%;
    padding: var(--padding--sm) var(--padding--md);
    border: var(--border-width--md) solid var(--mission-border);
    border-radius: var(--radius--sm);
    background: white;
    color: var(--text);
    font: inherit;
    font-weight: var(--font-weight--bold);
    text-align: left;
    cursor: pointer;
    transition:
      transform 0.12s ease,
      background 0.15s ease;
  }

  .damage-option:hover {
    transform: translateX(3px);
  }

  .damage-option.selected {
    background: var(--bg--highlight);
    border-color: var(--line--accent);
    box-shadow: inset 6px 0 0 var(--purple);
  }

  /* a tick box in front of each option, so several picks read as allowed */
  .damage-option::before {
    content: "";
    flex: 0 0 auto;
    width: 16px;
    height: 16px;
    border: var(--border--md);
    border-radius: 4px;
    background: white;
  }

  .damage-option.selected::before {
    content: "✓";
    display: grid;
    place-items: center;
    background: var(--bg--accent--strong);
    border-color: var(--line--accent);
    color: var(--text--on-accent);
    font-size: var(--font-size--xs);
    line-height: 1;
  }

  .damage-option-label {
    display: flex;
    flex: 1 1 auto;
    align-items: center;
  }

  .damage-option:has(.is-right) {
    background: var(--bg--success);
    border-color: var(--line--success);
    box-shadow: inset 6px 0 0 var(--green);
  }

  .damage-option:has(.is-wrong) {
    background: var(--bg--danger);
    border-color: var(--line--danger);
    box-shadow: inset 6px 0 0 var(--orange);
  }

  .damage-option-label.is-right::after,
  .damage-option-label.is-wrong::after {
    margin-left: auto;
    padding-left: var(--padding--sm);
    font-weight: var(--font-weight--black);
  }

  .damage-option-label.is-right::after {
    content: "✓";
    color: #1d7a45;
  }

  .damage-option-label.is-wrong::after {
    content: "✗";
    color: #b23232;
  }

  /* ---------- Mission 2: conclusion typed into a retro terminal bar ---------- */

  .terminal-input {
    display: block;
    margin: var(--margin--sm) 0 var(--margin--lg);
  }

  .terminal-input textarea {
    box-sizing: border-box;
    display: block;
    width: 100%;
    padding: var(--padding--md) var(--padding--lg);
    border: var(--border-width--lg) solid #d8f7ff;
    border-radius: 4px;
    background: white;
    color: var(--text);
    font-family: "Share Tech Mono", "Courier New", monospace;
    font-size: var(--font-size--base);
    animation: terminal-pulse 1.1s ease-in-out infinite alternate;
  }

  .terminal-input textarea:focus {
    outline: none;
    border-color: var(--line--highlight);
    animation: none;
    box-shadow: 0 0 0 4px rgba(255, 205, 29, 0.35);
  }

  .visually-hidden {
    position: absolute !important;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }

  /* ---------- pop-ups: new mission video, Camera Down! ---------- */

  .expedition-dialog {
    position: fixed;
    inset: 0;
    z-index: 9999;
    display: grid;
    place-items: center;
    padding: var(--padding--xl);
    background: rgba(3, 16, 30, 0.82);
  }

  .expedition-dialog-content {
    width: min(620px, 94vw);
    max-height: 90vh;
    overflow: auto;
    padding: var(--padding--xl);
    border: var(--border-width--lg) solid var(--exp-cyan);
    border-radius: var(--radius--md);
    background: var(--exp-navy);
    color: var(--exp-white);
    box-shadow: var(--exp-shadow);
    animation: border-pulse 3s ease-in-out infinite;
  }

  .mission-intro-content {
    width: min(960px, 94vw);
    padding: var(--padding--lg);
  }

  .mission-intro-video {
    display: block;
    width: 100%;
    max-height: 72vh;
    border-radius: var(--radius--sm);
    background: black;
  }

  .camera-down-content {
    text-align: center;
  }

  .camera-down-content h2 {
    margin: 0 0 var(--margin--md);
    color: var(--text--on-accent);
    font-family: "Press Start 2P", "Courier New", monospace;
    font-size: clamp(1.3rem, 3vw, 2rem);
    font-weight: var(--font-weight--regular);
    line-height: 1.4;
  }

  .camera-down-content img {
    display: block;
    width: min(320px, 100%);
    margin: 0 auto var(--margin--lg);
    border: var(--border-width--lg) solid var(--exp-cyan);
    border-radius: var(--radius--sm);
  }

  .camera-down-content p:not(.mission-label) {
    margin: 0;
    color: var(--exp-white);
    font-size: 1.1rem;
    line-height: 1.5;
  }

  .expedition-dialog-actions {
    display: flex;
    justify-content: center;
    margin-top: var(--margin--lg);
  }

  .choice-image {
    display: block;
    width: 100%;
    height: auto;
    max-height: 330px;
    object-fit: contain;
    border-radius: var(--radius--sm);
  }

  .media-card {
    margin: 0;
    overflow: hidden;
    border: var(--border-width--lg) solid var(--mission-border);
    border-radius: var(--radius--md);
    background: var(--mission-bg-alt);
    box-shadow: 0 var(--shadow--size--sm) 0 var(--mission-shadow);
  }

  .media-card img {
    display: block;
    width: 100%;
    aspect-ratio: 16 / 10;
    object-fit: cover;
    background: #071a30;
  }

  /* Glitch overlay: the full image stays visible; two tinted, sliced copies flicker on top */
  .glitch-frame {
    position: relative;
    overflow: hidden;
    filter: blur(1px);
  }

  .glitch-frame::before,
  .glitch-frame::after {
    content: "";
    position: absolute;
    inset: 0;
    background-image: var(--glitch-src);
    background-size: cover;
    background-position: center;
    /* mix-blend-mode: color-dodge; */
    mix-blend-mode: overlay;
    opacity: 0;
    pointer-events: none;
  }

  .glitch-frame::before {
    filter: saturate(3) hue-rotate(300deg) brightness(1.2) blur(0);
    animation: glitch-a 5s steps(1, end) infinite;
  }

  .glitch-frame::after {
    filter: saturate(3) hue-rotate(150deg) brightness(1.2) blur(0);
    animation: glitch-b 5s steps(1, end) infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    .glitch-frame::before,
    .glitch-frame::after {
      animation: none;
    }
  }

  .media-card figcaption {
    padding: var(--padding--md);
    color: var(--mission-text);
    font-size: var(--font-size--sm);
    font-weight: var(--font-weight--bold);
    text-align: center;
  }

  .fish-question-image {
    width: min(720px, 100%);
    aspect-ratio: 16 / 9;
    margin: var(--margin--lg) auto;
    overflow: hidden;

    border: var(--border-width--lg) solid var(--mission-border);
    border-radius: var(--radius--md);
    background: #071a30;
    box-shadow: 0 var(--shadow--size--md) 0 var(--mission-shadow);
  }

  .fish-question-image img,
  .fish-question-image video {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    margin: 0;
  }

  .shallow-waters-media {
    /* width: min(720px, 100%); */
    aspect-ratio: 16 / 9;
    margin: var(--margin--lg) auto 0;
    overflow: hidden;
    position: relative;

    border: var(--border-width--lg) solid var(--mission-border);
    border-radius: var(--radius--md);
    background: #071a30;
    box-shadow: 0 var(--shadow--size--md) 0 var(--mission-shadow);
  }

  .shallow-waters-media[hidden] {
    display: none;
  }

  .shallow-waters-media img,
  .shallow-waters-media video {
    position: absolute;
    top: 0;
    left: 0;
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    margin: 0;

    opacity: 0;
    transition: opacity 0.3s ease;
  }

  .shallow-waters-media img.is-visible,
  .shallow-waters-media video.is-visible {
    opacity: 1;
  }

  .choice-card.media-choice {
    padding: var(--padding--md);
    text-align: center;
  }

  .choice-card.media-choice .choice-image {
    width: 100%;
    object-fit: cover;
    object-position: center;
    margin-bottom: var(--margin--md);
    background: #050f18;
  }

  [data-stage-id="m4-identify"] .choice-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  [data-stage-id="m4-identify"] .choice-card.media-choice .choice-image {
    height: 150px;
    object-fit: contain;
    background: white;
  }

  .m4-fish-preview {
    width: min(760px, 100%);
    margin: var(--margin--lg) auto;
    padding: var(--padding--md);
    border: var(--border-width--lg) solid var(--mission-border);
    border-radius: var(--radius--md);
    background: var(--mission-bg-alt);
    text-align: center;
  }

  .m4-fish-preview img {
    display: block;
    width: 100%;
    max-height: 500px;
    object-fit: contain;
  }

  .m4-fish-preview[hidden] {
    display: none;
  }

  .choice-card.media-choice h4 {
    margin-bottom: var(--space--xs);
  }

  .drawing-choice-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space--lg);
    margin-top: var(--margin--lg);
  }

  .drawing-choice-grid .choice-card img {
    width: 100%;
    height: 260px;
    object-fit: contain;
    margin-bottom: var(--margin--md);
    border: var(--border-width--md) solid var(--mission-border);
    border-radius: var(--radius--sm);
    background: white;
  }

  @media (max-width: 800px) {
    .story-grid,
    .media-compare,
    .drawing-choice-grid {
      grid-template-columns: 1fr;
    }
    .choice-card.media-choice .choice-image {
      height: 190px;
    }
  }

  /* ---------- Responsive ---------- */

  @media (max-width: 1000px) {
    .game-shell {
      /* bottom row is as tall as the controls need, so they never scroll;
         the mission log stretches to match and scrolls its own list */
      grid-template-rows: minmax(0, 1fr) auto;
      grid-template-columns: 1fr 1fr;
    }
    .stage-panel {
      grid-column: 1 / -1;
    }
    .game-shell {
      /* the SidePanel drawers cover the console */
      position: relative;
    }

    .rov-layout,
    .draw-stage-grid {
      grid-template-columns: 1fr;
    }
  }

  @media (max-width: 520px) {
    .expedition-banner h1 {
      font-size: var(--font-size--xl);
    }
    .expedition-mission.section {
      padding: var(--padding--lg);
    }
  }

  /* ---------- Mission 4: shallow-water camera trials ---------- */

  .m4-preamble {
    --ui-bg: var(--bg--info);
    --ui-border-color: var(--line);
    --ui-border-width: var(--border-width--lg);
    --ui-border-left-width: var(--border-width--xl--bold);
    --ui-border-left-color: var(--line--info);
    --ui-radius: var(--radius--sm);
    --ui-padding: var(--padding--lg);
    --ui-margin: 0 0 var(--margin--lg);
    line-height: 1.55;
  }

  .m4-feature-cues {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space--sm);
    margin: 0 0 var(--margin--lg);
  }

  .m4-feature-cues span {
    padding: var(--padding--sm) var(--padding--md);
    border: var(--border-width--md) solid var(--mission-border);
    border-radius: var(--radius--pill);
    background: var(--mission-bg-alt);
    color: var(--mission-text);
    font-size: var(--font-size--xs);
    font-weight: var(--font-weight--extrabold);
  }

  .shallow-fish-question {
    --ui-bg: var(--mission-bg-alt);
    --ui-border-color: var(--mission-border);
    --ui-border-width: var(--border-width--lg);
    --ui-radius: var(--radius--md);
    --ui-shadow: 0 var(--shadow--size--sm) 0 var(--mission-shadow);
    --ui-padding: var(--padding--lg);
    --ui-margin: var(--margin--lg) 0 0;
  }

  .shallow-fish-question > h4 {
    margin: 0 0 var(--space--xs);
    color: var(--mission-text);
  }

  .shallow-fish-question > p {
    margin: 0;
    color: var(--mission-muted);
  }

  .m4-clownfish-choice svg {
    display: block;
    width: 100%;
    height: 210px;
    margin-bottom: var(--margin--md);
    border: var(--border-width--md) solid rgba(48, 51, 47, 0.22);
    border-radius: var(--radius--sm);
    background: #fbfbf8;
  }

  .m4-batfish-dd .dd-board {
    grid-template-columns: 1fr;
  }

  /* labels sit in a column to the right of the drawing */
  .m4-batfish-dd {
    clear: both; /* sit below the floated zoom photo, at full width */
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: var(--space--lg);
    align-items: center;
  }

  .m4-batfish-dd .label-tray {
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: stretch;
    gap: var(--space--md);
    min-height: 0;
    margin-top: 0;
    padding: var(--padding--xl) var(--padding--md) var(--padding--md);
  }

  @media (max-width: 800px) {
    .m4-batfish-dd {
      grid-template-columns: 1fr;
    }
    .m4-batfish-dd .label-tray {
      flex-direction: row;
      flex-wrap: wrap;
    }
  }

  .m4-batfish-target {
    position: relative;
    width: 100%;
    min-height: 0;
    aspect-ratio: 4 / 3;
    overflow: hidden;
    background: #f8fbfc;
  }

  .m4-batfish-diagram {
    position: absolute;
    inset: 0;
    z-index: 0;
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
    padding: 0;
  }

  /*
        The batfish diagram supplies the orange leader lines. These HTML drop zones
        sit beside the line ends so the generic DragDropActivity can handle the
        guided labelling interaction without printed boxes in the image.
      */
  .m4-batfish-target [data-dd-slot] {
    position: absolute !important;
    left: var(--dd-x) !important;
    top: var(--dd-y) !important;
    z-index: 3;
    width: var(--dd-w, 24%) !important;
    height: var(--dd-h, 8.5%) !important;
    min-width: 0 !important;
    min-height: 44px !important;
    translate: 0 0 !important;
    transform: translate(-50%, -50%) !important;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--space--xs) !important;
    border: var(--border-width--md) dashed rgba(10, 174, 217, 0.42) !important;
    border-radius: var(--radius--sm) !important;
    background: rgba(255, 255, 255, 0.98) !important;
    box-shadow: none !important;
  }

  .m4-batfish-target [data-dd-slot]:hover,
  .m4-batfish-target [data-dd-slot]:focus-visible,
  .m4-batfish-target [data-dd-slot].dd-hover {
    border-color: var(--line--info) !important;
    background: rgba(216, 247, 255, 0.98) !important;
    outline: none;
  }

  .m4-batfish-target [data-dd-slot].dd-filled {
    border-color: var(--line--success) !important;
    background: rgba(215, 245, 233, 0.98) !important;
  }

  /*
        Mission 2 stage 4: labels the diagram built up by the previous
        item-match stage. The diagram itself is static (a snapshot copied in
        by syncDiagramLabelBoard() in lesson5.js), with its own small SVG of
        dashed leader lines on top running from each slot to the diagram part
        it labels - same drop-zone-beside-a-line idea as the batfish stage,
        just with drawn lines instead of lines baked into a reference image.
      */
  .diagram-label-board {
    position: relative;
    width: 100%;
    max-height: 420px;
    margin: 0 auto;
    aspect-ratio: 480 / 440;
    border: var(--border-width--lg) solid var(--mission-border);
    border-radius: var(--radius--md);
    overflow: hidden;
    background: white;
    box-shadow: 0 var(--shadow--size--sm) 0 var(--mission-shadow);
    container-type: inline-size;
  }

  .diagram-label-diagram {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 0;
    display: block;
    /* leave room on the right for the slots and leader lines: the
       diagram shrinks slightly with the board so the lines stay long enough */
    width: calc(100% - clamp(110px, 26cqw, 220px));
    height: 100%;
    color: var(--text);
  }

  .diagram-label-lines {
    position: absolute;
    inset: 0;
    z-index: 1;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }

  .diagram-label-lines line {
    stroke: var(--line);
    stroke-width: 0.5;
    opacity: 0.5;
  }

  .diagram-label-board [data-dd-slot] {
    --dd-w: 15%;
    --dd-h: 10%;

    position: absolute !important;
    left: var(--dd-x) !important;
    top: var(--dd-y) !important;
    z-index: 2;
    width: var(--dd-w) !important;
    height: var(--dd-h) !important;
    min-width: 0 !important;
    min-height: 40px !important;
    transform: translate(-50%, -50%) !important;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--space--xs) !important;
    border: var(--border-width--lg) solid var(--mission-border) !important;
    border-radius: var(--radius--pill) !important;
    background: rgba(255, 255, 255, 0.92) !important;
    box-shadow: 0 var(--shadow--size--sm) 0 rgba(48, 51, 47, 0.12) !important;
    transition:
      background 0.15s ease,
      border-color 0.15s ease,
      box-shadow 0.15s ease !important;
  }

  .diagram-label-board [data-dd-slot]:hover,
  .diagram-label-board [data-dd-slot]:focus-visible,
  .diagram-label-board [data-dd-slot].dd-hover {
    border-color: var(--line--info) !important;
    background: rgba(216, 247, 255, 0.98) !important;
    box-shadow: 0 0 0 4px rgba(57, 211, 255, 0.35) !important;
    outline: none;
  }

  .diagram-label-board [data-dd-slot].dd-filled {
    border-color: var(--mission-border) !important;
    background: rgba(255, 255, 255, 0.92) !important;
    box-shadow: 0 var(--shadow--size--sm) 0 rgba(48, 51, 47, 0.18) !important;
  }

  .diagram-label-tray {
    margin-top: var(--margin--lg);
  }

  /* Shared label tray + draggable label tokens (Mission 2 + Mission 4) */
  .label-tray {
    position: relative;
    align-items: center;
    gap: var(--space--md) var(--space--lg);
    min-height: 84px;
    margin-top: var(--margin--lg);
    padding: var(--padding--xl) var(--padding--lg) var(--padding--lg);
    border: var(--border-width--lg) solid var(--mission-border);
    border-radius: var(--radius--md);
    background: #12304a;
    box-shadow: 0 var(--shadow--size--sm) 0 var(--mission-shadow);
  }

  .label-tray::before {
    content: "LABELS";
    position: absolute;
    top: 9px;
    left: 14px;
    font-family: "Press Start 2P", "Courier New", monospace;
    font-size: var(--font-size--xs);
    letter-spacing: var(--letter-spacing--sm);
    color: var(--text--on-accent);
    text-shadow: 0 2px 0 rgba(0, 0, 0, 0.35);
    pointer-events: none;
  }

  .label-token {
    --background-colour: var(--mint);

    min-width: 110px;
    width: max-content;
    height: fit-content;
    padding: var(--padding--sm) var(--padding--xl);
    white-space: nowrap;
    border: none !important;
    border-radius: var(--radius--lg) !important;
    background:
      linear-gradient(
        180deg,
        rgba(255, 255, 255, 0.35) 0%,
        rgba(255, 255, 255, 0) 45%,
        rgba(0, 0, 0, 0.15) 100%
      ),
      color-mix(in srgb, var(--background-colour) 70%, transparent) !important;
    color: var(--text--on-accent);
    box-shadow:
      0 4px 0 color-mix(in srgb, var(--background-colour) 55%, black 45%),
      inset 0 1px 0 rgba(255, 255, 255, 0.5),
      inset 0 -4px 6px rgba(0, 0, 0, 0.18) !important;
    font-size: var(--font-size--base);
    font-weight: var(--font-weight--bold);
    text-align: center;
    line-height: 1.1;
    text-shadow: 0 1px 1px rgba(0, 0, 0, 0.25);
    cursor: grab;
  }

  .label-token:hover:not(.dd-placed) {
    background:
      linear-gradient(
        180deg,
        rgba(255, 255, 255, 0.45) 0%,
        rgba(255, 255, 255, 0) 45%,
        rgba(0, 0, 0, 0.12) 100%
      ),
      var(--background-colour) !important;
    animation: glow-pulse 1.8s ease-in-out infinite;
  }

  .label-token.dd-selected {
    outline: 3px solid white;
    outline-offset: 2px;
  }

  /* once dropped, the token fills its slot */
  .diagram-label-board [data-dd-slot] .label-token,
  .m4-batfish-target [data-dd-slot] .label-token {
    width: 100%;
    min-width: 0;
    height: 100%;
    box-sizing: border-box;
    padding: var(--space--xs) var(--padding--sm);
    display: grid;
    place-items: center;
    font-size: var(--font-size--sm);
    line-height: 1.05;
    white-space: nowrap;
    background: none !important;
    box-shadow: none !important;
    text-shadow: none;
    color: var(--text);
    animation: none !important;
  }

  .frogfish-labelling-grid {
    margin-top: var(--margin--lg);
  }

  .frogfish-image-stage {
    position: relative;
    width: 100%;
    aspect-ratio: 4 / 3;
    overflow: hidden;
    border: var(--border-width--lg) solid var(--mission-border);
    border-radius: var(--radius--md);
    background: #fbfbf8;
    box-shadow: 0 var(--shadow--size--sm) 0 var(--mission-shadow);
  }

  .frogfish-image-stage > img {
    position: absolute;
    inset: 0;
    z-index: 2;
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
    background: white;
  }

  /*
        Independent labelling: the image supplies the leader lines,
        while these HTML text fields sit at the line ends. Students
        must supply the terminology themselves rather than choosing
        from a word bank.
      */
  .frogfish-label-entry {
    position: absolute;
    left: var(--frog-left);
    top: var(--frog-top);
    z-index: 3;
    width: var(--frog-width, 20%);
    min-width: 118px;

    /* --frog-top now represents the centre of the label */
    transform: translateY(-50%);
  }

  .frogfish-label-entry input {
    box-sizing: border-box;
    width: 100%;
    min-height: 46px;
    padding: var(--padding--sm) var(--padding--md);
    border: var(--border-width--md) dashed rgba(10, 174, 217, 0.72);
    border-radius: var(--radius--sm);
    background: rgba(255, 255, 255, 0.96);
    color: var(--text);
    box-shadow: 0 var(--shadow--size--sm) 0 rgba(48, 51, 47, 0.12);
    font: inherit;
    font-size: clamp(0.66rem, 1.15vw, 0.88rem);
    font-weight: var(--font-weight--extrabold);
    text-align: center;
  }

  .frogfish-label-entry input::placeholder {
    color: rgba(48, 51, 47, 0.52);
    font-weight: var(--font-weight--bold);
  }

  .frogfish-label-entry input:hover,
  .frogfish-label-entry input:focus {
    border-color: var(--line--info);
    border-style: solid;
    outline: 4px solid rgba(10, 174, 217, 0.14);
  }

  /* A saved label (InputResponseActivity .ir-answer) replaces the input. Students use the X button to clear it. */
  .frogfish-label-entry .ir-answer {
    position: relative;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    /* justify-content: center; */
    width: 100%;
    min-height: 46px;
    padding: var(--padding--sm) 36px var(--padding--sm) var(--padding--md);
    border: var(--border-width--md) solid var(--line--info);
    border-radius: var(--radius--sm);
    background: rgba(255, 255, 255, 0.98);
    color: var(--text);
    box-shadow: 0 var(--shadow--size--sm) 0 rgba(48, 51, 47, 0.12);
    font-size: clamp(0.66rem, 1.15vw, 0.88rem);
    font-weight: var(--font-weight--extrabold);
    text-align: center;
    overflow-wrap: anywhere;
  }

  .frogfish-label-entry .delete-answer {
    position: absolute;
    right: 6px;
    top: 50%;
    width: 27px;
    height: 27px;
    translate: 0 -50%;
    border: var(--border--md);
    color: var(--text);
  }

  /* the lure label is given; it looks like a saved label without the X */
  .frogfish-label-entry .frogfish-given-label {
    padding-right: var(--padding--md);
    border-color: var(--line--success);
    background: var(--bg--success);
  }

  /* the example: plain labels at the ends of the same lines */
  .frogfish-example-stage {
    margin: 0 auto;
    border-color: var(--line);
  }

  .frogfish-example-label {
    box-sizing: border-box;
    padding: var(--padding--sm) var(--padding--md);
    border: var(--border--md);
    border-radius: var(--radius--sm);
    background: white;
    color: var(--text);
    font-size: clamp(0.7rem, 1.4vw, 1rem);
    font-weight: var(--font-weight--extrabold);
    text-align: center;
  }

  .drawing-choice-grid .choice-card p {
    text-align: center;
    font-weight: var(--font-weight--bold);
  }

  .species-choice-grid .choice-card.media-choice .choice-image {
    height: 150px;
    object-fit: contain;
  }

  /* Frogfish example modal shown after CHECK. */
  .frogfish-example-modal {
    position: fixed;
    inset: 0;
    z-index: 9999;
    display: none;
    place-items: center;
    padding: var(--padding--xl);
    background: rgba(3, 16, 30, 0.78);
  }

  .frogfish-example-modal .frogfish-example-content {
    width: min(900px, 94vw);
    max-height: 90vh;
    overflow: auto;
    padding: var(--padding--xl);
    border: var(--border-width--lg) solid var(--exp-cyan);
    border-radius: var(--radius--md);
    background: var(--exp-navy);
    color: var(--exp-white);
    box-shadow: var(--exp-shadow);
  }

  .frogfish-example-header {
    display: flex;
    align-items: start;
    justify-content: space-between;
    gap: var(--space--lg);
    margin-bottom: var(--margin--lg);
  }

  .frogfish-example-header h2 {
    margin: 0;
    color: var(--text--on-accent);
    font-family: "Oxanium", sans-serif;
  }

  .frogfish-example-header p {
    margin: var(--space--xs) 0 0;
    color: var(--exp-muted);
    line-height: 1.5;
  }

  .frogfish-example-close {
    flex: 0 0 auto;
    width: 42px;
    height: 42px;
    border: var(--border-width--md) solid var(--exp-cyan);
    border-radius: var(--radius--round);
    background: var(--exp-panel);
    color: var(--text--on-accent);
    font-size: var(--font-size--xl);
    font-weight: var(--font-weight--black);
    cursor: pointer;
  }

  .frogfish-example-image {
    display: block;
    width: 100%;
    max-height: 62vh;
    object-fit: contain;
    border: var(--border--lg);
    border-radius: var(--radius--md);
    background: white;
  }

  .frogfish-example-actions {
    display: flex;
    justify-content: flex-end;
    margin-top: var(--margin--lg);
  }

  @media (max-width: 800px) {
    .frogfish-label-entry {
      min-width: 92px;
    }
    .frogfish-label-entry input,
    .frogfish-label-entry .ir-answer {
      min-height: 38px;
      padding: var(--padding--sm);
      font-size: clamp(0.52rem, 1.8vw, 0.72rem);
      border-radius: var(--radius--sm);
    }
  }

  /* Focused Lesson 7 refinement: keep references readable without making
     one photo dominate the learning activity. */
  [data-stage-id="m2-rust-experiment"] .media-card,
  [data-stage-id="m2-rust-results"] .media-card {
    max-width: 540px;
    margin-left: auto;
    margin-right: auto;
  }

  .m4-camera-footage {
    width: min(560px, 100%);
    margin: var(--margin--lg) auto;
  }

  .m4-fish-preview {
    width: min(460px, 100%);
  }
  .m4-fish-preview img {
    max-height: 290px;
  }

  .rov-replay-button {
    position: absolute;
    right: 12px;
    bottom: 12px;
    z-index: 2;
    min-width: 0;
    padding: var(--padding--sm) var(--padding--md);
    font-size: var(--font-size--xs);
  }

  .shallow-waters-start .choice-card {
    text-align: center;
    border-color: var(--line--info);
    animation: shallow-water-invite 2.1s ease-in-out infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    .shallow-waters-start .choice-card {
      animation: none;
    }
  }

  .depth-journey {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: var(--space--md);
    width: fit-content;
    max-width: 100%;
    margin: 0 auto var(--margin--sm);
    padding: var(--padding--sm) var(--padding--md);
    border: var(--border-width--md) solid var(--mission-border);
    border-radius: var(--radius--sm);
    background: var(--mission-bg-alt);
    color: var(--mission-text);
    font-size: var(--font-size--sm);
    font-weight: var(--font-weight--extrabold);
  }

  /* END OF POKEDEX ELEMENTS */
}

@keyframes shallow-water-invite {
  0%,
  100% {
    box-shadow: 0 var(--shadow--size--sm) 0 var(--mission-shadow);
  }
  50% {
    box-shadow:
      0 0 0 7px rgba(57, 211, 255, 0.18),
      0 var(--shadow--size--sm) 0 var(--mission-shadow);
  }
}

/* Glow from the periscope of the submarine in the banner */
@keyframes periscope-glow {
  0%,
  100% {
    opacity: 0.9;
    transform: translate(-50%, -50%) scale(0.97);
  }
  50% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .periscope-glow {
    animation: none;
  }
}

@keyframes border-pulse {
  0%,
  100% {
    box-shadow:
      0 4px 0 color-mix(in srgb, var(--mission-border) 55%, black 45%),
      inset 0 1px 0 rgba(255, 255, 255, 0.5),
      inset 0 -4px 6px rgba(0, 0, 0, 0.18),
      0 0 6px 1px color-mix(in srgb, var(--mission-border) 60%, transparent);
  }
  50% {
    box-shadow:
      0 4px 0 color-mix(in srgb, var(--mission-border) 55%, black 45%),
      inset 0 1px 0 rgba(255, 255, 255, 0.5),
      inset 0 -4px 6px rgba(0, 0, 0, 0.18),
      0 0 8px 3px color-mix(in srgb, var(--mission-border) 75%, transparent);
  }
}

@keyframes glow-pulse {
  0%,
  100% {
    box-shadow:
      0 4px 0
        color-mix(
          in srgb,
          var(--background-colour, var(--exp-cyan)) 55%,
          black 45%
        ),
      inset 0 1px 0 rgba(255, 255, 255, 0.5),
      inset 0 -4px 6px rgba(0, 0, 0, 0.18),
      0 0 6px 1px
        color-mix(
          in srgb,
          var(--background-colour, var(--exp-cyan)) 60%,
          transparent
        );
  }
  50% {
    box-shadow:
      0 4px 0
        color-mix(
          in srgb,
          var(--background-colour, var(--exp-cyan)) 55%,
          black 45%
        ),
      inset 0 1px 0 rgba(255, 255, 255, 0.5),
      inset 0 -4px 6px rgba(0, 0, 0, 0.18),
      0 0 20px 7px
        color-mix(
          in srgb,
          var(--background-colour, var(--exp-cyan)) 75%,
          transparent
        );
  }
}

@keyframes terminal-pulse {
  0% {
    background: white;
    box-shadow: 0 0 10px 2px rgba(216, 247, 255, 0.7);
  }
  100% {
    background: #dfe7ea;
    box-shadow: none;
  }
}

@keyframes item-match-wobble {
  0%,
  100% {
    rotate: 0deg;
  }
  25% {
    rotate: -3deg;
  }
  75% {
    rotate: 3deg;
  }
}

@keyframes sonar-sweep {
  to {
    transform: rotate(360deg);
  }
}

@keyframes sonar-contact-pulse {
  0%,
  100% {
    transform: scale(0.72);
    opacity: 0.58;
  }
  50% {
    transform: scale(1.18);
    opacity: 1;
  }
}

@keyframes sonar-ring-pulse {
  0% {
    transform: scale(0.45);
    opacity: 0.8;
  }
  100% {
    transform: scale(1.55);
    opacity: 0;
  }
}

@keyframes sonar-contact-hit {
  0% {
    opacity: 0;
    transform: scale(0.7);
  }

  2% {
    opacity: 1;
    transform: scale(1.25);
  }

  11% {
    opacity: 1;
    transform: scale(1);
  }

  22% {
    opacity: 0;
    transform: scale(0.8);
  }

  100% {
    opacity: 0;
    transform: scale(0.7);
  }
}

@keyframes sonar-ring-hit {
  0% {
    opacity: 0;
    transform: scale(0.4);
  }

  2% {
    opacity: 0.9;
    transform: scale(0.45);
  }

  20% {
    opacity: 0;
    transform: scale(1.6);
  }

  100% {
    opacity: 0;
    transform: scale(1.6);
  }
}

@keyframes mission5-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes creature-feed-in {
  from {
    opacity: 0;
    transform: scale(0.94);
    filter: blur(8px);
  }
  to {
    opacity: 1;
    transform: scale(1);
    filter: blur(0);
  }
}

@keyframes creature-swim-away {
  from {
    transform: translateX(0);
    opacity: 1;
  }
  to {
    transform: translateX(-125%);
    opacity: 0;
  }
}

@keyframes failure-scan {
  to {
    translate: 105% 0;
  }
}

@keyframes glitch-a {
  0%,
  85%,
  100% {
    opacity: 0;
  }
  3% {
    opacity: 0.9;
    clip-path: inset(38% 0 42% 0);
    transform: translateX(-16px);
  }
  30% {
    opacity: 0.7;
    clip-path: inset(0);
    transform: translateX(-10px);
  }
  60% {
    opacity: 0.7;
    clip-path: inset(0);
    transform: translateX(4px);
  }
}

@keyframes glitch-b {
  0%,
  4%,
  88%,
  100% {
    opacity: 0;
  }
  5% {
    opacity: 0.7;
    clip-path: inset(0);
    transform: translateX(10px);
  }
  38% {
    opacity: 0.9;
    clip-path: inset(52% 0 30% 0);
    transform: translateX(16px);
  }
  68% {
    opacity: 0.7;
    clip-path: inset(0);
    transform: translateX(-4px);
  }
}
</style>
