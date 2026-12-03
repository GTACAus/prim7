<script setup>
/*
  Dev server only (App.vue): opens the "Save my work" PDF in a new tab, to
  check the PDF layout without saving a file each time.
*/
import { previewLessonPDF, savingPDF } from "@/composables/useSaveLessonPDF.js";
</script>

<template>
  <button
    type="button"
    class="dev-pdf-preview pdf-exclude"
    :disabled="savingPDF"
    @click="previewLessonPDF"
  >
    {{ savingPDF ? "Making PDF…" : "Preview PDF (dev)" }}
  </button>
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
  background: #fff;
  color: #c00;
  font: 600 0.8rem system-ui, sans-serif;
  cursor: pointer;
  opacity: 0.85;
}

.dev-pdf-preview:hover {
  opacity: 1;
}

.dev-pdf-preview:disabled {
  cursor: progress;
}
</style>
