<script setup>
import Button from "@/components/ui/Button.vue";
import { openGlossary } from "@/composables/useModal.js";
import { saveLessonPDF, savingPDF } from "@/composables/useSaveLessonPDF.js";
import { toggleTheme } from "@/composables/usePageLoading";

defineProps({
  // show "Save my work" instead of "Home" (pretask)
  save: { type: Boolean, default: false },
});
</script>

<template>
  <div class="page-header-wrapper">
    <header class="page-header">
      <Button
        v-if="save"
        class="save-work-button"
        style="margin-top: 0"
        :disabled="savingPDF"
        @click="saveLessonPDF"
        symbol="💾"
      >
        {{ savingPDF ? "Saving…" : "Save my work" }}
      </Button>
      <Button
        v-else
        class="home-button"
        :accent="{ color: 'line--highlight', top: 'lg--bold' }"
        to="/"
        symbol="🏠"
      >
        Home
      </Button>
      <Button
        class="glossary-button"
        :accent="{ color: 'line--accent', top: 'lg--bold' }"
        @click="openGlossary"
        symbol="📖"
      >
        Vocabulary
      </Button>
      <Button
        v-if="false"
        class="theme-button"
        :accent="{ color: 'line--accent--alt--2', top: 'lg--bold' }"
        aria-label="Switch between light and dark theme"
        @click="toggleTheme"
      >
        <template #symbol>
          <svg
            viewBox="0 0 64 64"
            width="30"
            height="30"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle cx="32" cy="32" r="13" fill="currentColor" />

            <path
              d="M32 4V12 M32 52V60 M4 32H12 M52 32H60 M12 12L18 18 M46 46L52 52 M12 52L18 46 M46 18L52 12"
              stroke="currentColor"
              stroke-width="4"
              stroke-linecap="round"
            />
          </svg>
        </template>
      </Button>
    </header>
  </div>
</template>

<style scoped>
.page-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;

  width: 90%;
  max-width: 1500px;
  margin: 0 auto;
  margin-top: 55px;
  padding-left: 40px;

  display: grid;
  grid-template-columns: auto 1fr auto;
  grid-template-rows: auto auto;
  row-gap: var(--space--sm);
  align-items: center;

  z-index: 2000;
  pointer-events: none;
}

.home-button {
  pointer-events: auto;
  --button-color-hover: var(--text--on-bright, var(--text));
  --button-bg-hover: var(--bg--bright, var(--bg--highlight));
  --button-bg-active: var(--bg--highlight--strong);
}

.glossary-button {
  pointer-events: auto;
  justify-self: end;

  --button-color-hover: var(--text--on-bright, var(--text));
  --button-bg-hover: var(--bg--bright, var(--bg--accent));
  --button-bg-active: var(--bg--accent--strong);
  --button-color-active: var(--text--on-accent);
}

.theme-button {
  grid-row: 2;
  grid-column: 2;
  pointer-events: auto;
  justify-self: end;

  --button-bg-hover: var(--bg--bright, var(--bg--danger));
}

.save-work-button {
  justify-self: start;
  align-items: center;

  z-index: inherit;
  pointer-events: auto;

  --ui-bg: var(--bg--accent--strong);
  --ui-color: var(--text--on-accent);

  display: block;
  width: fit-content;
  margin: var(--margin--xl) auto 0;
}

.save-work-button:hover {
  background: var(--bg--success--strong);
  transform: translateY(-2px);
  box-shadow: var(--shadow--md);
}

.save-work-button:active {
  transform: translateY(3px);
  box-shadow: 0 var(--border-width--sm) 0 var(--line);
}

.home-button,
.glossary-button,
.theme-button {
  --ui-bg: var(--bg--card);
  --ui-color: var(--text);
  --ui-border-color: var(--line--bright, var(--line));
  --button-color-hover: var(--text--on-bright, var(--text));
}

/* ---------- Smaller screens ---------- */
@media (max-width: 800px) {
  .page-header {
    max-width: none;
    padding-left: 0;
  }

  .home-button,
  .glossary-button,
  .save-work-button {
    margin: 0;
    padding: var(--padding--md) var(--padding--lg);
    font-size: var(--font-size--xs);
    white-space: nowrap;
  }
}
</style>
