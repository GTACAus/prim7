<script setup>
defineProps({
  confirm: { type: Boolean, default: false },
  inPhoto: { type: Boolean, default: false },
});
const emit = defineEmits(["update:confirm", "accept"]);
</script>

<template>
  <div
    class="survey-data-option"
    :class="{ 'is-in-photo': inPhoto }"
    role="group"
    aria-label="Optional recorded survey data"
  >
    <template v-if="!confirm">
      <div class="survey-data-copy">
        <strong>Still having trouble?</strong>
        <small>Use the counts to continue to graphing.</small>
      </div>
      <button
        type="button"
        class="survey-data-button"
        @click="emit('update:confirm', true)"
      >
        Use recorded data
      </button>
    </template>
    <template v-else>
      <div class="survey-data-copy">
        <strong>Use the recorded survey data?</strong>
        <small
          >This fills in the counts. You still need to check any empty quadrat and draw the graph.</small
        >
      </div>
      <div class="survey-data-actions">
        <button
          type="button"
          class="survey-data-cancel"
          @click="emit('update:confirm', false)"
        >
          Keep searching
        </button>
        <button
          type="button"
          class="survey-data-button"
          @click="emit('accept')"
        >
          Yes, use recorded data
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
/* Optional help, shared by the photo and the closed-photo fallback. */
.survey-data-option {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space--sm) var(--space--md);
  width: min(680px, 100%);
  box-sizing: border-box;
  margin: var(--margin--xl) auto var(--space--xs);
  padding: var(--padding--md);
  border: var(--border--md);
  border-radius: var(--radius--sm);
  background: var(--bg--success);
  color: var(--text);
}
.survey-data-copy {
  display: flex;
  flex: 1 1 220px;
  flex-direction: column;
  gap: 2px;
}
.survey-data-copy strong {
  font-size: var(--font-size--sm);
  line-height: 1.3;
}
.survey-data-copy small {
  color: var(--text--muted);
  font-size: var(--font-size--sm);
  line-height: 1.35;
}
.survey-data-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space--sm);
}
.survey-data-cancel {
  padding: var(--padding--sm) var(--padding--md);
  border: var(--border--md);
  border-radius: var(--radius--sm);
  background: var(--bg--surface);
  color: var(--text);
  box-shadow: var(--shadow--sm);
  font: inherit;
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
  cursor: pointer;
}
.survey-data-cancel:hover,
.survey-data-cancel:focus-visible {
  background: var(--bg--highlight);
  outline: 2px solid var(--line--accent);
  outline-offset: 1px;
}
.survey-data-button {
  flex: 0 1 auto;
  padding: var(--padding--sm) var(--padding--md);
  border: var(--border--md);
  border-radius: var(--radius--sm);
  background: var(--bg--success--strong);
  color: var(--text--on-accent);
  box-shadow: var(--shadow--sm);
  font: inherit;
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
  cursor: pointer;
}
.survey-data-button:hover,
.survey-data-button:focus-visible {
  background: var(--bg--accent--strong);
  outline: 2px solid var(--line--accent);
  outline-offset: 2px;
}

.survey-data-option.is-in-photo {
  width: 96%;
  margin: var(--margin--sm) auto 0;
  padding: var(--padding--sm) var(--padding--md);
  min-height: 52px;
  border: var(--border-width--sm) solid #b8c8c0;
  border-radius: var(--radius--sm);
  background: #f5f8f5;
}
.survey-data-option.is-in-photo .survey-data-button {
  background: var(--paper, #fffdfa);
  color: var(--text, #30332f);
}
.survey-data-option.is-in-photo .survey-data-button:hover,
.survey-data-option.is-in-photo .survey-data-button:focus-visible {
  background: var(--yellow--soft, #fff0a8);
}
@media (max-width: 900px) {
  .survey-data-option.is-in-photo { width: 100%; }
}
</style>
