<script setup>
/* A short worked example: the same generic drawing needs a label to be understood. */
</script>

<template>
  <aside class="label-example" data-theme="light" aria-label="Worked example showing why scientific labels matter">
    <h4>Why add labels?</h4>
    <div class="label-example-pair">
      <figure v-for="liquid in ['Water', 'Oil']" :key="liquid">
        <svg viewBox="0 0 120 112" role="img" :aria-label="'Simple jar drawing labelled ' + liquid">
          <path d="M26 16H94V97Q94 102 88 102H32Q26 102 26 97Z" fill="none" stroke="#25465c" stroke-width="4" stroke-linejoin="round" />
          <path d="M27 57Q35 52 43 57T59 57T75 57T93 57" fill="none" stroke="#4b94b9" stroke-width="3" />
          <path d="M27 18H93" stroke="#25465c" stroke-width="7" stroke-linecap="round" />
        </svg>
        <figcaption>{{ liquid }}</figcaption>
      </figure>
    </div>
    <p>Same simple drawing. The <strong>label</strong> tells others what's in each jar.</p>
  </aside>
</template>

<style scoped>
.label-example { margin: var(--margin--md) 0 var(--margin--lg); padding: var(--padding--md) var(--padding--lg); border: var(--border-width--md) solid var(--line--info); border-radius: var(--radius--sm); background: var(--bg--info); color: var(--text); }
.label-example h4 { margin: 0 0 var(--margin--sm); font-size: var(--font-size--base); font-weight: var(--font-weight--extrabold); }
.label-example-pair { display: flex; justify-content: center; gap: var(--space--md); flex-wrap: wrap; }
.label-example figure { margin: 0; width: min(138px, 43%); text-align: center; }
.label-example svg { display: block; width: 100%; height: 100px; }
.label-example figcaption { font-size: var(--font-size--sm); font-weight: var(--font-weight--extrabold); }
.label-example p { margin: var(--margin--sm) 0 0; font-size: var(--font-size--sm); text-align: center; }
</style>
