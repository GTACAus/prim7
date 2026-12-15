<script setup>
import Grid from "../layout/Grid.vue";
import Card from "../ui/Card.vue";

// Shared look of the three cards; each adds its own accent colour.
const CARD = {
  eyebrow: { size: "xs" },
  border: { width: "lg", radius: "md" },
  shadow: { size: "sm" },
};
</script>

<template>
  <Grid :cols="3" gap="lg" class="variable-type-grid">
    <Card
      v-bind="CARD"
      class="variable-type-card"
      :accent="{ color: 'variable--independent', top: 'xl' }"
    >
      <template #eyebrow>Change</template>
      <h3>Independent variable</h3>
      <p>
        Does this <strong>cause</strong> an effect on another
        <strong>variable</strong>?
      </p>
    </Card>
    <Card
      v-bind="CARD"
      class="variable-type-card"
      :accent="{ color: 'variable--dependent', top: 'xl' }"
    >
      <template #eyebrow>Measure</template>
      <h3>Dependent variable</h3>
      <p>
        To observe the <strong>effect</strong> caused by the thing you change.
      </p>
    </Card>
    <Card
      v-bind="CARD"
      class="variable-type-card"
      :accent="{ color: 'variable--controlled', top: 'xl' }"
    >
      <template #eyebrow>Keep the same</template>
      <h3>Controlled variables</h3>
      <p>
        Be sure that the <strong>effect</strong> you measure can only be
        <strong>caused</strong> by the thing you change.
      </p>
    </Card>
  </Grid>
</template>

<style scoped>
.variable-type-card h3 {
  margin: 0 0 var(--margin--sm);
  color: var(--text);
  font-size: var(--font-size--lg);
}

.variable-type-card p {
  margin: 0;
  color: var(--text--muted);
  line-height: 1.55;
}
</style>
