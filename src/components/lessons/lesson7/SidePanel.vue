<script setup>
/*
  A console side panel (the mission log on the left, the checklist on the
  right). On wide screens it is an ordinary panel in its grid cell. On narrow
  screens it becomes a drawer that slides in from its side over the console,
  with a dimmed backdrop behind it.

    <SidePanel
      id="mission-drawer"
      v-model:open="missionsOpen"
      side="left"
      label="Mission log"
      :narrow="narrow"
      drawer-class="mission-nav"
      close-on=".mission-button, .substage-button"
    >
      <template #heading>Mission log</template>
      ...panel content...
      <template #footer>...stays in the grid on narrow screens...</template>
    </SidePanel>

  id:          the drawer's id; the button that opens it should have
               aria-controls="<id>" (taps on it don't count as "outside")
  open:        v-model:open; only used on narrow screens
  side:        "left" or "right": the edge the drawer slides in from
  narrow:      true below the breakpoint, where the panel is a drawer
  drawerClass: class(es) for the drawer element itself
  closeOn:     selector; clicking a matching (enabled) element inside the
               drawer closes it, e.g. picking a mission

  On narrow screens the panel closes on Escape, on a tap on the backdrop and
  on a tap anywhere else outside the drawer.

  The root is display: contents on narrow screens, so the drawer, backdrop
  and footer all sit straight in the parent grid. The parent should be
  position: relative: the drawer and backdrop cover it.
*/
import { onBeforeUnmount, watch } from "vue";

const props = defineProps({
  id: { type: String, required: true },
  label: { type: String, default: "Side panel" },
  open: { type: Boolean, default: false },
  side: {
    type: String,
    default: "left",
    validator: (value) => ["left", "right"].includes(value),
  },
  narrow: { type: Boolean, default: false },
  drawerClass: { type: [String, Array, Object], default: "" },
  closeOn: { type: String, default: "" },
});

const emit = defineEmits(["update:open"]);

const close = () => emit("update:open", false);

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
  () => props.narrow && props.open,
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
          <span aria-hidden="true">{{
            side === "left" ? "◀" : "▶"
          }}</span>
        </button>
      </h2>
      <slot />
    </aside>

    <slot name="footer" />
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
  border: 3px solid var(--exp-cyan);
  border-radius: 22px;
  box-shadow: var(--exp-shadow);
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
  border-radius: 22px;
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
  border: 2px solid var(--exp-cyan);
  border-radius: 50%;
  background: transparent;
  color: white;
  font-size: 0.8rem;
  cursor: pointer;
}

.side-panel-close:hover {
  background: color-mix(in srgb, var(--exp-cyan) 25%, transparent);
}

@media (prefers-reduced-motion: reduce) {
  .side-panel.narrow > .side-panel-drawer,
  .side-panel.narrow > .side-panel-drawer.open,
  .side-panel-backdrop {
    transition: none;
  }
}
</style>
