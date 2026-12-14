<script setup>
import PageHeader from "./components/layout/PageHeader.vue";
import LoadSpinner from "./components/ui/LoadSpinner.vue";
import DevPDFPreviewButton from "./components/layout/DevPDFPreviewButton.vue";
import {
  applyPage,
  pageLoading,
  shownRoute,
} from "./composables/usePageLoading.js";

const isDev = import.meta.env.DEV;
</script>

<template>
  <!-- while the next page's code downloads (first visit), over the current page -->
  <Transition name="page-spinner">
    <div v-if="pageLoading" class="page-spinner">
      <LoadSpinner show-label />
    </div>
  </Transition>
  <!-- follows the page on screen (shownRoute), not the route being navigated to,
       so it changes together with the page's theme -->
  <Transition name="header">
    <PageHeader
      v-if="shownRoute && shownRoute.meta.header !== false"
      :save="shownRoute.meta.save"
    />
  </Transition>
  <!-- dev server only: check the "Save my work" PDF without saving it -->
  <DevPDFPreviewButton
    v-if="isDev && shownRoute && shownRoute.meta.header !== false"
  />
  <RouterView v-slot="{ Component, route }">
    <Transition name="page" mode="out-in" @before-enter="applyPage(route)">
      <!-- the new page's data-page / theme are switched as it starts to enter,
         so the old page keeps its styles while it fades out -->
      <div :key="route.path" class="page-transition">
        <component :is="Component" />
      </div>
    </Transition>
  </RouterView>
</template>

<style>
.header-enter-active,
.header-leave-active {
  transition: transform 0.2s ease;
}

.header-enter-from {
  transform: translateY(-100px);
}
.header-leave-to {
  transform: translateY(-120px);
}

.page-enter-active {
  transition:
    transform 0.5s ease,
    opacity 0.5s ease;
}
.page-leave-active {
  transition:
    transform 0.25s ease,
    opacity 0.25s ease;
}
.page-enter-from {
  opacity: 0;
  transform: scale(0.8);
}
.page-leave-to {
  opacity: 0;
  transform: scale(0.8);
}

/* the spinner sits in the middle of the window, over the page it's leaving */
.page-spinner {
  position: fixed;
  inset: 0;
  z-index: 3000; /* above the page header (2000) */

  display: grid;
  place-items: center;

  background: color-mix(in srgb, var(--bg--surface) 55%, transparent);
  pointer-events: none;
}

.page-spinner-enter-active,
.page-spinner-leave-active {
  transition: opacity 0.2s ease;
}
.page-spinner-enter-from,
.page-spinner-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .page-enter-active,
  .page-leave-active {
    transition: none;
  }
  .header-enter-active,
  .header-leave-active {
    transition: none;
  }
}
</style>
