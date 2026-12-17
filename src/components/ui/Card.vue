<script setup>
import { computed } from "vue";
import StyledUIComponent from "./StyledUIComponent.vue";
import { resolveToken } from "@/utils/cssTokens.js";

/*
  Card: lesson cards, content boxes, feedback boxes...
  A StyledUIComponent with a card's defaults (white, large radius, drop
  shadow, padded) plus an optional eyebrow. Takes every StyledUIComponent
  style prop (text, background, border, shadow, accent, padding, margin, tag).

    <Card
      :eyebrow="{ content: 'Change', color: 'text--accent', size: 'sm' }"
      :background="{ color: 'bg--highlight' }"
      :accent="{ color: 'line--accent', top: 'xl' }"
    >
      ...
    </Card>

  The eyebrow can also be a slot: <template #eyebrow>Change</template>
*/
const props = defineProps({
  eyebrow: { type: Object, default: () => ({}) }, // { content, color, size }
});

const eyebrowStyle = computed(() => {
  const style = {
    "--eyebrow-color": resolveToken(props.eyebrow.color, { property: "color" }),
    "--eyebrow-size": resolveToken(props.eyebrow.size, {
      prefix: "font-size",
      property: "font-size",
    }),
  };
  return Object.fromEntries(
    Object.entries(style).filter(([, value]) => value !== undefined),
  );
});
</script>

<template>
  <StyledUIComponent class="card" :style="eyebrowStyle">
    <div v-if="$slots.eyebrow || eyebrow.content" class="eyebrow">
      <slot name="eyebrow">{{ eyebrow.content }}</slot>
    </div>
    <slot />
  </StyledUIComponent>
</template>

<style scoped>
.card {
  /* Card defaults (see StyledUIComponent for the full list). */
  --ui-font-size: var(--font-size--base);
  --ui-bg: var(--bg--card);
  --ui-radius: var(--radius--lg);
  --ui-shadow: var(--shadow--md);
  --ui-padding: var(--padding--xl);
  --ui-margin: 0 0 var(--margin--xl);

  --eyebrow-color: var(--text--accent);
  --eyebrow-size: var(--font-size--sm);
}

/* Real properties sit in :where() so a caller's class always overrides them. */
:where(.card) {
  display: block;
}

/* A card on a card (e.g. inside a Section) is an inset surface. */
.card .card {
  --ui-bg: var(--bg--surface);
}

.card .eyebrow :deep(*),
.card .eyebrow {
  margin: 0 0 var(--margin--sm);

  color: var(--eyebrow-color);

  font-size: var(--eyebrow-size);
  font-weight: var(--font-weight--bold);
  letter-spacing: var(--letter-spacing--sm);
  text-transform: uppercase;
}
</style>
