<script setup>
/*
  Pre-task "See, Think, Wonder" box: one column per group, each with a prompt,
  an input and the list of answers.

    <ThinkBox id="watchStwActivity" :groups="[{ key, title, prompt, placeholder }]" />

  Built on <InputResponse>; every group needs at least one answer.
*/
import InputResponse from "./InputResponse.vue";
import ResponseBox from "./ResponseBox.vue";

defineProps({
  groups: { type: Array, required: true },
});
</script>

<template>
  <InputResponse class="think-box">
    <ResponseBox
      v-for="group in groups"
      :key="group.key"
      class="stw-column"
      :group-key="group.key"
      :min="1"
      :input-id="group.key + 'Input'"
      :placeholder="group.placeholder"
      row-class="stw-input-row"
      add-label="Add"
      list-tag="ul"
      list-class="stw-list"
      :list-id="group.key + 'List'"
    >
      <h3>{{ group.title }}</h3>
      <p>{{ group.prompt }}</p>
    </ResponseBox>
  </InputResponse>
</template>

<style scoped>
.think-box {
  min-height: 500px;
  background: var(--bg--highlight);
  border: var(--border--md);
  border-radius: var(--radius--md);
  padding: 0;
  color: var(--text--muted);
  overflow: hidden;
  box-shadow: var(--shadow--md);
}

.stw-column {
  padding: var(--padding--lg);
  border-bottom: var(--border-width--md) dashed var(--text--muted);
}

.stw-column:last-child {
  border-bottom: none;
}

.stw-column :deep(h3) {
  margin: 0 0 var(--margin--sm);
  color: var(--text--accent);
  font-size: var(--font-size--base);
  font-weight: var(--font-weight--bold);
  text-transform: uppercase;
}

.stw-column :deep(p) {
  margin: 0 0 var(--margin--md);
  font-size: var(--font-size--sm);
  color: var(--text--muted);
}

:deep(.stw-list) {
  color: var(--text);
  font-size: var(--font-size--base);
  line-height: 1.5;
}
</style>
