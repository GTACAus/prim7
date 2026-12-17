<script setup>
/*
  Dev server only (App.vue): opens the "Save my work" PDF in a new tab, to
  check the PDF layout without saving a file each time.
*/
import { previewLessonPDF, savingPDF } from "@/composables/useSaveLessonPDF.js";
import Button from "../ui/Button.vue";
</script>

<template>
  <Button
    class="dev-pdf-preview pdf-exclude"
    :disabled="savingPDF"
    @click="previewLessonPDF"
  >
    {{ savingPDF ? "Making PDF…" : "Preview PDF (dev)" }}
  </Button>
</template>

<style scoped>
.dev-pdf-preview {
  position: fixed;
  left: var(--space--md);
  bottom: var(--space--md);
  z-index: 2500;

  padding: var(--padding--sm) var(--padding--md);
  border: var(--border-width--md) dashed var(--line--danger);
  border-radius: var(--radius--sm);
  background: var(--bg--danger);
  font-weight: var(--font-weight--bold);
  font:
    var(--font-size--sm) "Consolas",
    monospace;

  --ui-color: var(--text);

  --button-color-hover: var(--text--on-bright, var(--text));
  --button-bg-hover: var(--bg--bright, var(--bg--accent));
}

.dev-pdf-preview:disabled {
  cursor: progress;
}
</style>
