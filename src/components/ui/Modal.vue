<script setup>
import {
  computed,
  inject,
  onMounted,
  onUnmounted,
  ref,
  watch,
  nextTick,
} from "vue";

import { modal, openModal, closeModal } from "@/composables/useModal.js";
import Button from "./Button.vue";
import Media from "./Media.vue";
import Card from "./Card.vue";

const props = defineProps({
  label: { type: String, default: "" },

  title: { type: String, default: "Modal" },

  glossary: { type: Object, default: null },

  pdfLabel: { type: String, default: "" },

  note: {
    type: String,

    default:
      "Teacher mode changes navigation only. Student answers are not deleted.",
  },
});

const page = inject("lessonPage", null);

const teacherSections = computed(() => page?.sections.value ?? []);

const overlay = ref(null);

const panel = ref(null);

const lastTrigger = ref(null);

let previousOverflow = "";

const isPDFImage = computed(() =>
  /\.(png|jpe?g|gif|webp|svg)(?:[?#].*)?$/i.test(modal.options.src || ""),
);

const isTeacher = computed(() => modal.type === "teacher");

const modalTitle = computed(() => {
  switch (modal.type) {
    case "teacher":
      return "Jump to an activity";
    case "glossary":
      return "Glossary";
    default:
      return modal.options.title;
  }
});

const modalLabel = computed(() => {
  switch (modal.type) {
    case "teacher":
      return "Teacher tools";
    case "glossary":
      return props.label;
    case "pdf":
      return props.pdfLabel;
    default:
      return "";
  }
});

function show(type, options = {}, trigger = null) {
  lastTrigger.value = trigger;

  openModal(type, options);
}

function close() {
  closeModal();
}

function grow() {
  const box = panel.value?.$el; // panel is the Card component

  if (!box) return;

  const trigger = lastTrigger.value;

  const origin = trigger?.isConnected ? trigger.getBoundingClientRect() : null;

  const rect = box.getBoundingClientRect();

  if (origin?.width && rect.width) {
    box.style.setProperty(
      "--origin-x",

      `${origin.left + origin.width / 2 - rect.left}px`,
    );

    box.style.setProperty(
      "--origin-y",

      `${origin.top + origin.height / 2 - rect.top}px`,
    );

    box.style.setProperty(
      "--start-scale",

      Math.max(0.08, Math.min(origin.width / rect.width, 0.9)),
    );
  } else {
    box.style.removeProperty("--origin-x");

    box.style.removeProperty("--origin-y");

    box.style.removeProperty("--start-scale");
  }

  box.classList.remove("modal-grow-in");

  void box.offsetWidth; // restart CSS animation; measurement only, not state

  box.classList.add("modal-grow-in");
}

watch(
  () => [modal.open, modal.type],

  async () => {
    if (modal.open && modal.type !== "glossary" && modal.type !== "teacher") {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = previousOverflow;
    }

    if (modal.open) {
      await nextTick();

      grow();
    }
  },

  { flush: "post" },
);

function keydown(event) {
  if (event.key === "Escape" && modal.open) close();
}

onMounted(() => {
  previousOverflow = document.body.style.overflow;

  window.addEventListener("keydown", keydown);
});

onUnmounted(() => {
  window.removeEventListener("keydown", keydown);

  document.body.style.overflow = previousOverflow;

  close();
});

function jump(id) {
  page?.teacherJump(id);

  close();
}

function showAll() {
  page?.teacherShowAll();

  close();
}

function resetView() {
  page?.teacherResetView();

  close();
}

defineExpose({ open: show, close });
</script>

<template>
  <div
    v-if="modal.open"
    ref="overlay"
    class="modal"
    :class="`${modal.type}-modal`"
    role="dialog"
    aria-modal="true"
    :aria-label="modalTitle"
    @click.self="close"
  >
    <Card
      ref="panel"
      class="modal-content"
      :class="`${modal.type}-modal-content`"
    >
      <template #eyebrow>{{ modalLabel }}</template>
      <!-- Shared header -->
      <div class="modal-header">
        <div>
          <h2>{{ modalTitle }}</h2>
        </div>

        <Button
          class="close-button"
          :aria-label="`Close ${modal.type}`"
          @click="close"
        >
          &times;
        </Button>
      </div>

      <div class="modal-body">
        <!-- Teacher menu -->
        <template v-if="isTeacher">
          <div class="teacher-section-list">
            <Button
              v-for="(section, index) in teacherSections"
              class="teacher-select-button"
              :key="section.id"
              @click="jump(section.id)"
            >
              {{ index + 1 }}. {{ section.label }}
            </Button>
          </div>

          <div class="teacher-actions">
            <Button class="teacher-secondary-button" @click="showAll">
              Show all sections
            </Button>

            <Button class="teacher-secondary-button" @click="resetView">
              Reset student view
            </Button>
          </div>

          <p class="teacher-note">{{ note }}</p>
        </template>

        <!-- Glossary -->
        <div v-else-if="modal.type === 'glossary'" class="vocab-list">
          <div
            v-for="(description, word) in glossary"
            :key="word"
            class="vocab-card"
          >
            <h3>{{ word }}</h3>
            <p v-html="description"></p>
          </div>
        </div>

        <!-- Video -->
        <Media
          v-else-if="modal.type === 'video'"
          class="video-modal-player"
          :framed="false"
          :src="modal.options.src"
          :alt="modalTitle"
        />

        <!-- PDF -->
        <template v-else-if="modal.type === 'pdf'">
          <img
            v-if="isPDFImage"
            class="pdf-modal-image"
            :src="modal.options.src"
            :alt="modalTitle"
          />

          <iframe
            v-else
            class="pdf-modal-frame"
            title="Document preview"
            :src="`${modal.options.src}#page=1&toolbar=0&navpanes=0&scrollbar=0&view=Fit`"
          ></iframe>

          <div class="pdf-modal-actions">
            <Button :href="modal.options.src" download>Download PDF</Button>
          </div>
        </template>

        <!-- Image -->
        <img
          v-else-if="modal.type === 'image'"
          class="image-zoom-modal-image"
          :src="modal.options.src"
          :alt="modal.options.alt || modalTitle"
        />
      </div>
    </Card>
  </div>
</template>

<style scoped>
/* Shared overlays and modal panels */
.modal {
  position: fixed;
  inset: 0;
  z-index: 2000;

  display: grid;
  place-items: center;
  padding: var(--padding--xl);
  background: rgba(39, 42, 36, 0.4);
}

/* Header stays put; only the body scrolls, so nothing slides under it */
.modal-content {
  --ui-shadow: var(--shadow--lift);
  display: flex;
  flex-direction: column;
  width: min(720px, 100%);
  max-height: calc(100dvh - 48px);
  overflow: hidden;
}

.modal-header {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space--lg);
  padding: var(--padding--lg) var(--padding--lg) var(--padding--lg);
}

.modal-body {
  min-height: 0;
  overflow-y: auto;
  padding: var(--padding--xs) var(--padding--sm) var(--padding--xl);
}

.modal-header :deep(h2) {
  margin: 0;
  color: var(--text);
  font-size: var(--font-size--xl);
  font-weight: var(--font-weight--extrabold);
}

.close-button {
  display: flex;
  --diameter: var(--space--2xl);

  align-items: center;
  justify-content: center;
  width: var(--diameter);
  height: var(--diameter);

  --ui-radius: var(--radius--round);
  --ui-bg: var(--bg--strong, var(--bg--danger));
  --ui-shadow: none;
  --ui-color: var(--text--on-strong, var(--text));
  --ui-font-size: var(--font-size--lg);

  --button-bg-hover: var(--bg--bright, var(--bg--danger--strong));
  --button-color-hover: var(--text--on-bright, var(--bg--card));
  --button-bg-active: var(--bg--danger--strong);
}

/* Glossary cards and teacher navigation share the same card treatment */
.vocab-list {
  display: grid;
  gap: var(--space--lg);
}

.vocab-card,
.teacher-section-list :deep(button) {
  padding: var(--padding--lg);
  background: var(--bg--surface);
  border: var(--border--md);
  border-radius: var(--radius--sm);
  box-shadow: 0 var(--shadow--size--sm) 0 var(--line--soft);
}

.vocab-card :deep(h3) {
  margin: 0 0 var(--margin--sm);
  color: var(--text--heading, var(--text));
  font-size: var(--font-size--base);
}

.vocab-card :deep(p) {
  margin: 0;
  color: var(--text--muted);
  line-height: 1.5;
}

.vocab-card:nth-child(4n + 1) {
  border-left: var(--border-width--xl--bold) solid var(--line--highlight);
}
.vocab-card:nth-child(4n + 2) {
  border-left: var(--border-width--xl--bold) solid var(--line--danger);
}
.vocab-card:nth-child(4n + 3) {
  border-left: var(--border-width--xl--bold) solid var(--line--success);
}
.vocab-card:nth-child(4n + 4) {
  border-left: var(--border-width--xl--bold) solid var(--line--accent);
}

.teacher-section-list {
  display: grid;
  gap: var(--space--md);
}
.teacher-select-button {
  width: 100%;
  color: var(--text);
  text-align: left;
  font-size: var(--font-size--base);
  font-weight: var(--font-weight--semibold);
  --button-shadow-hover: none;
}
.teacher-section-list :deep(button:hover) {
  background: var(--bg--soft, var(--bg--highlight));
  transform: translateX(3px);
}

.teacher-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space--md);
  margin-top: var(--margin--lg);
}
.teacher-secondary-button {
  padding: var(--padding--md) var(--padding--lg);
  background: var(--bg--strong, var(--bg--accent));
  color: var(--text--on-strong, var(--text));
  border: var(--border--md);
  border-radius: var(--radius--sm);
  font-weight: var(--font-weight--semibold);

  --button-bg-hover: var(--bg--soft, var(--bg--success));
}

.teacher-note {
  margin: var(--margin--lg) 0 0;
  color: var(--text--muted);
  font-size: var(--font-size--sm);
  line-height: 1.5;
}

/* Media modals */
.video-modal-content,
.pdf-modal-content {
  width: min(900px, 100%);
}
.image-zoom-modal-content {
  width: min(760px, 100%);
}

.video-modal-player,
.pdf-modal-frame,
.pdf-modal-image,
.image-zoom-modal-image {
  display: block;
  background: #fff;
  border: var(--border--lg);
  border-radius: var(--radius--md);
}

.video-modal-player,
.pdf-modal-image,
.image-zoom-modal-image {
  width: 100%;
}
.video-modal-player {
  overflow: hidden;
  background: #101110;
}
.video-modal-player :deep(video) {
  max-height: 70vh;
}
.pdf-modal-image,
.image-zoom-modal-image {
  object-fit: contain;
}
.pdf-modal-image {
  max-height: 70vh;
}
.image-zoom-modal-image {
  max-height: 75vh;
}

.pdf-modal-frame {
  width: min(100%, 50vh);
  aspect-ratio: 1190 / 1684;
  margin: 0 auto;
}
.pdf-modal-actions {
  display: flex;
  justify-content: center;
  margin-top: var(--margin--lg);
}
.pdf-modal-actions :deep(.ui-button) {
  --ui-bg: var(--bg--bright, var(--button));
  --ui-color: var(--text--on-bright, var(--button--text));
}

/* Modal grows from the trigger when one is supplied */
.modal-grow-in {
  transform-origin: var(--origin-x, 50%) var(--origin-y, 50%);
  animation: modal-grow 0.32s cubic-bezier(0.2, 0.8, 0.3, 1);
}
@keyframes modal-grow {
  from {
    transform: scale(var(--start-scale, 0.2));
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}

@media (max-width: 600px) {
  .teacher-actions {
    grid-template-columns: 1fr;
  }
  .modal {
    padding: var(--padding--md);
  }
  .modal-content {
    max-height: calc(100dvh - 24px);
  }
  .modal-header {
    padding: var(--padding--lg) var(--padding--lg) var(--padding--md);
  }
  .modal-body {
    padding: var(--space--xs) var(--padding--lg) var(--padding--lg);
  }
  .pdf-modal-frame {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .modal-grow-in {
    animation: none;
  }
}
</style>
