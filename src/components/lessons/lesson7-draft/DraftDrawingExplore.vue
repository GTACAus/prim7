<script setup>
/**
 * Exploration before modelling: a single familiar fair test using two balls
 * on equal ramps. Teachers can read responses for prior understanding.
 * No exact-match marking; the stage completion only requires a response.
 */
defineProps({
  modelValue: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
});
defineEmits(['update:modelValue']);
</script>

<template>
  <section class="drawing-explore">
    <p class="explore-context">Scientists draw their setups so a test can be repeated. Look at this example of a <strong>fair test with rolling balls</strong>.</p>
    <figure class="example-card" data-theme="light">
      <svg viewBox="0 0 750 340" role="img" aria-labelledby="ramp-title ramp-description">
        <title id="ramp-title">Two balls rolling down identical ramps</title>
        <desc id="ramp-description">A small ball and a larger ball roll from the same starting position down ramps of equal height and angle. Labels name the balls, ramps, starting points and distance travelled.</desc>
        <g fill="#1a3f54" font-family="Arial, sans-serif" font-size="19">
          <text x="184" y="34" text-anchor="middle" font-weight="700">Test A: small ball</text>
          <text x="568" y="34" text-anchor="middle" font-weight="700">Test B: large ball</text>
          <text x="375" y="320" text-anchor="middle" font-size="16" font-weight="700">What changes? Ball size. What stays the same? The ramps and starting points.</text>
        </g>
        <g fill="none" stroke="#273f4f" stroke-width="4" stroke-linejoin="round">
          <path d="M18 263H350M401 263H732" />
          <path d="M42 154L236 254H42Z" />
          <path d="M426 154L620 254H426Z" />
          <path d="M240 154H256M624 154H640" stroke="#4b879b" stroke-dasharray="5 5" />
        </g>
        <circle cx="74" cy="159" r="12" fill="white" stroke="#273f4f" stroke-width="4" />
        <circle cx="458" cy="149" r="21" fill="white" stroke="#273f4f" stroke-width="4" />
        <g fill="none" stroke="#4281a1" stroke-width="2.5">
          <path d="M74 145L54 82H8M455 131L442 82H391" />
          <path d="M180 225L273 116H348M563 225L650 116H734" />
          <path d="M236 265V283H338V265M620 265V283H723V265" />
        </g>
        <g fill="#184861" font-family="Arial, sans-serif" font-size="17" font-weight="600">
          <text x="16" y="87">Small ball</text><text x="397" y="87">Large ball</text>
          <text x="274" y="110">Ramp</text><text x="654" y="110">Ramp</text>
          <text x="235" y="303" font-size="15">Distance rolled</text><text x="618" y="303" font-size="15">Distance rolled</text>
        </g>
        <g stroke="#bd6632" stroke-width="3" stroke-dasharray="5 4"><path d="M42 182H85M426 182H469" /></g>
        <g fill="#a1572d" font-family="Arial, sans-serif" font-size="13"><text x="94" y="201">Start</text><text x="478" y="201">Start</text></g>
      </svg>
      <figcaption>Example: How does changing the size of a ball affect the distance it rolls?</figcaption>
    </figure>
    <label class="explore-question" for="draft-drawing-noticing">Has this drawing followed the checklist? What do you notice?</label>
    <textarea id="draft-drawing-noticing" data-theme="light" :value="modelValue" :disabled="disabled" rows="3" maxlength="350" placeholder="I notice ..." @input="$emit('update:modelValue', $event.target.value)"></textarea>
  </section>
</template>

<style scoped>
.drawing-explore { color: var(--text); }
.explore-context { margin: 0 0 12px; color: var(--text); line-height: 1.5; }
.example-card { background: var(--bg--card); color: var(--text); padding: 12px; border-radius: 12px; border: 2px solid var(--line--info); margin: 12px 0 20px; min-width: 0; }
.example-card svg { display: block; width: 100%; height: auto; }
.example-card figcaption { text-align: center; font-size: .9rem; font-weight: 700; margin-top: 8px; }
.explore-question { display: block; font-weight: 800; margin-bottom: 9px; color: var(--text); }
.drawing-explore textarea { box-sizing: border-box; width: 100%; border: 2px solid var(--line--info); border-radius: 10px; padding: 12px; font: inherit; color: var(--text); background: var(--bg--card); resize: vertical; }
.drawing-explore textarea:focus-visible { outline: 3px solid var(--line--highlight); outline-offset: 3px; }
@media (max-width: 760px) { .example-card { padding: 6px; } .example-card figcaption { font-size: .8rem; } }
</style>
