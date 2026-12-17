<script setup>
import Card from "@/components/ui/Card.vue";
/*
  "Upload a photo" button for a hand-drawn scientific drawing. The photo is
  only previewed on this page (it is not saved or sent anywhere).

    <DrawingUpload label="Upload a photo of your drawing" />
*/
import { onBeforeUnmount, ref } from "vue";

defineProps({
  label: { type: String, default: "Upload a photo" },
});

const input = ref(null);
const preview = ref("");
const fileName = ref("");

function onChange(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  if (preview.value) URL.revokeObjectURL(preview.value);
  preview.value = URL.createObjectURL(file);
  fileName.value = file.name;
}

onBeforeUnmount(() => {
  if (preview.value) URL.revokeObjectURL(preview.value);
});
</script>

<template>
  <div class="drawing-upload">
    <input
      ref="input"
      class="drawing-upload-input"
      type="file"
      accept="image/*"
      @change="onChange"
    />
    <button
      type="button"
      class="expedition-button drawing-upload-button"
      @click="input?.click()"
    >
      <span>📷 {{ preview ? "Change photo" : label }}</span>
    </button>
    <Card tag="figure" v-if="preview" class="drawing-upload-preview" data-theme="light">
      <img :src="preview" alt="Photo of your scientific drawing" />
      <figcaption>{{ fileName }}</figcaption>
    </Card>
  </div>
</template>

<style scoped>
.drawing-upload {
  display: grid;
  justify-items: start;
  gap: var(--space--md);
  margin: var(--margin--lg) 0;
}

.drawing-upload-input {
  display: none;
}

.drawing-upload-button {
  --background-colour: var(--bg--accent--strong);
  min-width: 0;
}

.drawing-upload-preview {
  --ui-bg: white;
  --ui-border-color: var(--line);
  --ui-border-width: var(--border-width--lg);
  --ui-radius: var(--radius--sm);
  --ui-shadow: none;
  --ui-padding: var(--padding--sm);
  --ui-margin: 0;
  width: 100%;
}

.drawing-upload-preview img {
  display: block;
  width: 100%;
  max-height: 260px;
  object-fit: contain;
}

.drawing-upload-preview figcaption {
  margin-top: var(--margin--sm);
  color: var(--text);
  font-size: var(--font-size--sm);
  text-align: center;
  overflow-wrap: anywhere;
}
</style>
