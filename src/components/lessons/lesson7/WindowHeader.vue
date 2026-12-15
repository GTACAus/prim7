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
  <div class="mission-window-bar" :class="{ light, center, 'surface--light': light }">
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
  gap: 14px;
  padding: 10px 13px;
  background: var(--mission-bg-alt);
  border-bottom: 3px solid var(--mission-border);
}

.mission-window-bar strong {
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

/* the title sits in the middle of the whole bar, whatever the dots take up */
.mission-window-bar.center strong {
  position: absolute;
  left: 50%;
  translate: -50% 0;
  white-space: nowrap;
}

.mission-window-bar.light {
  padding: 7px 12px;
  background: #aee0f7;
  border-bottom: 3px solid var(--line);
  color: var(--text);
}

.mission-window-bar.light strong {
  font-family: "Share Tech Mono", "Courier New", monospace;
  font-size: 0.9rem;
  font-weight: 700;
  letter-spacing: 0.06em;
}

.window-dots {
  display: flex;
  gap: 5px;
}

.window-dots span {
  width: 12px;
  height: 12px;
  border: 2px solid var(--mission-border);
  border-radius: 50%;
  background: var(--orange);
}

.window-dots span:nth-child(2) {
  background: var(--yellow);
}
.window-dots span:nth-child(3) {
  background: var(--green);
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
