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
  left: 12px;
  bottom: 12px;
  z-index: 2500;

  padding: 6px 12px;
  border: 2px dashed #c00;
  border-radius: 8px;
  background: var(--orange--soft);
  --ui-color: black;
  font:
    600 0.8rem "Consolas",
    monospace;
  opacity: 0.85;

  --button-color-hover: white;
}

.dev-pdf-preview:hover {
  opacity: 1;
}

.dev-pdf-preview:disabled {
  cursor: progress;
}
</style>
