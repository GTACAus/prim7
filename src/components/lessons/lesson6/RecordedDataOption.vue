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
        <strong>Still having trouble finding the snails?</strong>
        <small
          >Keep searching, or use the recorded data to move on to graphing.</small
        >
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
          >This fills in the counts for your chosen snail. You still need to visit any empty quadrat and make the line graph yourself.</small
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
  gap: 9px 12px;
  width: min(680px, 100%);
  box-sizing: border-box;
  margin: 20px auto 4px;
  padding: 10px 12px;
  border: 2px solid var(--charcoal);
  border-radius: 12px;
  background: var(--soft-green);
  color: var(--text);
}
.survey-data-copy {
  display: flex;
  flex: 1 1 220px;
  flex-direction: column;
  gap: 2px;
}
.survey-data-copy strong {
  font-size: 0.9rem;
  line-height: 1.3;
}
.survey-data-copy small {
  color: var(--muted);
  font-size: 0.8rem;
  line-height: 1.35;
}
.survey-data-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.survey-data-cancel {
  padding: 8px 11px;
  border: 2px solid var(--charcoal);
  border-radius: 10px;
  background: white;
  color: var(--text);
  box-shadow: 0 2px 0 var(--charcoal);
  font: inherit;
  font-size: 0.86rem;
  font-weight: 700;
  cursor: pointer;
}
.survey-data-cancel:hover,
.survey-data-cancel:focus-visible {
  background: var(--soft-yellow);
  outline: 2px solid var(--purple);
  outline-offset: 1px;
}
.survey-data-button {
  flex: 0 1 auto;
  padding: 8px 11px;
  border: 2px solid var(--charcoal);
  border-radius: 10px;
  background: var(--green);
  color: white;
  box-shadow: 0 2px 0 var(--charcoal);
  font: inherit;
  font-size: 0.86rem;
  font-weight: 700;
  cursor: pointer;
}
.survey-data-button:hover,
.survey-data-button:focus-visible {
  background: var(--purple);
  outline: 2px solid var(--purple);
  outline-offset: 2px;
}

.survey-data-option.is-in-photo {
  width: 96%;
  margin: 8px auto 0;
  padding: 8px 12px;
  min-height: 52px;
  border: 1px solid #b8c8c0;
  border-radius: 10px;
  background: #f5f8f5;
}
.survey-data-option.is-in-photo .survey-data-button {
  background: var(--paper, #fffdfa);
  color: var(--text, #30332f);
}
.survey-data-option.is-in-photo .survey-data-button:hover,
.survey-data-option.is-in-photo .survey-data-button:focus-visible {
  background: var(--soft-yellow, #fff0a8);
}
@media (max-width: 900px) {
  .survey-data-option.is-in-photo { width: 100%; }
}
</style>
