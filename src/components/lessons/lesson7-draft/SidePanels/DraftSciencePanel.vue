<script setup>
/*
  The checklist and the mission controls (status, Check / Reset / Next).

    <SciencePanel
      :state="state"
      :narrow="narrow"
      :controls="controls"
      @check="check"
      @reset="reset"
      @next="next"
      @toggle="sciencePanelOpen = $event"
    />

  state:    the expedition's saved state (read only here)
  narrow:   below the breakpoint the checklist is a drawer from the right
            (see SidePanel); the controls stay in the console grid with
            SidePanel's "Checklist" button
  controls: { check, reset, next, status } from Expedition: each button's
            label / disabled / hidden, and the [bold, rest] status line
  @toggle(open): SidePanel's event (falls through), when the drawer opens
            or closes

  The checklist unlocks once students explore diagram conventions (mission 2).
  Its ticks are just for the student and clear on each new mission.
*/
import { computed, reactive, watch } from "vue";
import SidePanel from "./DraftSidePanel.vue";
import { FAIR_TEST_DRAWING_CHECKLIST, ANIMAL_DRAWING_CHECKLIST } from "../draftExpedition.js";

const props = defineProps({
  state: { type: Object, required: true },
  narrow: { type: Boolean, default: false },
  controls: { type: Object, required: true },
});

const emit = defineEmits(["check", "reset", "next"]);

// The fair-test checklist unlocks ON the example stage, before students draw.
// Switch to the living-things checklist when the shallow-water mission begins.
const scienceUnlocked = computed(() =>
  props.state.currentMissionIndex > 1 ||
  (props.state.currentMissionIndex === 1 && props.state.currentStageIndex >= 1),
);
const checklistKind = computed(() => props.state.currentMissionIndex >= 2 ? "animal" : "fair-test");
const checklistTitle = computed(() => checklistKind.value === "animal"
  ? "Checklist for drawing a living thing"
  : "Checklist for a fair-test diagram");
const rules = computed(() => checklistKind.value === "animal"
  ? ANIMAL_DRAWING_CHECKLIST : FAIR_TEST_DRAWING_CHECKLIST);

// the checklist ticks are for the current mission only
const checklistTicks = reactive({});
watch(
  () => props.state.currentMissionIndex,
  () => {
    for (const rule of [...FAIR_TEST_DRAWING_CHECKLIST, ...ANIMAL_DRAWING_CHECKLIST]) checklistTicks[rule] = false;
  },
  { immediate: true },
);
</script>

<template>
  <SidePanel
    id="science-drawer"
    side="right"
    label="Checklist"
    toggle-label="Checklist"
    :narrow="narrow"
    class="science-panel"
    :class="{ unlocked: scienceUnlocked }"
    drawer-class="science-drawer"
  >
    <div class="science-body">
      <div class="science-lock">
        <div class="lock-icon" aria-hidden="true">
          <svg viewBox="0 0 64 80" width="64" height="80">
            <defs>
              <mask id="keyhole-mask">
                <rect width="64" height="80" fill="white" />
                <circle cx="32" cy="49" r="4" fill="black" />
                <path d="M30 51L28 60H36L34 51Z" fill="black" />
              </mask>
            </defs>

            <!-- Shackle -->
            <path
              d="M16 34V22a16 16 0 0 1 32 0v12"
              fill="none"
              stroke="currentColor"
              stroke-width="5"
              stroke-linecap="round"
            />

            <!-- Body with transparent keyhole -->
            <rect
              x="8"
              y="32"
              width="48"
              height="40"
              rx="7"
              fill="currentColor"
              mask="url(#keyhole-mask)"
            />
          </svg>
        </div>
        <strong>Checklist locked</strong>
        <p>Opens when you explore scientific diagrams.</p>
      </div>
      <div class="checkpoint-list">
        <h3 class="checklist-heading">{{ checklistTitle }}</h3>
        <label
          v-for="rule in rules"
          :key="rule"
          class="checkpoint"
        >
          <input v-model="checklistTicks[rule]" type="checkbox" />
          {{ rule }}
        </label>
      </div>
    </div>

    <template #footer="{ Toggle }">
      <footer class="stage-controls" aria-label="Mission controls">
        <component :is="Toggle" />
        <div class="control-status" aria-live="polite">
          <strong>{{ controls.status[0] }}</strong
          >{{ controls.status[1] }}
        </div>
        <div class="control-buttons">
          <button
            v-show="!controls.check.hidden"
            id="checkButton"
            type="button"
            class="expedition-button control-button"
            :disabled="controls.check.disabled"
            @click="emit('check')"
          >
            <span>{{ controls.check.label }}</span>
          </button>
          <button
            v-show="!controls.reset.hidden"
            id="resetButton"
            type="button"
            class="expedition-button control-button"
            :disabled="controls.reset.disabled"
            @click="emit('reset')"
          >
            <span>{{ controls.reset.label }}</span>
          </button>
          <button
            v-show="!controls.next.hidden"
            id="nextButton"
            type="button"
            class="expedition-button control-button"
            :disabled="controls.next.disabled"
            @click="emit('next')"
          >
            <span>Next</span>
          </button>
        </div>
      </footer>
    </template>
  </SidePanel>
</template>

<style>
/* Not scoped: .science-drawer is the SidePanel's drawer element, which this
   component's scoped styles could not reach. Kept under the lesson page like
   the rest of the lesson 7 styles. */
[data-page="lesson7-draft"] {
  /* ---------- Right science check ---------- */

  .science-panel {
    display: flex;
    flex-direction: column;
  }

  .science-body {
    padding: var(--padding--lg);
    overflow-y: auto;
  }

  .science-lock {
    padding: var(--padding--lg) 0;
    display: grid;
    place-items: center;
    align-content: center;
    gap: var(--space--md);
    text-align: center;
    color: var(--text--on-accent);
  }

  .lock-icon {
    width: 82px;
    height: 82px;
    display: grid;
    place-items: center;
    border: var(--border-width--lg) solid white;
    border-radius: var(--radius--md);
    font-size: 2.6rem;
  }

  .science-lock p {
    margin: 0;
    color: var(--text--muted);
    line-height: 1.5;
  }

  .checkpoint-list {
    display: none;
    gap: var(--space--md);
  }
  .checklist-heading {
    margin: 2px 0 8px;
    color: white;
    font-size: .98rem;
    line-height: 1.4;
  }

  .science-panel.unlocked .science-lock {
    display: none;
  }

  .science-panel.unlocked .checkpoint-list {
    display: grid;
  }

  .checkpoint {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: var(--space--md);
    align-items: center;
    padding: var(--padding--md);
    border-radius: var(--radius--sm);
    background: rgba(255, 255, 255, 0.08);
    color: var(--text--on-accent);
    font-size: var(--font-size--base);
    font-weight: var(--font-weight--semibold);
    line-height: 1.3;
    cursor: pointer;
  }

  .checkpoint input[type="checkbox"] {
    width: 20px;
    height: 20px;
    margin: 0;
    accent-color: var(--line--success);
  }

  .science-panel .checkpoint input:disabled:checked {
    opacity: 1;
    cursor: default;
  }

  .science-panel .checkpoint input:disabled {
    opacity: 0.48;
    cursor: not-allowed;
  }

  /* ---------- Bottom controls ---------- */

  .stage-controls {
    display: grid;

    gap: var(--space--md);
    margin-top: auto;
    padding: var(--padding--lg);
    border-top: var(--border-width--lg) solid var(--line);
    background: #03101f;
  }

  .control-buttons {
    display: grid;
    gap: var(--space--md);
  }

  .control-buttons .control-button {
    width: 100%;
  }

  .control-status {
    grid-row: 2;
    grid-column: 1 / -1;
    min-width: 0;
    color: var(--text--muted);
    font-size: var(--font-size--sm);
    line-height: 1.4;
  }

  .control-status strong {
    color: var(--text--on-accent);
  }

  .control-button {
    height: 45px;
  }

  #checkButton {
    --background-colour: var(--bg--success--strong);
  }

  #checkButton::before {
    content: "✓";
  }

  #resetButton {
    --background-colour: var(--bg--danger--strong);
  }

  #resetButton::before {
    content: "↻";
  }

  #nextButton {
    --background-colour: var(--bg--info--strong);
    /* color: var(--text) !important; */
  }

  #nextButton::before {
    content: ">>";
    /* color: var(--text--on-accent); */
  }

  .stage-controls .expedition-button:disabled {
    opacity: 0.35;
    filter: grayscale(1);
    cursor: not-allowed;
    transform: none;
    box-shadow: var(--shadow--sm);
  }

  .control-button:not(:disabled):hover::before {
    color: black;
    border: none;
    transform: translateX(80%);
  }

  .control-button span {
    position: absolute;
    inset: 0;
    top: 25%;
    transition: transform 0.15s ease;
  }

  .control-button:not(:disabled):hover span {
    transform: translate(-10%);
  }

  /* ---------- Narrow screens ---------- */

  @media (max-width: 1000px) {
    /* the controls stay in the bottom-right cell when the checklist
       becomes a drawer */
    .science-panel .stage-controls {
      grid-column: 2;
      grid-row: 2;
      /* status | Checklist button, then the buttons side by side */
      grid-template-columns: minmax(0, 1fr) auto;
      align-content: start;
      align-items: start;
      margin-top: 0;
      border: var(--border-width--lg) solid var(--line);
      border-radius: var(--radius--md);
      box-shadow: var(--shadow--lift);
    }
    .stage-controls .control-status {
      grid-row: 2;
      grid-column: 1 / -1;
    }
    .stage-controls .control-buttons {
      grid-column: 1 / -1;
      grid-auto-flow: column;
      grid-auto-columns: minmax(0, 1fr);
    }
    .stage-controls .control-buttons .control-button {
      min-width: 0;
      padding-inline: var(--padding--md);
    }
    /* SidePanel's "Checklist" button, top right */
    .stage-controls .drawer-toggle {
      grid-row: 1;
      grid-column: 2;
      justify-self: end;
    }
    .science-drawer {
      /* the console's navy over a solid base, so the stage doesn't show
         through the drawer */
      background-image: linear-gradient(
        var(--bg--overlay),
        var(--bg--overlay)
      );
    }
    .science-drawer .science-body {
      flex: 1 1 auto;
    }
  }
}
</style>
