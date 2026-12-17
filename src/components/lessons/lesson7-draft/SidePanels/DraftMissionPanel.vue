<script setup>
/*
  The mission log: every mission, the current mission's stages, the diver
  and the expedition depth meter.

    <MissionPanel
      :state="state"
      :narrow="narrow"
      @select-mission="setMission"
      @select-stage="setStage"
      @toggle="missionPanelOpen = $event"
    />

  state:  the expedition's saved state (read only here; changes go through
          the select-mission / select-stage events)
  narrow: below the breakpoint the full log is a drawer from the left (see
          SidePanel) and a small panel with just the current mission and
          SidePanel's "Mission log" button takes its place in the console grid
  @toggle(open): SidePanel's event (falls through), when the drawer opens
          or closes
*/
import { computed } from "vue";
import SidePanel from "./DraftSidePanel.vue";
import { missionConfig } from "../draftExpedition.js";
import sidePanelDiverImg from "@/assets/lesson7/side-panel-diver.png";

const props = defineProps({
  state: { type: Object, required: true },
  narrow: { type: Boolean, default: false },
});

const emit = defineEmits(["select-mission", "select-stage"]);

const mission = computed(() => missionConfig[props.state.currentMissionIndex]);

const missionAvailable = computed(
  () => props.state.started || props.state.unlockedMissionIndex > 0,
);

/* Bubbles rising from the side-panel diver's mouth: size (px), start delay
   and rise time (s), and how far each curves out to the left before it
   turns straight up (lead, px). Different timings so they never rise in step. */
const DIVER_BUBBLES = [
  { size: 7, delay: 0, duration: 3.4, lead: 20 },
  { size: 5, delay: 0.9, duration: 2.8, lead: 14 },
  { size: 9, delay: 1.7, duration: 3.9, lead: 26 },
  { size: 4, delay: 2.4, duration: 2.6, lead: 16 },
  { size: 7, delay: 3.1, duration: 3.2, lead: 22 },
  { size: 4, delay: 3.8, duration: 3.0, lead: 12 },
  { size: 2, delay: 4.5, duration: 2.5, lead: 18 },
  { size: 9, delay: 5.2, duration: 2.9, lead: 15 },
  { size: 6, delay: 5.9, duration: 3.1, lead: 20 },
];

/* Expedition depth: 0 m at the start down to MAX_DEPTH when every stage of
   every mission is done, so the diver goes a little deeper with each stage.
   completedStages is { stageId: true/false }, so count the stages it marks done. */
const MAX_DEPTH = 2000;
const ALL_STAGE_IDS = missionConfig.flatMap((m) => m.stages.map((s) => s.id));
const depthFraction = computed(
  () =>
    ALL_STAGE_IDS.filter((id) => props.state.completedStages[id]).length /
    ALL_STAGE_IDS.length,
);
const depthMetres = computed(() =>
  Math.round(depthFraction.value * MAX_DEPTH).toLocaleString("en-AU"),
);

// at the bottom the marker's label would just repeat the MAX_DEPTH label
// (compare the fraction: depthMetres is a formatted string, e.g. "1,250")
const isBelowMaxDepth = computed(() => depthFraction.value < 1);
</script>

<template>
  <SidePanel
    id="mission-drawer"
    side="left"
    label="Mission log"
    toggle-label="Mission log"
    :narrow="narrow"
    drawer-class="mission-nav"
    close-on=".mission-button, .substage-button"
  >
    <template #heading>
      <span class="light" aria-hidden="true"></span>Mission log
    </template>
    <nav class="mission-list">
      <template v-for="(m, i) in missionConfig" :key="m.id">
        <button
          type="button"
          class="mission-button"
          :class="{
            active: state.started && i === state.currentMissionIndex,
            complete: state.completedMissions[i],
          }"
          :data-theme="
            state.started && i === state.currentMissionIndex ? 'light' : null
          "
          :data-number="m.nav.number"
          :disabled="i > state.unlockedMissionIndex || !missionAvailable"
          @click="emit('select-mission', i)"
        >
          <strong>{{ m.nav.title }}</strong>
          <span>{{ m.nav.subtitle }}</span>
        </button>
        <div
          v-if="state.started && i === state.currentMissionIndex"
          class="substage-nav"
          aria-label="Current mission stages"
        >
          <p class="substage-nav-title">Current mission</p>
          <button
            v-for="(s, si) in m.stages"
            :key="s.id"
            type="button"
            class="substage-button"
            :class="{
              active: si === state.currentStageIndex,
              complete: state.completedStages[s.id],
            }"
            :disabled="si > state.unlockedStageIndices[i]"
            @click="emit('select-stage', si)"
          >
            {{ s.label }}
          </button>
        </div>
      </template>
    </nav>
    <div class="mission-nav-bottom">
      <div class="mission-nav-diver">
        <div class="diver-figure">
          <img :src="sidePanelDiverImg" alt="Diver swimming upwards" />
          <span
            v-for="(bubble, i) in DIVER_BUBBLES"
            :key="i"
            class="diver-bubble"
            aria-hidden="true"
            :style="{
              '--size': bubble.size + 'px',
              '--delay': bubble.delay + 's',
              '--duration': bubble.duration + 's',
              '--lead': bubble.lead + 'px',
            }"
          ></span>
        </div>
      </div>
      <div class="mission-nav-aside">
        <strong>Expedition depth</strong>
        <div class="depth-meter">
          <div
            class="depth-marker"
            :style="{
              '--position': depthFraction * 100 + '%',
            }"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
            >
              <polygon points="5,2 21,12 5,22" fill="currentColor" />
            </svg>
            <span v-if="isBelowMaxDepth" class="depth-value">
              {{ depthMetres }} m
            </span>
          </div>
          <div class="depth-track" aria-hidden="true">
            <div
              class="depth-fill"
              :style="{ height: depthFraction * 100 + '%' }"
            ></div>
          </div>
        </div>
        <div class="depth-scale" aria-hidden="true">
          <span class="depth-value">
            {{ MAX_DEPTH.toLocaleString("en-AU") }} m
          </span>
        </div>
      </div>
    </div>

    <template #footer="{ Toggle }">
      <!-- narrow screens: just the current mission; the full log below
           becomes a drawer that slides in from the left -->
      <section
        v-if="narrow"
        class="console-panel mission-current"
        aria-label="Current mission"
      >
        <component :is="Toggle" />
        <button
          type="button"
          class="mission-button"
          :class="{
            active: state.started,
            complete: state.completedMissions[state.currentMissionIndex],
          }"
          :data-theme="state.started ? 'light' : null"
          :data-number="mission.nav.number"
          :disabled="!missionAvailable"
          @click="emit('select-mission', state.currentMissionIndex)"
        >
          <strong>{{ mission.nav.title }}</strong>
          <span>{{ mission.nav.subtitle }}</span>
        </button>
      </section>
    </template>
  </SidePanel>
</template>

<style>
/* Not scoped: .mission-nav is the SidePanel's drawer element, which this
   component's scoped styles could not reach. Kept under the lesson page like
   the rest of the lesson 7 styles. */
[data-page="lesson7-draft"] {
  /* ---------- Left mission log ---------- */

  .mission-nav {
    --mission-nav-bg: color-mix(in srgb, var(--bg--card--alt) 85%, transparent);

    position: relative;
    display: flex;
    flex-direction: column;
    background-image: url("@/assets/lesson7/side-panel-background.png");
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
  }

  /* The list keeps its full height; it only scrolls if the panel is too
     short for it even after the diver below has shrunk away. */
  .mission-list {
    display: grid;
    flex: 0 1 auto;
    gap: var(--space--sm);
    min-height: 0;
    padding: var(--padding--md);
    overflow-y: auto;
    background: var(--mission-nav-bg);
    border-bottom: var(--border-width--md) solid rgba(117, 221, 232, 0.35);
  }

  /* takes all the panel height left under the mission list (and gives it
     back when the list grows); its one grid row, and so the diver and the
     depth meter, stretch to fill it */
  .mission-nav .mission-nav-bottom {
    display: grid;
    flex: 1 1 0;
    grid-template-columns: 4fr 1fr;
    grid-template-rows: minmax(0, 1fr);
    min-height: 0;
  }

  /* The diver box fills exactly the gap between the mission list and the
     depth footer. The image keeps its own size (full width, natural height)
     and is pinned to the box's bottom edge, which sits on the footer and never
     moves, so the list growing or shrinking only covers or reveals the top.
     In the PNG the diver is in the middle third (fins end about 66% down), so
     the image is pushed down 31% of its height: the fins land just above the
     footer and the diver fills the gap instead of the empty water below him. */
  .mission-nav .mission-nav-diver {
    display: flex;
    flex: 1 1 0;
    align-items: center;
    transform: scaleX(-1);
    justify-content: center;
    min-height: 0;
    overflow: hidden;
    container-type: size; /* for the "too little room" rule below */
  }

  /* the diver and his bubbles, floated together. It shrink-wraps the image,
     so the bubbles (placed in % of it) scale along with him. */
  .mission-nav .diver-figure {
    position: relative;
    flex: none;

    /* gentle float (keyframes at the bottom of this stylesheet), using the
       translate / rotate properties. Two cycles of different lengths (11s, 7s) only
       line up every 77s, so the movement doesn't look like it repeats. */
    animation:
      diver-float 11s ease-in-out infinite,
      diver-sway 7s ease-in-out infinite;
  }

  /* The diver's size follows the box's height: cqh is 1% of the box's
     height (the box is a size container, see above). 90cqh leaves a little
     water around him; min() with 137cqw (the PNG is 491 x 673, so its height
     is 1.37 x its width) stops him growing wider than the panel. width: auto
     keeps his proportions. */
  .mission-nav .diver-figure > img {
    display: block;
    width: auto;
    height: min(90cqh, 110cqw);
    filter: drop-shadow(
      -1px -1px 0 color-mix(in srgb, var(--text) 50%, transparent)
    );
  }

  /* Bubbles start just above the back of his head (the PNG's own still
     bubbles are there: ~41% across, ~35% down) and rise, wobble and fade.
     They're clipped by the box, so near the list they pass out of sight. */
  .mission-nav .diver-bubble {
    position: absolute;
    left: 3%;
    top: 18%;
    width: var(--size);
    height: var(--size);
    border: 1.5px solid rgba(216, 247, 255, 0.9);
    border-radius: var(--radius--round);
    background: radial-gradient(
      circle at 35% 30%,
      rgba(255, 255, 255, 0.85) 0 18%,
      rgba(216, 247, 255, 0.15) 45%,
      transparent 70%
    );
    opacity: 0;
    pointer-events: none;
    /* The path is a smooth curve made of two movements with different easing
       (keyframes and @property at the bottom of this stylesheet):
       sideways - fast then settling: it shoots left out of his mouth, then
                  hardly moves sideways any more;
       upwards  - slow then speeding up, as buoyancy takes over.
       Together: mostly left at first, bending smoothly into straight up. */
    translate: var(--bubble-x) var(--bubble-y);
    animation:
      diver-bubble-x var(--duration) cubic-bezier(0.15, 0.75, 0.35, 1)
        var(--delay) infinite,
      diver-bubble-y var(--duration) cubic-bezier(0.55, 0.1, 0.85, 0.75)
        var(--delay) infinite,
      diver-bubble-fade var(--duration) linear var(--delay) infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    .mission-nav .diver-figure {
      animation: none;
    }
    .mission-nav .diver-bubble {
      display: none;
    }
  }

  /* too little room for a recognisable diver: hide it rather than show a sliver */
  @container (max-height: 60px) {
    .mission-nav .diver-figure {
      visibility: hidden;
    }
  }

  .mission-button {
    position: relative;
    width: 100%;
    padding: var(--padding--sm) var(--padding--md) var(--padding--sm) 50px;
    border: var(--border-width--md) solid transparent;
    border-radius: var(--radius--sm);
    background: rgba(255, 255, 255, 0.04);
    color: var(--text--muted);
    font-family: inherit;
    text-align: left;
    cursor: pointer;
    transition: 0.18s ease;
  }

  .mission-button::before {
    content: attr(data-number);
    position: absolute;
    left: 10px;
    top: 50%;
    translate: 0 -50%;
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: var(--radius--round);
    background: rgba(255, 255, 255, 0.08);
    border: var(--border-width--md) solid currentColor;
    font-weight: var(--font-weight--extrabold);
    font-size: var(--font-size--xs);
  }

  .mission-button:hover:not(:disabled) {
    background: rgba(117, 221, 232, 0.12);
    border-color: rgba(117, 221, 232, 0.5);
    color: var(--text--on-accent);
    transform: translateX(2px);
  }

  .mission-button.active {
    background: var(--bg--highlight);
    color: var(--text);
    border-color: var(--line--highlight);
    box-shadow: inset 6px 0 0 var(--line--highlight);
  }

  .mission-button.complete {
    color: var(--text--on-accent);
    background: rgba(0, 199, 122, 0.16);
    border-color: rgba(0, 199, 122, 0.65);
  }

  .mission-button.complete::after {
    content: "✓";
    position: absolute;
    top: 8px;
    right: 10px;
    color: var(--line--highlight--alt);
    font-weight: var(--font-weight--black);
  }

  .mission-button:disabled {
    opacity: 0.42;
    cursor: not-allowed;
  }

  .mission-button strong,
  .mission-button span {
    display: block;
  }

  .mission-button strong {
    margin-bottom: 2px;
    font-size: var(--font-size--xs);
    text-transform: uppercase;
    letter-spacing: var(--letter-spacing--sm);
  }

  .mission-button span {
    font-size: var(--font-size--xs);
    line-height: 1.25;
  }

  /* "Expedition depth" across the top; below it the vertical bar, with the
     scale (current depth at the top, 2,000 m at the bottom) to its right */
  .mission-nav-aside {
    display: grid;
    grid-template-columns: auto auto;
    grid-template-rows: auto minmax(0, 1fr);
    column-gap: var(--space--sm);
    margin-left: auto;
    padding: var(--padding--md) var(--padding--lg);
    color: var(--text--muted);
    font-size: var(--font-size--xs);
    line-height: 1.45;
    border-top: var(--border-width--md) solid rgba(117, 221, 232, 0.18);
  }

  .mission-nav-aside > strong {
    grid-row: 1;
    grid-column: 1 / -1;
    margin-bottom: var(--margin--sm);
  }

  /* just the bar now (the metre labels are in .depth-scale below), so one
     full-width column: an "auto" column would shrink the bar to 0px */
  .depth-meter {
    position: relative;

    grid-row: 2;
    grid-column: 1;
    display: flex;
    justify-content: center;
    min-height: 0;
  }

  /* vertical: as tall as the space below the heading */
  .depth-track {
    width: 10px;
    height: 100%;
    overflow: hidden;
    border: var(--border-width--sm) solid var(--text);
    border-radius: var(--radius--pill);
    background: rgba(255, 255, 255, 0.08);
  }

  .depth-value {
    background: var(--mission-nav-bg);
    padding: var(--space--xs);
    border: var(--border-width--sm) solid var(--text);
    color: var(--text--on-accent);
    font-weight: var(--font-weight--extrabold);
    border-radius: var(--radius--lg);
  }

  .depth-scale {
    grid-row: 2;
    grid-column: 2;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: flex-start;
    font-size: var(--font-size--2xs);
  }

  .depth-marker {
    position: absolute;
    display: flex;
    width: max-content;
    flex-direction: row;
    align-items: center;
    color: var(--text--on-accent);
    top: calc(var(--position) - 10px);
    left: 12px;
  }

  /* a real size, not scale(): a transform only changes how big it looks,
     it still takes up 24px and pushes the value past the panel's edge */
  .depth-marker svg {
    flex: none;
    width: 18px;
    height: 18px;
    transform: scaleX(-1);
  }

  /* The marker is absolutely placed inside .depth-meter, which is only as
     wide as the bar, so by default it would squeeze the value onto two
     lines. max-content sizes it to its content instead. */
  /* one line, and small enough that even "2,000 m" fits inside the panel
     (same size as the scale's pill) */
  .depth-marker .depth-value {
    padding: var(--space--xs);
    font-size: var(--font-size--2xs);
    white-space: nowrap;
  }

  /* fills downwards from the surface as the expedition goes deeper */
  .depth-fill {
    width: 100%;
    height: 0%;
    border-radius: inherit;
    background: linear-gradient(
      180deg,
      var(--bg--info--strong),
      var(--bg--accent--alt),
      var(--bg--danger--strong)
    );
    transition: height 0.35s ease;
  }

  /* ---------- Mission substages / updated storyboard ---------- */

  .substage-nav {
    margin: 0 var(--margin--md) var(--margin--md);
    padding: var(--padding--md);
    border: var(--border-width--md) solid rgba(117, 221, 232, 0.18);
    border-radius: var(--radius--sm);
    background: rgba(255, 255, 255, 0.025);
  }

  .substage-nav[hidden] {
    display: none !important;
  }

  /* inside the list it already has the list's padding: no extra side margin,
     so the stage names get the full width and wrap less */
  .mission-list .substage-nav {
    grid-column: 1 / -1;
    margin: 0;
    padding: var(--padding--sm);
  }

  .substage-nav-title {
    font-family: "Share Tech Mono", monospace;
    margin: 0 0 var(--space--xs);
    color: var(--text--accent);
    font-size: var(--font-size--2xs);
    font-weight: var(--font-weight--extrabold);
    letter-spacing: var(--letter-spacing--sm);
    text-transform: uppercase;
  }

  .substage-button {
    position: relative;
    display: block;
    width: 100%;
    margin: 0 0 2px;
    padding: var(--space--xs) var(--padding--sm) var(--space--xs) var(--padding--xl);
    border: 0;
    border-radius: var(--radius--sm);
    background: transparent;
    color: var(--text--muted);
    font: inherit;
    font-size: var(--font-size--xs);
    line-height: 1.25;
    text-align: left;
    cursor: pointer;
  }

  .substage-button:last-child {
    margin-bottom: 0;
  }

  .substage-button::before {
    content: "";
    position: absolute;
    left: 9px;
    top: 50%;
    width: 8px;
    height: 8px;
    translate: 0 -50%;
    border: var(--border-width--md) solid currentColor;
    border-radius: var(--radius--round);
  }

  .substage-button:hover:not(:disabled) {
    background: rgba(117, 221, 232, 0.1);
    color: var(--text--on-accent);
  }

  .substage-button.active {
    background: rgba(255, 205, 29, 0.16);
    color: var(--line--highlight);
  }

  .substage-button.complete {
    color: var(--line--highlight--alt);
  }

  .substage-button.complete::before {
    background: var(--bg--success--strong);
    border-color: var(--line--success);
  }

  .substage-button:disabled {
    opacity: 0.38;
    cursor: not-allowed;
  }

  /* ---------- Narrow screens ---------- */

  @media (max-width: 1000px) {
    /* bottom left: the current mission and its stages */
    .mission-current {
      grid-column: 1;
      grid-row: 2;
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-content: start;
      gap: var(--space--sm) var(--space--md);
      padding: var(--padding--lg);
      background: #03101f;
    }
    .mission-current .drawer-toggle {
      grid-column: 1 / -1;
      justify-self: start;
    }
    .mission-current .mission-button {
      grid-column: 1 / -1;
    }
    .mission-current .substage-nav {
      grid-column: 1 / -1;
      display: flex;
      flex-wrap: wrap;
      gap: 2px var(--space--xs);
      margin: 0;
      padding: var(--padding--sm);
    }
    .mission-current .substage-button {
      width: auto;
      margin: 0;
    }

    /* the full mission log and the checklist are SidePanel drawers */
    .mission-list {
      grid-template-columns: 1fr;
    }
  }
}

/* The side-panel diver drifting about (see .mission-nav-diver > img).
   CSS has no working random() yet, so the "randomness" is a set of uneven
   offsets, mixed with a sway on a different cycle. */
@keyframes diver-float {
  0%,
  100% {
    translate: 0 0;
  }
  14% {
    translate: 1px -2px;
  }
  31% {
    translate: -1px -1px;
  }
  47% {
    translate: -2px 0px;
  }
  63% {
    translate: 0px 2px;
  }
  82% {
    translate: 2px 1px;
  }
}

/* One bubble's path (see .diver-bubble). x and y are registered so the
   browser can animate them separately, each with its own easing; the bubble's
   translate is built from the two. */
@property --bubble-x {
  syntax: "<length>";
  inherits: false;
  initial-value: 0px;
}

@property --bubble-y {
  syntax: "<length>";
  inherits: false;
  initial-value: 0px;
}

@keyframes diver-bubble-x {
  from {
    --bubble-x: 0px;
  }
  to {
    --bubble-x: calc(var(--lead) * -1);
  }
}

@keyframes diver-bubble-y {
  from {
    --bubble-y: 0px;
  }
  to {
    --bubble-y: -90px;
  }
}

/* appears small at his mouth, grows a little as it rises, fades away */
@keyframes diver-bubble-fade {
  0% {
    scale: 0.5;
    opacity: 0;
  }
  10% {
    opacity: 0.95;
  }
  75% {
    opacity: 0.7;
  }
  100% {
    scale: 1.1;
    opacity: 0;
  }
}

@keyframes diver-sway {
  0%,
  100% {
    rotate: 0deg;
  }
  35% {
    rotate: -2deg;
  }
  70% {
    rotate: 1deg;
  }
}
</style>
