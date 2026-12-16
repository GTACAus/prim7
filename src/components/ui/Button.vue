<script setup>
import { computed, useAttrs } from "vue";
import { RouterLink } from "vue-router";
import StyledUIComponent from "./StyledUIComponent.vue";

/*
  Button: every clickable button or button-styled link.
  A StyledUIComponent with button defaults (green, white bold text, small
  radius, small shadow) plus hover / pressed states. Takes every
  StyledUIComponent style prop (text, background, border, shadow, accent,
  padding, margin).

    <Button @click="check">Check</Button>
    <Button symbol="▶" @click="play">Watch</Button>
    <Button to="/lesson2">Next lesson</Button>          (a RouterLink)
    <Button :href="file" download>Download PDF</Button> (an <a>)
    <Button :is-reset="true" @click="reset" />
    <Button :is-delete="true" aria-label="Remove" @click="remove" />

  Restyle a button from its own class by re-pointing the variables, never
  the real properties (see StyledUIComponent):
    --ui-*                 resting look (--ui-bg, --ui-color, --ui-padding...)
    --button-shadow-size   the resting shadow's depth
    --button-bg-hover, --button-color-hover, --button-translate-hover,
    --button-shadow-hover
    --button-bg-active, --button-color-active, --button-translate-active,
    --button-shadow-active, --button-border-color-active
  "active" covers :active plus the .selected / .active / [aria-checked="true"] / [aria-pressed="true"]
  states.
*/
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
  <StyledUIComponent
    :tag="tag"
    :to="to || undefined"
    :type="tag === 'button' ? 'button' : undefined"
    class="ui-button"
    :class="{ 'delete-answer': isDelete, 'reset-btn': isReset }"
  >
    <div
      v-if="(symbol || $slots.symbol) && !isDelete && !isReset"
      class="bounce-symbol"
      :class="symbolClass"
    >
      <slot name="symbol">{{ symbol }}</slot>
    </div>
    <slot v-if="!isDelete && !isReset">{{ content }}</slot>
    <p v-if="isDelete">&times;</p>
    <p v-if="!isDelete && isReset">Reset</p>
  </StyledUIComponent>
</template>

<style scoped>
/* Button defaults (see StyledUIComponent for the --ui-* list).
   Unscoped .ui-button (specificity 0,1,0): above StyledUIComponent's
   zero-specificity defaults whatever order the two style tags load in, and
   below any caller's scoped class (0,2,0), so callers still override them. */
:global(.ui-button) {
  --ui-color: var(--text--on-accent);
  --ui-font-weight: 700;
  --ui-bg: var(--button);
  --ui-radius: var(--radius--sm);
  --ui-padding: var(--padding--md) var(--padding--lg);
  --button-shadow-size: var(--shadow--size--sm);
  --ui-shadow: 0 var(--button-shadow-size) 0 var(--line);

  --button-bg-hover: var(--button--hover);
  --button-color-hover: var(--ui-color);
  --button-translate-hover: -2px;
  /* The shadow grows by as much as the button lifts. */
  --button-shadow-hover: 0
    calc(var(--button-shadow-size) + abs(var(--button-translate-hover))) 0
    var(--line);

  --button-bg-active: var(--bg--highlight--alt);
  --button-color-active: var(--ui-color);
  --button-translate-active: 3px;
  --button-shadow-active: none;
  --button-border-color-active: var(--ui-border-color);
}

/* Real properties sit in :where() so a caller's class always overrides them. */
:where(.ui-button) {
  display: inline-block;
  text-decoration: none;
  cursor: pointer;

  transition: var(--transition--smooth);
}

:where(button, a) p {
  margin: 0 !important;
}

.delete-answer {
  --ui-bg: var(--bg--danger);
  --ui-color: var(--text);
  --ui-shadow: none;
  --ui-radius: var(--radius--round);
  --ui-padding: 0;

  --button-bg-hover: var(--bg--danger--strong);
  --button-color-hover: var(--bg--card);

  display: grid;
  place-items: center;

  flex-shrink: 0;
  width: 26px;
  height: 26px;
  line-height: 1;
}

.delete-answer p {
  padding: 0;
  line-height: 1;
}

.watch-video-button {
  --ui-color: var(--text);
  --ui-bg: var(--bg--success);
  --ui-padding: var(--padding--sm);

  --button-bg-hover: var(--bg--highlight);
  --button-color-hover: var(--text);

  display: flex;
  gap: var(--space--xs);
  align-items: center;
}

:is(button, a):hover {
  background: var(--button-bg-hover);
  transform: translateY(var(--button-translate-hover));
  box-shadow: var(--button-shadow-hover);
}

:where(button:disabled, a[aria-disabled="true"]) {
  opacity: var(--opacity--medium);
  cursor: not-allowed;
  pointer-events: none;
  transform: none;
  box-shadow: var(--shadow--sm);
}

:is(button, a):active,
:is(button, a)[aria-checked="true"],
:is(button, a)[aria-pressed="true"],
:is(button, a).selected,
:is(button, a).active {
  background: var(--button-bg-active);
  transform: translateY(var(--button-translate-active));
  box-shadow: var(--button-shadow-active);
  border-color: var(--button-border-color-active);
}

/* Text colour for hover/active sits in zero-specificity :where() rules, like
   the default colour, so a plain `color: ...` set on a button keeps applying in
   every state. --button-color-hover/-active only matter when you set them, and
   default to the button's own --ui-color. */
:where(button:hover, a:hover) {
  color: var(--button-color-hover);
}

:where(
  button:active,
  a:active,
  button[aria-checked="true"],
  button[aria-pressed="true"],
  a[aria-checked="true"],
  button.selected,
  a.selected,
  button.active,
  a.active
) {
  color: var(--button-color-active);
}

:is(button, a):focus-visible {
  border: var(--border-width--xl) solid var(--line--accent);
}

.reset-btn {
  --ui-bg: var(--bg--danger--strong);
  --button-bg-hover: var(--button--hover);
  --button-bg-active: var(--button--hover);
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
