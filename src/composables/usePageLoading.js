/*
  Page loading state and the per-page <html> attributes.

  pageLoading: true while the next page's code is downloading (first visit to
  a lesson), shown by App.vue as a <LoadSpinner>. It only turns on after a
  short delay, so pages that are already loaded don't flash a spinner.

  applyPage(route): puts the route's name on <html data-page> (page-scoped
  styles, see src/styles/pages/) and its meta.theme on <html data-theme>.
  App.vue calls it when the new page starts to enter, after the old page has
  finished its leave transition, so the old page keeps its styles while it
  fades out. The very first page is applied straight away.

  shownRoute: the route of the page on screen, updated by applyPage at the same
  moment as the theme. App.vue builds the page header from it (not the live
  route), so the header only changes along with the theme and the page.
*/
import { ref, shallowRef } from "vue";
import { START_LOCATION } from "vue-router";

export const pageLoading = ref(false);
export const shownRoute = shallowRef(null);

const THEME_KEY = "theme";
// "light" | "dark" | null (no choice yet: use the page's own theme)
export const userTheme = ref(localStorage.getItem(THEME_KEY));

const SPINNER_DELAY = 0; // ms

// Resolves when the page being navigated to starts entering; the router's
// scrollBehavior waits for it, so the old page doesn't jump to the top while it
// fades out.
let enterPage = () => {};
let entered = Promise.resolve();
export const pageEntered = () => entered;

export function applyPage(route) {
  enterPage();
  const html = document.documentElement;
  html.dataset.page = route.name;
  // colour theme: the student's choice wins over the page's (themes.css)
  const theme = userTheme.value ?? route.meta.theme;
  if (theme) html.dataset.theme = theme;
  else delete html.dataset.theme;
  shownRoute.value = route;
}

// Header button: switch the whole site between light and dark. The choice is
// remembered across pages and visits; light boxes inside a dark page keep their
// own data-theme="light".
export function toggleTheme() {
  const html = document.documentElement;
  userTheme.value = html.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem(THEME_KEY, userTheme.value);
  html.dataset.theme = userTheme.value;
}

export function trackPageLoading(router) {
  let timer = null;
  const stop = () => {
    clearTimeout(timer);
    pageLoading.value = false;
  };

  router.beforeEach((to, from) => {
    if (to.path !== from.path)
      entered = new Promise((resolve) => (enterPage = resolve));
    clearTimeout(timer);
    timer = setTimeout(() => (pageLoading.value = true), SPINNER_DELAY);
  });

  router.afterEach((to, from) => {
    stop();
    if (from === START_LOCATION) applyPage(to);
  });

  router.onError(() => {
    stop();
    enterPage();
  });
}
