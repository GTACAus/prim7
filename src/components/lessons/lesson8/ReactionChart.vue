<script setup>
/*
  Lesson 8: a finished bar graph of reaction time averages, drawn the same
  way as the graph builder (<ReactionGraph>). Used for the worked example.

    <ReactionChart :results="EXAMPLE_RESULTS" title="Average Reaction Time" />

  results: { both: [ms...], left: [...], right: [...] } (reactionTime.js)
*/
import { computed } from "vue";
import { CONDITIONS, average } from "./reactionTime.js";

const props = defineProps({
  results: { type: Object, required: true },
  title: { type: String, default: "Average Reaction Time" },
  xLabel: { type: String, default: "Eye condition" },
  yLabel: { type: String, default: "Reaction time (ms)" },
});

// same geometry as the builder's 640 x 480 graph
const W = 640;
const L = 62;
const R = 12;
const T = 24;
const PH = 412;
const PW = W - L - R;
const MAJOR = 50;
const MINOR = 10;

const bars = computed(() =>
  CONDITIONS.map((c) => ({
    key: c.key,
    label: c.label,
    value: average(props.results[c.key]) ?? 0,
    fill: c.fill,
    stroke: c.colour,
  })),
);

const max = computed(
  () => Math.ceil(Math.max(MAJOR, ...bars.value.map((b) => b.value)) / MAJOR) * MAJOR,
);
const Y = (v) => T + PH * (1 - v / max.value);
const X = (i) => L + (PW * (i + 0.5)) / bars.value.length;
const barWidth = Math.min(90, (PW / CONDITIONS.length) * 0.6);

const minorLines = computed(() =>
  Array.from({ length: max.value / MINOR + 1 }, (_, k) => Y(k * MINOR)),
);
const majorLines = computed(() =>
  Array.from({ length: max.value / MAJOR + 1 }, (_, k) => ({
    v: k * MAJOR,
    y: Y(k * MAJOR),
  })),
);

const ariaLabel = computed(
  () =>
    `Bar graph: ${props.title}. ` +
    bars.value.map((b) => `${b.label} ${b.value} ms`).join(", "),
);
</script>

<template>
  <figure class="reaction-chart">
    <figcaption class="reaction-chart-title">{{ title }}</figcaption>
    <div class="reaction-chart-plot">
      <span class="reaction-chart-ylabel">{{ yLabel }}</span>
      <svg viewBox="0 0 640 490" role="img" :aria-label="ariaLabel">
        <line
          v-for="y in minorLines"
          :key="'minor' + y"
          :x1="L"
          :x2="W - R"
          :y1="y"
          :y2="y"
          stroke="#e4e4e4"
        />
        <template v-for="line in majorLines" :key="'major' + line.v">
          <line :x1="L - 6" :x2="W - R" :y1="line.y" :y2="line.y" stroke="#bdbdbd" />
          <text :x="L - 12" :y="line.y + 5" text-anchor="end" font-size="14">
            {{ line.v }}
          </text>
        </template>
        <g v-for="(bar, i) in bars" :key="bar.key">
          <rect
            :x="X(i) - barWidth / 2"
            :y="Y(bar.value)"
            :width="barWidth"
            :height="T + PH - Y(bar.value)"
            rx="3"
            :fill="bar.fill"
            :stroke="bar.stroke"
            stroke-width="2"
          />
          <text
            :x="X(i)"
            :y="Y(bar.value) - 8"
            text-anchor="middle"
            font-size="16"
          >
            {{ bar.value }}
          </text>
          <text :x="X(i)" :y="T + PH + 22" text-anchor="middle" font-size="14">
            {{ bar.label }}
          </text>
        </g>
        <path
          :d="`M${L} ${T}V${T + PH}H${W - R}`"
          fill="none"
          stroke="var(--line)"
          stroke-width="3"
        />
      </svg>
    </div>
    <p class="reaction-chart-xlabel">{{ xLabel }}</p>
  </figure>
</template>

<style scoped>
.reaction-chart {
  margin: 0;
  padding: var(--padding--lg);

  background: var(--bg--surface);
  border: var(--border--md);
  border-bottom-width: 5px;
  border-radius: var(--radius--md);
}

.reaction-chart-title {
  margin-bottom: var(--margin--sm);
  font-size: 18px;
  font-weight: var(--font-weight--bold);
  text-align: center;
}

.reaction-chart-plot {
  display: grid;
  grid-template-columns: var(--space--xl) minmax(0, 1fr);
  align-items: center;
}

.reaction-chart-ylabel {
  font-weight: var(--font-weight--bold);
  white-space: nowrap;
  writing-mode: vertical-rl;
  transform: rotate(180deg);
  justify-self: center;
}

.reaction-chart svg {
  display: block;
  width: 100%;
  height: auto;
}

.reaction-chart svg text {
  fill: var(--text);
  font-weight: var(--font-weight--bold);
}

.reaction-chart-xlabel {
  margin: 0;
  padding-left: var(--padding--xl);
  font-weight: var(--font-weight--bold);
  text-align: center;
}
</style>
