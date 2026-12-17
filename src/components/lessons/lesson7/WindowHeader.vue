<script setup>
/*
  Title bar of a little "window": the three traffic-light dots on the left,
  then the title (prop or default slot).

    <WindowHeader>Expedition Log // Mission 2</WindowHeader>
    <WindowHeader light center title="Symbols" />

  light:  pale blue bar with dark text (for white windows)
  center: centre the title in the bar
*/
defineProps({
  title: { type: String, default: "" },
  dots: { type: Boolean, default: true },
  light: { type: Boolean, default: false },
  center: { type: Boolean, default: false },
});
</script>

<template>
  <div class="mission-window-bar" :class="{ light, center }" :data-theme="light ? 'light' : null">
    <div v-if="dots" class="window-dots" aria-hidden="true">
      <span></span><span></span><span></span>
    </div>
    <strong>
      <slot>{{ title }}</slot>
    </strong>
  </div>
</template>

<style scoped>
.mission-window-bar {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space--lg);
  padding: var(--padding--md);
  background: var(--bg--card--alt);
  border-bottom: var(--border-width--lg) solid var(--line);
}

.mission-window-bar strong {
  font-size: var(--font-size--sm);
  text-transform: uppercase;
  letter-spacing: var(--letter-spacing--sm);
}

/* the title sits in the middle of the whole bar, whatever the dots take up */
.mission-window-bar.center strong {
  position: absolute;
  left: 50%;
  translate: -50% 0;
  white-space: nowrap;
}

.mission-window-bar.light {
  padding: var(--padding--sm) var(--padding--md);
  background: #aee0f7;
  border-bottom: var(--border--lg);
  color: var(--text);
}

.mission-window-bar.light strong {
  font-family: "Share Tech Mono", "Courier New", monospace;
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--bold);
  letter-spacing: var(--letter-spacing--sm);
}

.window-dots {
  display: flex;
  gap: var(--space--xs);
}

.window-dots span {
  width: 12px;
  height: 12px;
  border: var(--border-width--md) solid var(--line);
  border-radius: var(--radius--round);
  background: var(--line--danger);
}

.window-dots span:nth-child(2) {
  background: var(--line--highlight);
}
.window-dots span:nth-child(3) {
  background: var(--line--success);
}

.light .window-dots span {
  width: 14px;
  height: 14px;
  border-color: var(--line);
}

.light .window-dots span:nth-child(1) {
  background: #f5a3a3;
}
.light .window-dots span:nth-child(2) {
  background: #ffe53b;
}
.light .window-dots span:nth-child(3) {
  background: #2bd44a;
}
</style>
