<script setup>
import {
  computed,
  inject,
  onMounted,
  onUnmounted,
  provide,
  reactive,
  ref,
  watch,
} from "vue";
import Button from "@/components/ui/Button.vue";
import Card from "../ui/Card.vue";
import Pill from "../ui/Pill.vue";
import Callout from "../ui/Callout.vue";

const props = defineProps({
  name: { type: String, default: "" },
  id: { type: String, default: "" },
  title: { type: String, default: "" },
  last: { type: Boolean, default: false },
  showCompleteNote: { type: Boolean, default: true },
});
const emit = defineEmits(["complete", "unlock", "restore"]);
const page = inject("lessonPage", null);
const legacySections = inject("pageSections", []);
const index = computed(() =>
  legacySections.findIndex(
    (s) => (s.key || s.name || s.id) === props.name || s.id === props.id,
  ),
);
const config = computed(() => legacySections[index.value] || {});
const sectionId = computed(() => props.id || config.value.id || props.name);
const sectionTitle = computed(() => props.title || config.value.title || "");
const sectionLast = computed(
  () =>
    props.last || config.value.last || page?.isLast(sectionId.value) || false,
);
const locked = computed(() =>
  page ? page.isLocked(sectionId.value) : props.locked,
);
const completed = computed(() =>
  page ? page.isCompleted(sectionId.value) : false,
);
const activities = reactive(new Set());
const element = ref(null);

// Saved state for this section: { activities: { [activityKey]: {...} } }.
// Restored from the page when the section is created.
const savedState = page?.restoreSection(sectionId.value);
const state = { activities: { ...savedState?.activities } };
if (savedState) emit("restore", savedState);

let activityCount = 0;

provide("section", {
  // Returns the activity's key and its saved data (if any) so it can restore.
  register(activity, name) {
    activities.add(activity);
    const key = name || `activity-${activityCount++}`;
    return { key, saved: state.activities[key] };
  },
  unregister(activity) {
    activities.delete(activity);
  },
  save(key, data) {
    state.activities[key] = data;
    page?.saveSection(sectionId.value, state);
  },
});

const complete = computed(() => {
  if (activities.size === 0) return true;

  return [...activities].every((activity) => activity.isComplete());
});

const showNext = computed(
  () =>
    !sectionLast.value && !locked.value && !completed.value && complete.value,
);

function reset() {
  state.activities = {};
  for (const a of activities) a.reset();
}
function next() {
  if (!showNext.value) return;
  page?.completeSection(sectionId.value);
}
// The last section has no Next button, so it counts as completed as soon as
// its activities are done. That is what marks the whole lesson complete.
// Checked after mount so the activities have registered and restored first.
function completeIfLast() {
  if (sectionLast.value && !locked.value && !completed.value && complete.value)
    page?.completeSection(sectionId.value);
}
onMounted(completeIfLast);
watch([complete, locked], completeIfLast);
function scrollTo() {
  // element is the <Card> component, so scroll its root element
  element.value?.$el?.scrollIntoView({ behavior: "smooth", block: "start" });
}
page?.registerSection(sectionId.value, { reset, scrollTo });
onUnmounted(() => page?.unregisterSection(sectionId.value));
watch(complete, (value) => {
  if (value) emit("complete");
});
watch(locked, (value, previous) => {
  if (previous && !value) emit("unlock");
});
defineExpose({ locked, completed, complete, reset, next, scrollTo });
</script>

<template>
  <Card
    ref="element"
    tag="section"
    class="section pdf-page-break"
    :id="sectionId"
    :class="{ locked, completed }"
  >
    <Pill
      v-if="sectionTitle"
      tag="h2"
      class="section-title"
      :background="{ color: 'bg--highlight--strong' }"
      :text="{ color: 'text' }"
      :border="{ radius: 'sm' }"
      margin="0 0 xl"
    >
      <slot name="title">{{ sectionTitle }}</slot>
    </Pill>
    <slot />
    <template v-if="!sectionLast">
      <Button v-if="showNext" class="next-button" @click="next">Next</Button>

      <Callout
        v-if="completed && showCompleteNote"
        tag="p"
        class="completed-note"
        :background="{ color: 'bg--success' }"
        :shadow="{ size: 'none' }"
        padding="sm md"
        margin="0"
      >
        Completed — next activity unlocked.
      </Callout>
    </template>
  </Card>
</template>

<style scoped>
/* ---------- Main lesson sections ---------- */
/* A section the student hasn't reached yet. !important so no page rule that
   sets a section's display (e.g. display: grid) can show it early. */
.section.locked {
  display: none !important;
}

.next-button {
  --ui-padding: var(--padding--md) var(--padding--lg);
  --ui-bg: var(--bg--danger--strong);
  --button-bg-hover: var(--bg--accent--strong);
  --button-bg-active: var(--bg--accent--strong);
  --button-border-color-active: var(--line);

  margin-top: var(--margin--xl);
  width: fit-content;
  font-size: var(--font-size--base);
}

.next-button::after {
  content: "→";
  display: inline-block;
  transition: transform 0.2s ease;
}

.next-button:hover::after {
  transform: translateX(4px);
}

/* ---------- Completion message ---------- */

.completed-note {
  display: none;

  width: fit-content;

  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
}

.section.completed .completed-note {
  display: block;
}

/* ---------- Smaller screens ---------- */
/* Tablet / mobile rules for this component go here, last in the block (see src/styles/base.css). */
@media (max-width: 800px) {
  .section {
    padding: var(--padding--lg);
    border-radius: var(--radius--md);
  }
}
</style>
