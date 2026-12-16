<script setup>
/*
  A console side panel (the mission log on the left, the checklist on the
  right). On wide screens it is an ordinary panel in its grid cell. On narrow
  screens it becomes a drawer that slides in from its side over the console,
  with a dimmed backdrop behind it, and a button opens it.

    <SidePanel
      id="mission-drawer"
      side="left"
      label="Mission log"
      :narrow="narrow"
      drawer-class="mission-nav"
      close-on=".mission-button, .substage-button"
      @toggle="missionPanelOpen = $event"
    >
      <template #heading>Mission log</template>
      ...panel content...
      <template #footer="{ Toggle }">
        <section>
          <component :is="Toggle" />
          ...stays in the console grid on narrow screens...
        </section>
      </template>
    </SidePanel>

  id:          the drawer's id
  label:       the drawer's accessible name (and default heading)
  toggleLabel: text of the button that opens the drawer (default: label)
  side:        "left" or "right": the edge the drawer slides in from
  narrow:      true below the breakpoint, where the panel is a drawer
  drawerClass: class(es) for the drawer element itself
  closeOn:     selector; clicking a matching (enabled) element inside the
               drawer closes it, e.g. picking a mission

  @toggle(open): emitted whenever the drawer opens or closes, however it
               happened. MissionPanel and SciencePanel have a SidePanel as
               their only root, so a @toggle on them falls through to here.

  The drawer keeps its own open state. The button that opens it: the footer
  slot gets a Toggle component to place wherever it should go. It only
  renders on narrow screens, with an arrow pointing the way the drawer
  slides in.

  The drawer closes on its own close button, Escape, a tap on the backdrop,
  a tap anywhere else outside it (including the other drawer's button, so
  only one is open at a time), and when the screen is no longer narrow.

  The root is display: contents on narrow screens, so the drawer, backdrop
  and footer all sit straight in the parent grid. The parent should be
  position: relative: the drawer and backdrop cover it.
*/
import { defineComponent, h, onBeforeUnmount, ref, watch } from "vue";

const props = defineProps({
  id: { type: String, required: true },
  label: { type: String, default: "Side panel" },
  toggleLabel: { type: String, default: "" },
  side: {
    type: String,
    default: "left",
    validator: (value) => ["left", "right"].includes(value),
  },
  narrow: { type: Boolean, default: false },
  drawerClass: { type: [String, Array, Object], default: "" },
  closeOn: { type: String, default: "" },
});

const emit = defineEmits(["toggle"]);

const open = ref(false);
// tell the parent about every change, whichever way it was opened or closed
watch(open, (value) => emit("toggle", value));

const toggle = () => (open.value = !open.value);
const close = () => (open.value = false);

// the drawer only exists on narrow screens
watch(
  () => props.narrow,
  (narrow) => narrow || close(),
);

// the button that opens and closes the drawer, handed to the footer slot
const Toggle = defineComponent({
  name: "SidePanelToggle",
  setup() {
    return () => {
      if (!props.narrow) return null;
      const arrow = h(
        "span",
        { "aria-hidden": "true" },
        props.side === "left" ? "\u25B6" : "\u25C0",
      );
      const text = props.toggleLabel || props.label;
      return h(
        "button",
        {
          type: "button",
          class: "drawer-toggle",
          "aria-controls": props.id,
          "aria-expanded": open.value,
          onClick: toggle,
        },
        // the arrow on the side the drawer comes from
        props.side === "left" ? [text, arrow] : [arrow, text],
      );
    };
  },
});

function onDrawerClick(event) {
  if (!props.narrow || !props.closeOn) return;
  const target = event.target.closest(props.closeOn);
  if (target && !target.disabled) close();
}

function onDocumentClick(event) {
  const target = event.target;
  if (
    target.closest?.(`#${props.id}`) ||
    target.closest?.(`[aria-controls="${props.id}"]`)
  )
    return;
  close();
}

function onKeydown(event) {
  if (event.key === "Escape") close();
}

// only listen while the drawer is actually open
function listen(on) {
  const method = on ? "addEventListener" : "removeEventListener";
  document[method]("click", onDocumentClick, true);
  document[method]("keydown", onKeydown);
}

watch(
  () => props.narrow && open.value,
  (active) => listen(active),
  { immediate: true },
);

onBeforeUnmount(() => listen(false));
</script>

<template>
  <div
    class="side-panel console-panel"
    :class="[`side-panel--${side}`, { narrow }]"
  >
    <div
      v-if="narrow"
      class="side-panel-backdrop"
      :class="{ open }"
      aria-hidden="true"
      @click="close"
    ></div>

    <aside
      :id="id"
      class="side-panel-drawer"
      :class="[drawerClass, { open }]"
      :aria-label="label"
      :inert="narrow && !open ? true : undefined"
      @click="onDrawerClick"
    >
      <h2 class="console-heading">
        <slot name="heading">{{ label }}</slot>
        <button
          v-if="narrow"
          type="button"
          class="side-panel-close"
          :aria-label="`Close ${label.toLowerCase()}`"
          @click="close"
        >
          <span aria-hidden="true">{{ side === "left" ? "◀" : "▶" }}</span>
        </button>
      </h2>
      <slot />
    </aside>

    <slot name="footer" :Toggle="Toggle" />
  </div>
</template>

<style scoped>
/* ---------- wide: an ordinary panel ---------- */

.side-panel {
  display: flex;
  flex-direction: column;
}

.side-panel-drawer {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;
}

/* ---------- narrow: a drawer over the console ---------- */

.side-panel.narrow {
  display: contents;
}

.side-panel.narrow > .side-panel-drawer {
  position: absolute;
  top: 0;
  bottom: 0;
  z-index: 20;
  width: min(340px, 85%);
  background-color: #03101f;
  border: var(--border-width--lg) solid var(--line);
  border-radius: var(--radius--md);
  box-shadow: var(--shadow--lift);
  overflow: hidden;
  visibility: hidden;
  transition:
    transform 0.3s ease,
    visibility 0s linear 0.3s;
}

.side-panel--left.narrow > .side-panel-drawer {
  left: 0;
  transform: translateX(calc(-100% - 24px));
}

.side-panel--right.narrow > .side-panel-drawer {
  right: 0;
  transform: translateX(calc(100% + 24px));
}

.side-panel.narrow > .side-panel-drawer.open {
  transform: none;
  visibility: visible;
  transition: transform 0.3s ease;
}

.side-panel-backdrop {
  position: absolute;
  inset: 0;
  z-index: 15;
  border-radius: var(--radius--md);
  background: rgba(0, 0, 0, 0.55);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.3s ease;
}

.side-panel-backdrop.open {
  opacity: 1;
  pointer-events: auto;
}

.side-panel-close {
  display: grid;
  place-items: center;
  flex: none;
  width: 32px;
  height: 32px;
  margin-left: auto;
  padding: 0;
  border: var(--border-width--md) solid var(--line);
  border-radius: var(--radius--round);
  background: transparent;
  color: var(--text--on-accent);
  font-size: var(--font-size--sm);
  cursor: pointer;
}

.side-panel-close:hover {
  background: color-mix(in srgb, var(--bg--highlight--strong) 25%, transparent);
}

@media (prefers-reduced-motion: reduce) {
  .side-panel.narrow > .side-panel-drawer,
  .side-panel.narrow > .side-panel-drawer.open,
  .side-panel-backdrop {
    transition: none;
  }
}
</style>

<style>
/* The button that opens the drawer (SidePanelToggle above). Not scoped: it
   is a render-function component placed in the parent's footer slot, so
   this file's scoped styles don't reach it. It only renders on narrow
   screens. */
[data-page="lesson7-draft"] .drawer-toggle {
  display: inline-flex;
  align-items: center;
  gap: var(--space--sm);
  padding: var(--padding--sm) var(--padding--lg);
  border: var(--border-width--md) solid var(--line);
  border-radius: var(--radius--pill);
  background: var(--bg--overlay);
  color: var(--text--on-accent);
  font: inherit;
  font-size: var(--font-size--xs);
  font-weight: var(--font-weight--extrabold);
  letter-spacing: var(--letter-spacing--sm);
  text-transform: uppercase;
  cursor: pointer;
}

[data-page="lesson7-draft"] .drawer-toggle:hover {
  background: color-mix(in srgb, var(--bg--highlight--strong) 25%, transparent);
}
</style>
