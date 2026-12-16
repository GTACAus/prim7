<script setup>
/*
  Pre-task closing brainstorm: a centre question with a branch for each
  physical condition, each collecting answers.

    <FinalBrainstorm id="finalBrainstormActivity" prompt="..." :branches="[{ key, title, placeholder }]" />
*/
import InputResponse from '@/components/activities/InputResponse.vue'
import ResponseBox from '@/components/activities/ResponseBox.vue'
import Card from '@/components/ui/Card.vue'

defineProps({
  prompt: { type: String, required: true },
  branches: { type: Array, required: true },
})
</script>

<template>
  <Card
    class="final-brainstorm-box"
    :background="{ color: 'bg--highlight--strong' }"
    margin="0"
  >
    <InputResponse class="final-brainstorm-grid">
      <Card
        class="final-brainstorm-centre"
        :background="{ color: 'bg--accent--strong' }"
        :text="{ color: 'text--on-accent' }"
        :shadow="{ size: 'sm' }"
        :border="{ radius: 'md' }"
        padding="lg xl"
        margin="0"
      >
        {{ prompt }}
      </Card>

      <Card
        v-for="branch in branches"
        :key="branch.key"
        class="final-branch"
        :background="{ color: 'bg--card' }"
        :shadow="{ size: 'sm' }"
        :border="{ radius: 'md' }"
        padding="lg"
        margin="0"
      >
        <ResponseBox
          :group-key="branch.key"
          :input-id="'final-' + branch.key + '-input'"
          :placeholder="branch.placeholder"
          row-class="final-input-row"
          add-label="Add"
          list-tag="ul"
          list-class="final-answer-list"
          :list-id="'final-' + branch.key + '-list'"
        >
          <h3>{{ branch.title }}</h3>
        </ResponseBox>
      </Card>
    </InputResponse>
  </Card>
</template>

<style scoped>

.final-brainstorm-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space--lg);
}

.final-brainstorm-centre {
  grid-column: 1 / -1;
  text-align: center;
  font-weight: var(--font-weight--bold);
}

.final-branch {
  width: 100%;
}

.final-branch :deep(h3) {
  margin: 0 0 var(--margin--md);
  text-align: left;
  color: var(--text--accent);
  text-transform: uppercase;
}
</style>
