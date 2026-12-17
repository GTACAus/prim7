<script setup>
/* Lesson 7 draft: a hypothetical intact reference drawing beside REAL damaged ROV footage.
   The sketch is deliberately identified as illustrative, not an original before photo.
   Response is a reflection: there is no auto-grading of scientific accuracy. */
defineProps({
  modelValue: { type: String, default: "" },
  disabled: { type: Boolean, default: false },
});
defineEmits(["update:modelValue"]);
</script>

<template>
  <section class="inspection" data-theme="light" aria-labelledby="inspection-title">
    <h4 id="inspection-title">Compare with an intact camera</h4>
    <figure class="reference-diagram">
      <svg viewBox="0 0 360 164" role="img" aria-label="Simple illustration of an undamaged underwater camera: a clear lens and sealed casing">
        <rect x="66" y="31" width="228" height="102" rx="18" fill="#d2f0ff" stroke="#153b56" stroke-width="5" />
        <circle cx="173" cy="82" r="37" fill="#fff" stroke="#153b56" stroke-width="6" />
        <circle cx="173" cy="82" r="23" fill="#9ed5ee" stroke="#153b56" stroke-width="3" />
        <rect x="236" y="64" width="29" height="36" rx="5" fill="#77b4ce" stroke="#153b56" stroke-width="3" />
        <line x1="70" y1="18" x2="114" y2="42" stroke="#1d5b78" stroke-width="2" />
        <line x1="173" y1="26" x2="173" y2="46" stroke="#1d5b78" stroke-width="2" />
        <text x="18" y="17" font-size="13" fill="#153b56" font-weight="700">Intact casing</text>
        <text x="195" y="20" font-size="13" fill="#153b56" font-weight="700">Clear lens</text>
        <text x="180" y="156" text-anchor="middle" font-size="12" fill="#153b56">Reference sketch: not a real before photo</text>
      </svg>
    </figure>
    <label class="inspection-label" for="draft-camera-observation">What damage do you notice in the footage?</label>
    <textarea
      id="draft-camera-observation"
      :value="modelValue"
      :disabled="disabled"
      rows="3"
      maxlength="280"
      placeholder="I noticed ..."
      @input="$emit('update:modelValue', $event.target.value)"
    ></textarea>
    <details class="inspection-hints">
      <summary>Need a clue?</summary>
      <p>Is there any rust? Are any pieces broken?</p>
    </details>
  </section>
</template>

<style scoped>
.inspection { padding: var(--padding--md); border: var(--border-width--md) solid var(--line--info); border-radius: var(--radius--sm); background: var(--bg--info); color: var(--text); }
.inspection h4 { margin: 0 0 var(--margin--sm); font-weight: var(--font-weight--extrabold); font-size: var(--font-size--base); }
.reference-diagram { margin: 0 0 var(--margin--sm); padding: var(--space--xs); background: var(--bg--card); border-radius: var(--radius--sm); }
.reference-diagram svg { display: block; width: 100%; max-height: 165px; }
.inspection-label { display: block; margin: var(--margin--sm) 0; font-weight: var(--font-weight--extrabold); }
.inspection textarea { width: 100%; min-height: 86px; box-sizing: border-box; padding: var(--padding--md); border: var(--border-width--md) solid var(--line--info); border-radius: var(--radius--sm); background: var(--bg--card); color: var(--text); font: inherit; resize: vertical; }
.inspection textarea:focus-visible { outline: 3px solid var(--line--accent); outline-offset: 2px; }
.inspection-hints { margin-top: var(--margin--md); }
.inspection-hints summary { cursor: pointer; font-weight: var(--font-weight--bold); }
.inspection-hints p { margin: var(--margin--sm) 0 0; font-size: var(--font-size--sm); }
</style>
