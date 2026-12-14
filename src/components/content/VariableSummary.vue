<script setup>
import Grid from "../layout/Grid.vue";
import ContentBox from "../ui/ContentBox.vue";
</script>

<template>
  <Grid :cols="3" gap="lg" class="variable-type-grid">
    <ContentBox class="variable-type-card independent">
      <template #eyebrow>Change</template>
      <h3>Independent variable</h3>
      <p>
        Does this <strong>cause</strong> an effect on another
        <strong>variable</strong>?
      </p>
    </ContentBox>
    <ContentBox class="variable-type-card dependent">
      <template #eyebrow>Measure</template>
      <h3>Dependent variable</h3>
      <p>
        To observe the <strong>effect</strong> caused by the thing you change.
      </p>
    </ContentBox>
    <ContentBox class="variable-type-card controlled">
      <template #eyebrow>Keep the same</template>
      <h3>Controlled variables</h3>
      <p>
        Be sure that the <strong>effect</strong> you measure can only be
        <strong>caused</strong> by the thing you change.
      </p>
    </ContentBox>
  </Grid>
</template>

<style scoped>
.variable-type-card {
  padding: 22px;
  border: 3px solid var(--line);
  border-radius: 22px;
  box-shadow: var(--shadow--sm);
  background: var(--paper);
}

.variable-type-card h3 {
  margin: 0 0 8px;
  color: var(--text);
  font-size: 1.2rem;
}

.variable-type-card p {
  margin: 0;
  color: var(--text--muted);
  line-height: 1.55;
}

.variable-type-card.independent {
  border-top: 10px solid var(--yellow);
  background: white;
}

.variable-type-card.dependent {
  border-top: 10px solid var(--purple);
  background: white;
}

.variable-type-card.controlled {
  border-top: 10px solid var(--green);
  background: white;
}
</style>
