<script setup>
/*
  Lesson 8: nerve impulse speed. A signal travels along the nerves from the
  eye (1) to the brain (2) to the hand (3), drawn on a canvas over the body
  outline, with a clock counting up to 218 ms.

    <NerveImpulse />

  "Slow" plays it over 3 seconds (the clock still counts to 218 ms);
  "Real speed" plays it in 218 ms. It plays once when it scrolls into view.
  With reduced motion the finished path is shown without animating.
*/
import { onBeforeUnmount, onMounted, ref } from "vue";
import bodyImg from "@/assets/lesson8/nerve-body.png";
import { NERVE_PATH as PATH } from "./nervePath.js";
import Button from "@/components/ui/Button.vue";
import Card from "@/components/ui/Card.vue";
import Grid from "@/components/layout/Grid.vue";
import NumberBadge from "@/components/ui/NumberBadge.vue";

const W = 600; // the body image's own size
const H = 732;
const REAL_MS = 218;
const DURATION = { slow: 3000, fast: REAL_MS };

const mode = ref("slow");
const shownMs = ref(0);
const canvas = ref(null);

let ctx = null;
let raf = 0;
let t0 = 0;
let tEnd = 0;
let done = false;
let last = { t: 0, fade: 1 };
let observer = null;
let resizeObserver = null;
const reduceMotion =
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const pt = (i) => PATH[Math.max(0, Math.min(PATH.length - 1, i))];

function draw(t, fade = 1) {
  const cv = canvas.value;
  if (!ctx || !cv) return;
  const s = cv.width / W;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // the nerve route, faint
  ctx.strokeStyle = "rgba(10,111,194,0.35)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  PATH.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();

  // the signal and its fading trail
  const n = PATH.length;
  const head = Math.floor(t * (n - 1));
  const lo = Math.max(0, head - Math.round(n * 0.18));
  if (fade > 0) {
    for (let i = lo; i <= head; i++) {
      const a = head === lo ? 1 : (i - lo) / Math.max(1, head - lo);
      const [x, y] = pt(i);
      ctx.fillStyle = `rgba(0,200,255,${0.22 * a * fade})`;
      ctx.beginPath();
      ctx.arc(x, y, 3 + 7 * a, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(0,140,225,${a * fade})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.2 + 2.6 * a, 0, Math.PI * 2);
      ctx.fill();
    }
    const [hx, hy] = pt(head);
    ctx.fillStyle = `rgba(255,230,60,${0.45 * fade})`;
    ctx.beginPath();
    ctx.arc(hx, hy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255,208,0,${fade})`;
    ctx.strokeStyle = `rgba(255,255,255,${fade})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hx, hy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  last = { t, fade };
}

// a burst at the hand once the signal arrives (k: 0 -> 1)
function flash(k) {
  const [x, y] = pt(PATH.length - 1);
  ctx.fillStyle = `rgba(255,215,0,${0.55 * (1 - k)})`;
  ctx.beginPath();
  ctx.arc(x, y, 10 + 34 * k, 0, Math.PI * 2);
  ctx.fill();
}

// the slow version eases in and out a little so it's easy to follow
const ease = (x) =>
  mode.value === "slow" ? x * x * (3 - 2 * x) * 0.3 + x * 0.7 : x;

function frame(now) {
  const elapsed = now - t0;
  const t = Math.min(1, elapsed / DURATION[mode.value]);
  draw(ease(t), done ? Math.max(0, 1 - (now - tEnd) / 900) : 1);
  if (!done) {
    shownMs.value = Math.round(
      mode.value === "slow" ? t * REAL_MS : Math.min(elapsed, REAL_MS),
    );
    if (t >= 1) {
      done = true;
      tEnd = now;
      shownMs.value = REAL_MS;
    }
  } else {
    const k = (now - tEnd) / 900;
    if (k < 1) flash(k);
  }
  if (!done || now - tEnd < 900) raf = requestAnimationFrame(frame);
}

function play() {
  cancelAnimationFrame(raf);
  done = false;
  if (reduceMotion) {
    draw(1, 1);
    shownMs.value = REAL_MS;
    return;
  }
  shownMs.value = 0;
  t0 = performance.now() + 250; // a short pause before it sets off
  raf = requestAnimationFrame(function wait(now) {
    if (now < t0) raf = requestAnimationFrame(wait);
    else frame(now);
  });
}

function setMode(m) {
  mode.value = m;
  play();
}

function size() {
  const cv = canvas.value;
  if (!cv) return;
  // layout size, not getBoundingClientRect(): that shrinks while the section
  // pops in (a transform), leaving a blurry, too-small drawing
  const d = window.devicePixelRatio || 1;
  cv.width = cv.clientWidth * d;
  cv.height = cv.clientHeight * d;
  draw(last.t, last.fade);
}

onMounted(() => {
  ctx = canvas.value.getContext("2d");
  size();
  resizeObserver = new ResizeObserver(size);
  resizeObserver.observe(canvas.value);
  // play the first time it comes into view (it may start in a locked section)
  observer = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      observer.disconnect();
      play();
    }
  });
  observer.observe(canvas.value);
});

onBeforeUnmount(() => {
  cancelAnimationFrame(raf);
  observer?.disconnect();
  resizeObserver?.disconnect();
});
</script>

<template>
  <Card
    class="nerve-impulse"
    :background="{ color: 'bg--surface' }"
    :border="{ radius: 'md' }"
    :shadow="{ size: 'sm' }"
    margin="0 0 lg 0"
    padding="xl"
  >
    <Grid cols="minmax(0, 420px) minmax(0, 1fr)" gap="2xl" align="start">
      <div>
        <h3 class="nerve-title">Nerve impulse speed</h3>
        <p class="nerve-lede">
          Follow one signal from the eye, to the brain, to the hand. Then see
          how long the whole trip takes for an average young adult.
        </p>
        <div class="nerve-fig">
          <img
            :src="bodyImg"
            alt="Human body outline with nerves. The eye is labelled 1, the brain 2 and the hand 3."
          />
          <canvas ref="canvas" aria-hidden="true"></canvas>
        </div>
      </div>

      <div class="nerve-panel">
        <div
          class="nerve-modes pdf-exclude"
          role="group"
          aria-label="Animation speed"
        >
          <Button :aria-pressed="mode === 'slow'" @click="setMode('slow')">
            Slow<small>Teaching speed, 3 seconds</small>
          </Button>
          <Button :aria-pressed="mode === 'fast'" @click="setMode('fast')">
            Real speed<small>218 milliseconds</small>
          </Button>
        </div>
        <Button class="nerve-play pdf-exclude" @click="play">
          Play again
        </Button>

        <div class="nerve-clock" aria-live="polite">
          <div class="nerve-clock-label">Time for the signal</div>
          <div class="nerve-clock-value">{{ shownMs }}<span>ms</span></div>
          <div class="nerve-clock-sub">
            {{
              mode === "slow"
                ? "Slowed down about 14 times so you can follow it."
                : "This is how fast it really is. Blink and you miss it!"
            }}
          </div>
        </div>

        <ol class="nerve-steps">
          <li>
            <NumberBadge size="sm" :background="{ color: 'bg--card' }"
              >1</NumberBadge
            >
            <span>The eye sees the light.</span>
          </li>
          <li>
            <NumberBadge size="sm" :background="{ color: 'bg--card' }"
              >2</NumberBadge
            >
            <span>The brain decides to move.</span>
          </li>
          <li>
            <NumberBadge size="sm" :background="{ color: 'bg--card' }"
              >3</NumberBadge
            >
            <span>The hand moves.</span>
          </li>
        </ol>

        <p class="nerve-note">
          218 ms is the average simple reaction time of adults aged 18 to 24 in
          a study of 1,469 volunteers (Woods and others, 2015). It covers the
          whole trip: seeing, deciding and moving. Reaction times in other age
          groups and in children can differ.
        </p>
      </div>
    </Grid>
  </Card>
</template>

<style scoped>
.nerve-impulse {
  --nerve-accent: var(--bg--info--strong);
  --nerve-chip: var(--bg--info);
  --nerve-line: var(--line);
  --text-color: var(--text--muted);
}

.nerve-title {
  margin: 0 0 var(--margin--sm);
  font-size: clamp(1.4rem, 3.4vw, 1.9rem);
  line-height: 1.1;
}

.nerve-lede {
  max-width: 46ch;
  margin: 0 0 var(--margin--xl);
  color: var(--text--muted);
}

.nerve-fig {
  position: relative;
  aspect-ratio: 600 / 732;
  padding: var(--padding--sm);

  background: var(--bg--surface);
  border: var(--border-width--sm) solid var(--nerve-line);
  border-radius: var(--radius--sm);
}

.nerve-fig img,
.nerve-fig canvas {
  position: absolute;
  inset: 8px;
  display: block;
  width: calc(100% - 16px);
  height: calc(100% - 16px);
}

.nerve-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space--xl);
  min-width: 0;
}

.nerve-modes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space--sm);
}

.nerve-modes button {
  flex: 1 1 180px;
  min-height: 48px;
  padding: var(--padding--md) var(--padding--lg);

  background: var(--nerve-chip);
  color: inherit;
  border: var(--border-width--sm) solid var(--nerve-line);
  border-radius: var(--radius--sm);

  font: inherit;
  font-weight: var(--font-weight--semibold);
  text-align: left;
  cursor: pointer;
}

.nerve-modes button small {
  display: block;
  color: var(--text--muted);
  font-size: var(--font-size--sm);
  font-weight: var(--font-weight--regular);
}

.nerve-modes button[aria-pressed="true"] {
  background: var(--nerve-accent);
  border-color: var(--nerve-accent);
}

.nerve-modes button[aria-pressed="true"] small {
  color: inherit;
  opacity: 0.85;
}

.nerve-impulse button:focus-visible {
  outline: 3px solid var(--nerve-accent);
  outline-offset: 2px;
}

.nerve-play {
  align-self: flex-start;
  min-height: 48px;
  padding: var(--padding--lg) var(--padding--xl);

  background: var(--bg--inverse);
  color: var(--text--inverse);
  --button-bg-active: var(--bg--accent--strong);
  border-radius: var(--radius--sm);

  font: inherit;
  font-weight: var(--font-weight--semibold);
  cursor: pointer;
}

.nerve-clock {
  padding-top: var(--padding--lg);
  border-top: var(--border-width--sm) solid var(--nerve-line);
}

.nerve-clock-label {
  color: var(--text--muted);
  font-size: var(--font-size--sm);
  letter-spacing: var(--letter-spacing--sm);
  text-transform: uppercase;
}

.nerve-clock-value {
  font-size: clamp(2.6rem, 9vw, 3.6rem);
  font-weight: var(--font-weight--bold);
  font-variant-numeric: tabular-nums;
  line-height: 1.1;
}

.nerve-clock-value span {
  margin-left: var(--margin--sm);
  color: var(--text--muted);
  font-size: 0.45em;
  font-weight: var(--font-weight--medium);
}

.nerve-clock-sub {
  min-height: 1.5em;
  color: var(--text--muted);
}

.nerve-steps {
  display: grid;
  gap: var(--space--sm);
  margin: 0;
  padding: 0;
  list-style: none;
}

.nerve-steps li {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: var(--space--md);
  align-items: center;
}

.nerve-note {
  max-width: 52ch;
  margin: 0;
  color: var(--text--muted);
  font-size: var(--font-size--sm);
}

@media (max-width: 760px) {
  .nerve-impulse {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space--xl);
    padding: var(--padding--lg);
  }

  .nerve-fig {
    max-width: 420px;
  }
}
</style>
