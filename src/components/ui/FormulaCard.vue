<script setup>
/*
  FormulaCard: the stack of FormulaSteps (lessons 2-6 intros).
    <FormulaCard><FormulaStep :number="1">...</FormulaStep></FormulaCard>
*/
</script>

<template>
  <div class="formula-card"><slot /></div>
</template>

<style scoped>
:where(.formula-card) {
  display: grid;
  gap: var(--space--sm);
  margin-top: var(--margin--lg);
}
</style>
