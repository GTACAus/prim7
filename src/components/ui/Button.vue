<script setup>
import { computed, useAttrs } from "vue";
import { RouterLink } from "vue-router";

const props = defineProps({
  symbol: String,
  content: String,
  // route to go to, e.g. to="/lesson2". Renders a <RouterLink> (no page reload).
  to: String,
  isDelete: Boolean,
  isReset: Boolean,
  symbolClass: { type: String, default: "" },
});

const attrs = useAttrs();

// A route (to) is a <RouterLink>, a plain href (e.g. "#", a file) an <a>,
// and anything else a button.
const tag = computed(() => {
  if (props.to) return RouterLink;
  if (attrs.href != null) return "a";
  return "button";
});
</script>

<template>
  <component
    :is="tag"
    :to="to || undefined"
    :type="tag === 'button' ? 'button' : undefined"
    class="ui-button"
    :class="{ 'delete-answer': isDelete, 'reset-btn': isReset }"
  >
    <p
      v-if="symbol && !isDelete && !isReset"
      class="bounce-symbol"
      :class="symbolClass"
    >
      {{ symbol }}
    </p>
    <slot v-if="!isDelete && !isReset">{{ content }}</slot>
    <p v-if="isDelete">&times;</p>
    <p v-if="!isDelete && isReset">Reset</p>
  </component>
</template>

<style scoped>
:where(button, a) {
  --padding: var(--padding--md) var(--padding--lg);
  --background: var(--green);
  --color: white;
  --border: var(--border--md);
  --border-radius: var(--radius--sm);
  --box-shadow-size: var(--box-shadow--size--sm);
  --box-shadow: 0 var(--box-shadow-size) 0 var(--line);
  --font-weight: 700;

  --background-hover: var(--purple);
  --color-hover: var(--color);
  --translate-amount-hover: -2px;

  /* Automatically adjust the box-shadow based on how much the button translates */
  --box-shadow-hover: 0
    calc(var(--box-shadow-size) + abs(var(--translate-amount-hover))) 0
    var(--line);

  --border-color-hover: var(--border);

  --background-active: var(--mint);
  --color-active: var(--color);
  --translate-amount-active: 3px;
  --box-shadow-active: none;
  --border-color-active: var(--border);

  --animation: var(--animation-pop-in);

  padding: var(--padding);
  width: var(--width, auto);
  height: var(--height, auto);

  display: var(--display, inline-block);

  background: var(--background);
  color: var(--color);
  border: var(--border);
  border-radius: var(--border-radius);
  box-shadow: var(--box-shadow);
  font-weight: var(--font-weight);
  font-size: var(--font-size);
  text-decoration: none;
  cursor: pointer;
  animation: var(--animation);

  transition:
    color 0.15s ease,
    transform 0.15s ease,
    box-shadow 0.15s ease,
    background 0.15s ease;
}

:where(button, a) p {
  margin: 0;
}

.delete-answer {
  --background: var(--soft-orange);
  --color: var(--text);
  --box-shadow: none;
  --border: var(--border--md);
  --border-radius: var(--radius--round);
  --padding: 0;
  --width: 26px;
  --height: 26px;
  --display: grid;
  --font-weight: 700;

  --background-hover: var(--orange);
  --color-hover: var(--paper);

  flex-shrink: 0;
  line-height: 1;
  place-items: center;
}

.watch-video-button {
  display: flex;
  gap: var(--space--xs);
  align-items: center;
  --color: var(--charcoal);
  --background: var(--soft-green);
  --padding: var(--padding--xs);

  --background-hover: var(--soft-yellow);
  --color-hover: var(--charcoal);
}

:is(button, a):hover {
  background: var(--background-hover);
  transform: translateY(var(--translate-amount-hover));
  box-shadow: var(--box-shadow-hover);
}

:where(button:disabled, a[aria-disabled="true"]) {
  opacity: var(--opacity--medium);
  cursor: not-allowed;
  pointer-events: none;
  transform: none;
  box-shadow: var(--box-shadow--sm);
}

:is(button, a):active,
:is(button, a)[aria-checked="true"],
:is(button, a).selected,
:is(button, a).active {
  background: var(--background-active);
  transform: translateY(var(--translate-amount-active));
  box-shadow: var(--box-shadow-active);
  border-color: var(--border-color-active);
}

/* Text colour for hover/active sits in zero-specificity :where() rules, like
   the default colour, so a plain `color: ...` set on a button keeps applying in
   every state. --color-hover/--color-active only matter when you set them, and
   default to the button's own --color. */
:where(button:hover, a:hover) {
  color: var(--color-hover);
}

:where(
  button:active,
  a:active,
  button[aria-checked="true"],
  a[aria-checked="true"],
  button.selected,
  a.selected,
  button.active,
  a.active
) {
  color: var(--color-active);
}

:is(button, a):focus-visible {
  border: 4px solid var(--purple);
}

.reset-btn {
  --background: var(--orange);
  --background-hover: var(--button-hover);

  --background-active: var(--button-hover);
  --border-color-active: var(--charcoal);
}

.bounce-symbol {
  display: inline-block;
  margin: 0px;
}

:is(button, a):hover .bounce-symbol {
  animation: hoverSymbolBounce 0.5s ease;
}

@keyframes hoverSymbolBounce {
  0% {
    transform: translateY(0);
  }
  30% {
    transform: translateY(-6px);
  }
  60% {
    transform: translateY(2px);
  }
  100% {
    transform: translateY(0);
  }
}
</style>
