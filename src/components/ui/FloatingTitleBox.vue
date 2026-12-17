<script setup>
import { computed } from "vue";
import Card from "./Card.vue";
import Pill from "./Pill.vue";

/*
  FloatingTitleBox: a Card with a coloured top edge and a Pill title sitting
  on its top border ("STOP AND THINK", "Testable Question"...).

    <FloatingTitleBox title="Answer" color="success" title-color="text--inverse">
      ...
    </FloatingTitleBox>

  color: a role (info, success, accent, highlight, danger) - the top edge uses
         --line--{color}, the title --bg--{color}--strong.
  titleColor: the title's text colour (token name or CSS).
*/
const props = defineProps({
  title: { type: String, default: "" },
  color: { type: String, default: "success" },
  titleColor: { type: String, default: "text" },
  tag: { type: String, default: "div" },
});

const accent = computed(() => ({ color: `line--${props.color}`, top: "md" }));
const titleBg = computed(() => ({ color: `bg--${props.color}--strong` }));
</script>

<template>
  <Card
    :tag="tag"
    class="box"
    :background="{ color: 'bg--card' }"
    :border="{ radius: 'sm' }"
    :accent="accent"
    padding="xl xl lg"
    margin="md 0 lg"
  >
    <Pill
      v-if="title"
      class="title"
      :background="titleBg"
      :text="{ color: titleColor, size: 'xs' }"
      :shadow="{ size: 'none' }"
      padding="xs md"
      >{{ title }}</Pill
    >
    <slot />
  </Card>
</template>

<style scoped>
.pdf-export .box {
  margin-top: 22px;
}

.box {
  position: relative;

  font-weight: var(--font-weight--bold);
  line-height: 1.55;
}

.title {
  position: absolute;
  top: -16px;
  left: var(--space--lg);
}
</style>
