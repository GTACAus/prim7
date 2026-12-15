<script setup>
/*
  Media – one image or video, optionally with a caption and credit.

    <Media :src="steviaPlantsImg" alt="Six Stevia plants" />
    <Media :src="IMG + 'rov.jpg'" alt="The ROV Hercules" caption="ROV “Hercules”" />
    <Media :src="asset('videos/lesson3/units.mp4')" alt="Measuring units" />

  src: image or video. Videos are picked by file type (.mp4, .webm, .ogg, .mov)
    and get playback controls (turn off with :controls="false").
  alt: required. Describes the image; for a video it becomes the aria-label.
    Use alt="" only for a purely decorative image.
  caption / credit: shown under the media in a <figure>. Use the #caption slot
    for a caption with markup.
  framed: white box with a border and shadow (default). :framed="false" for
    media that is styled by its surroundings.

  Images load lazily, so large images further down the page don't slow the
  first load. Spacing around the media belongs to the page, except the framed
  box, which keeps the 20px top/bottom margin the old .image-box had.
*/
import { computed, useSlots } from "vue";

const props = defineProps({
  src: { type: String, required: true },
  alt: { type: String, required: true },
  caption: { type: String, default: "" },
  credit: { type: String, default: "" },
  framed: { type: Boolean, default: true },
  controls: { type: Boolean, default: true },
  autoplay: { type: Boolean, default: false },
  loop: { type: Boolean, default: false },
});

const slots = useSlots();
const isVideo = computed(() => /\.(mp4|webm|ogg|mov)([?#]|$)/i.test(props.src));
const hasCaption = computed(
  () => !!(props.caption || props.credit || slots.caption),
);
</script>

<template>
  <component
    :is="hasCaption ? 'figure' : 'div'"
    class="media"
    :class="{ 'media--framed': framed }"
  >
    <video
      v-if="isVideo"
      :src="src"
      :aria-label="alt || undefined"
      :controls="controls"
      preload="metadata"
      :autoplay="autoplay"
      :loop="loop"
    >
      Your browser does not support video playback.
    </video>
    <img v-else :src="src" :alt="alt" />

    <figcaption v-if="hasCaption">
      <slot name="caption">{{ caption }}</slot>
      <small v-if="credit" class="media-credit">{{ credit }}</small>
    </figcaption>
  </component>
</template>

<style>
/* Not scoped on purpose: :where() keeps these margins at zero specificity, so
   any class the page puts on a Media (e.g. .spaced-block) wins. Scoping would
   add specificity. */
:where(.media) {
  margin: 0;
}

:where(.media--framed) {
  margin: var(--margin--lg) 0;
}
</style>

<style scoped>
.media > img,
.media > video {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.media--framed {
  overflow: hidden;
  background: var(--bg--surface);
  border: var(--border--md);
  border-radius: var(--radius--md);
  box-shadow: var(--shadow--md);
}

.media-credit {
  display: block;
  margin-top: var(--margin--sm);
  font-size: var(--font-size--sm);
  font-weight: 400;
  opacity: var(--opacity--strong);
}
</style>
