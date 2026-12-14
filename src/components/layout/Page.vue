<script setup>
import {
  computed,
  provide,
  reactive,
  ref,
  nextTick,
  watch,
  watchEffect,
  onMounted,
  onUnmounted,
} from "vue";
import Button from "@/components/ui/Button.vue";
import Modal from "@/components/ui/Modal.vue";
import { useHomeStore } from "@/stores/home.js";

const props = defineProps({
  lessonId: { type: String, required: true },
  title: { type: String, required: true },
  sections: { type: Array, required: true },
  glossary: { type: Object, default: null },
  // show every section from the start instead of unlocking them one by one
  showAll: { type: Boolean, default: false },
});

// Support both { key, id, title } and { name, label } configurations.
const sections = computed(() =>
  props.sections.map((s, index) => {
    const section = typeof s === "string" ? { id: s } : s;
    return {
      ...section,
      id: section.id || section.name || section.key || String(index),
      name: section.key || section.name || section.id || String(index),
      label:
        section.label ||
        section.title ||
        section.id ||
        section.name ||
        section.key ||
        String(index),
    };
  }),
);

const emit = defineEmits(["restore"]);

/*
  Saving / restoring progress

  The whole lesson is stored under one localStorage key:
    { page: { unlockedIndex, showEverything, completed },
      sections: { [sectionId]: { activities: { [activityKey]: {...} } } } }

  Saving flows up:   Activity -> section.save() -> page.saveSection()
  Restoring flows down: Page loads the data here, each Section asks for its
  slice when it's created, and each Activity asks its Section. Every level
  emits @restore with the data it got back.
*/
const storageKey = `prim7:${props.lessonId}`;

function load() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) ?? {};
  } catch (error) {
    console.warn("Could not restore lesson progress:", error);
    return {};
  }
}

const saved = load();
const savedSections = { ...saved.sections };

const progress = reactive({
  unlockedIndex: 0,
  showEverything: false,
  completed: [],
  scrollY: 0,
  ...saved.page,
});

// Only record the position once scrolling stops, so we don't write to localStorage on every scroll event.
let scrollTimer = null;
function rememberScroll() {
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(
    () => (progress.scrollY = Math.round(window.scrollY)),
    300,
  );
}

function restoreScroll() {
  window.scrollTo({ top: progress.scrollY });
}

function jumpToSaved() {
  window.scrollTo({ top: progress.scrollY, behavior: "instant" });
}

// After moving here from another page (no page load), images above the saved
// position may still be loading, so the page can be too short to reach it yet:
// try again as each one arrives, for a few seconds or until the user scrolls.
let stopRestoring = () => {};
function restoreAfterNavigation() {
  jumpToSaved();
  const reached = () => Math.abs(window.scrollY - progress.scrollY) <= 1;
  if (reached()) return;
  const retry = () => {
    jumpToSaved();
    if (reached()) stopRestoring();
  };
  const timer = setTimeout(() => stopRestoring(), 3000);
  const userEvents = ["wheel", "touchstart", "keydown", "pointerdown"];
  stopRestoring = () => {
    clearTimeout(timer);
    document.removeEventListener("load", retry, true);
    userEvents.forEach((e) => window.removeEventListener(e, stopRestoring));
    stopRestoring = () => {};
  };
  document.addEventListener("load", retry, true); // image load events don't bubble
  userEvents.forEach((e) =>
    window.addEventListener(e, stopRestoring, { once: true, passive: true }),
  );
}

async function scrollProgressOnMounted() {
  history.scrollRestoration = "manual"; // stop the browser's own restore from fighting ours
  await nextTick();
  if (document.readyState === "complete") {
    // arrived from another page: wait a frame so the router's scroll to the top comes first
    requestAnimationFrame(restoreAfterNavigation);
  } else {
    // fresh page load: wait for images, otherwise the page is too short to scroll that far yet
    window.addEventListener("load", restoreScroll, { once: true });
  }
  window.addEventListener("scroll", rememberScroll, { passive: true });
}

if (saved.page || saved.sections) emit("restore", saved);

// Several saves in one tick (e.g. a reset) are written once.
let writeQueued = false;
function save() {
  if (writeQueued) return;
  writeQueued = true;
  queueMicrotask(() => {
    writeQueued = false;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ page: progress, sections: savedSections }),
      );
    } catch (error) {
      console.warn("Could not save lesson progress:", error);
    }
  });
}

function saveSection(sectionId, state) {
  savedSections[sectionId] = state;
  save();
}

function restoreSection(sectionId) {
  return savedSections[sectionId];
}

watch(progress, save, { deep: true });

// Tell the home store when every section of this lesson is finished (or no longer is, after a reset).
const home = useHomeStore();
const lessonComplete = computed(
  () =>
    sections.value.length > 0 &&
    sections.value.every((s) => progress.completed.includes(s.id)),
);
watch(lessonComplete, (done) => home.setLessonComplete(props.lessonId, done), {
  immediate: true,
});

const mountedSections = new Map();
const modalRef = ref(null);
let teacherClicks = 0;
let teacherTimer = null;

function indexOfSection(name) {
  return sections.value.findIndex((s) => s.id === name || s.name === name);
}

function isLocked(name) {
  const i = indexOfSection(name);
  if (i < 0) return true;
  if (props.showAll || progress.showEverything) return false;
  return i > progress.unlockedIndex;
}

function isCompleted(name) {
  const i = indexOfSection(name);
  return i >= 0 && progress.completed.includes(sections.value[i].id);
}

function isLast(name) {
  return indexOfSection(name) === sections.value.length - 1;
}
function registerSection(name, controller) {
  mountedSections.set(name, controller);
}
function unregisterSection(name) {
  mountedSections.delete(name);
}
function getController(name) {
  const s = sections.value[indexOfSection(name)];
  return s && (mountedSections.get(s.id) || mountedSections.get(s.name));
}

function completeSection(name) {
  const i = indexOfSection(name);
  if (i < 0 || isLocked(name)) return;

  const id = sections.value[i].id;

  if (!progress.completed.includes(id)) {
    progress.completed.push(id);
  }

  progress.unlockedIndex = Math.max(
    progress.unlockedIndex,
    Math.min(i + 1, sections.value.length - 1),
  );

  scrollToSection(sections.value[i + 1]?.id);
}

async function scrollToSection(name) {
  if (!name) return;
  await nextTick();
  getController(name)?.scrollTo();
}

function teacherJump(name) {
  const i = indexOfSection(name);
  if (i < 0) return;

  progress.unlockedIndex = Math.max(progress.unlockedIndex, i);

  scrollToSection(name);
}

function teacherShowAll() {
  progress.showEverything = true;
}

async function teacherResetView() {
  // Clear saved progress for this lesson
  for (const id of Object.keys(savedSections)) delete savedSections[id];

  progress.completed = [];
  progress.showEverything = false;
  progress.unlockedIndex = 0;

  for (const controller of mountedSections.values()) {
    controller.reset();
  }

  await nextTick();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function handleTeacherClick(event) {
  // Works with the existing id="teacherTrigger" without querying the DOM.
  // Alternatively bind @click="..." directly to a teacher trigger in a lesson view.
  if (!event.composedPath().some((node) => node?.id === "teacherTrigger"))
    return;
  teacherClicks++;
  clearTimeout(teacherTimer);
  if (teacherClicks >= 5) {
    teacherClicks = 0;
    modalRef.value?.open("teacher", {}, event.target);
  } else {
    teacherTimer = setTimeout(() => {
      teacherClicks = 0;
    }, 1800);
  }
}
function openTeacherMenu(trigger) {
  modalRef.value?.open("teacher", {}, trigger);
}
provide("lessonPage", {
  sections,
  isLocked,
  isCompleted,
  isLast,
  registerSection,
  unregisterSection,
  completeSection,
  teacherJump,
  teacherShowAll,
  teacherResetView,
  saveSection,
  restoreSection,
});
// Leave this small config provider for existing sections during the migration.
provide("pageSections", props.sections);
watchEffect(() => {
  if (typeof document !== "undefined") document.title = props.title;
});
onMounted(() => {
  scrollProgressOnMounted();
  document.addEventListener("click", handleTeacherClick, true);
});
onUnmounted(() => {
  clearTimeout(teacherTimer);
  clearTimeout(scrollTimer);
  document.removeEventListener("click", handleTeacherClick, true);
  window.removeEventListener("scroll", rememberScroll);
  window.removeEventListener("load", restoreScroll);
  stopRestoring();
});
defineExpose({
  teacherJump,
  teacherShowAll,
  teacherResetView,
  openTeacherMenu,
});
</script>

<template>
  <Modal ref="modalRef" :label="title" :glossary="glossary" />
  <main class="page">
    <slot name="lesson-intro" />
    <div class="page-sections">
      <slot name="sections" />
    </div>
    <div class="return-to-top">
      <Button class="return-to-top-button" href="#" symbol="↑">
        Return to Top
      </Button>
    </div>
  </main>
</template>

<style scoped>
.page-sections {
  display: contents;
}
.page {
  width: min(var(--page--base), 94%);
  margin: 0 auto;
  padding: var(--padding--xl) 0 var(--padding--xl);
}
.page :deep(.section:nth-child(2n) .section-title) {
  background: var(--bg--success--strong);
}
.page :deep(.section:nth-child(3n) .section-title) {
  background: var(--bg--info--strong);
}
.page :deep(.section:nth-child(4n) .section-title) {
  background: var(--bg--danger--strong);
}
.page :deep(.section:nth-child(5n) .section-title) {
  background: var(--bg--accent--alt);
}
.return-to-top {
  display: grid;
  place-items: center;
}
.return-to-top-button {
  display: inline-block;
  width: 15rem;
  text-decoration: none;
  text-align: center;
  --color: var(--text);
  --background: var(--paper);
  --background-hover: var(--green--soft);
}
</style>
