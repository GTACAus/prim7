<script setup>
/*
  HIGHLIGHT TEXT
  "Highlight the information you think is most important": a passage split
  into phrases; clicking (or Enter / Space on) a phrase highlights it, and
  clicking again removes the highlight.

    <HighlightText name="nervous-system-highlight" :blocks="blocks" :required="2" />

  blocks: the passage, one entry per paragraph / list / heading:
    { tag: "p", parts: [part, part, ...] }
    { tag: "ul", items: [[part, ...], [part, ...]] }      (or "ol")
  A part is an HTML string (a phrase the student can highlight), or
    { html, done: true }   highlighted already - the worked example
    { html, plain: true }  text that can't be highlighted
  Parts are joined with a space.

  required: how many phrases the student must highlight themselves
  (default 1). The highlights are saved through <Activity :state>.
*/
import { computed, ref } from "vue";
import Activity from "./Activity.vue";

const props = defineProps({
  tag: { type: String, default: "div" },
  blocks: { type: Array, required: true },
  required: { type: Number, default: 1 },
});

const picked = ref([]); // ids of the phrases the student highlighted
const state = { picked };

// Every part gets an id from its position, e.g. "2-1-0" (block 2, item 1, part 0)
function normalise(part, id) {
  const p = typeof part === "string" ? { html: part } : part;
  return { id, html: p.html, done: !!p.done, plain: !!p.plain };
}

const passage = computed(() =>
  props.blocks.map((block, b) => ({
    tag: block.tag || "p",
    list: Array.isArray(block.items),
    rows: (block.items || [block.parts || []]).map((parts, r) =>
      parts.map((part, i) => normalise(part, `${b}-${r}-${i}`)),
    ),
  })),
);

const complete = computed(() => picked.value.length >= props.required);

function isOn(part) {
  return part.done || picked.value.includes(part.id);
}

function toggle(part) {
  if (part.done || part.plain) return;
  picked.value = picked.value.includes(part.id)
    ? picked.value.filter((id) => id !== part.id)
    : [...picked.value, part.id];
}

function onKey(event, part) {
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  toggle(part);
}

function reset() {
  picked.value = [];
}

defineExpose({ reset, complete });
</script>

<template>
  <Activity
    :tag="tag"
    class="highlight-text"
    :complete="complete"
    :state="state"
    @reset="reset"
  >
    <slot />
    <div class="highlight-passage">
      <component :is="block.tag" v-for="(block, b) in passage" :key="b">
        <template v-for="(row, r) in block.rows" :key="r">
          <component :is="block.list ? 'li' : 'span'">
            <template v-for="(part, i) in row" :key="part.id">
              <span v-if="part.plain" v-html="part.html" />
              <mark
                v-else
                class="highlight-phrase"
                :class="{ 'is-on': isOn(part), 'is-example': part.done }"
                :role="part.done ? undefined : 'button'"
                :tabindex="part.done ? undefined : 0"
                :aria-pressed="part.done ? undefined : isOn(part)"
                @click="toggle(part)"
                @keydown="onKey($event, part)"
                v-html="part.html"
              />{{ i < row.length - 1 ? " " : "" }}
            </template>
          </component>
        </template>
      </component>
    </div>
    <p class="highlight-count pdf-exclude" aria-live="polite">
      <template v-if="complete">
        ✓ Great! You highlighted {{ picked.length }}
        {{ picked.length === 1 ? "part" : "parts" }}.
      </template>
      <template v-else>
        Highlight at least {{ required }}
        {{ required === 1 ? "part" : "parts" }} of your own to continue.
      </template>
    </p>
  </Activity>
</template>

<style scoped>
.highlight-passage {
  line-height: 1.75;
}

.highlight-passage :deep(ul),
.highlight-passage :deep(ol) {
  margin: 8px 0 14px;
  padding-left: 26px;
}

.highlight-passage :deep(li) {
  margin-bottom: 6px;
}

.highlight-phrase {
  padding: 2px 1px;

  background: transparent;
  color: inherit;
  border-radius: var(--radius-small);

  cursor: pointer;
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
  transition: background 0.15s ease;
}

.highlight-phrase:hover,
.highlight-phrase:focus-visible {
  background: var(--soft-yellow);
  outline: none;
}

.highlight-phrase.is-on {
  background: var(--mint);
}

/* the worked example: highlighted, but not the student's to change */
.highlight-phrase.is-example {
  cursor: default;
  background: var(--soft-green);
  box-shadow: inset 0 -2px 0 var(--green);
}

.highlight-count {
  width: fit-content;
  margin: 12px 0 0;
  padding: 8px 12px;

  background: var(--soft-blue);
  border: 2px solid var(--line);
  border-radius: var(--radius-small);

  font-size: 0.88rem;
  font-weight: 700;
}
</style>
