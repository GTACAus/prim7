/*
  "Save my work": turns the lesson into an A4 PDF and asks the student where
  to save it (a Save dialog where the browser has one, otherwise a download).
  Nothing is printed and the page on screen is not changed: the PDF is made
  from a copy of the page.

    import { saveLessonPDF, savingPDF } from "@/composables/useSaveLessonPDF.js";
    <Button :disabled="savingPDF" @click="saveLessonPDF">Save my work</Button>

  What goes in the PDF is controlled with classes on any element:

    pdf-exclude        left out of the PDF
    pdf-only           only in the PDF (hidden on screen)
    pdf-page-break     starts on a new page (the first one inside a block
                       that has just started a page is ignored, so a
                       heading stays with its first section)
    pdf-include        a button that stays in the PDF (buttons are left out)
    pdf-keep-spacing   keeps its full spacing (margins and gaps are halved,
                       see PDF_SPACING)

  Nothing is cut in two by a page edge: whatever would run over the bottom
  of a page moves to the next one (only something taller than a whole page
  is split, between its parts).

  The copy has the class "pdf-export" on <html>, so PDF-only formatting is
  plain CSS (see src/styles/pdf.css, or in a component's own <style>):

    .pdf-export .my-card { box-shadow: none; }

  CSS `break-before: page` works the same as pdf-page-break. The page is laid out PDF_LAYOUT_WIDTH pixels wide, so
  @media (max-width: ...) rules up to that width apply in the PDF.
*/
import { ref } from "vue";

// true while a PDF is being made (to disable the button / show "Saving…")
export const savingPDF = ref(false);

// A4 portrait, in mm
const PAGE_WIDTH_MM = 210;
const PAGE_HEIGHT_MM = 297;
const MARGIN_MM = 12;
const CONTENT_WIDTH_MM = PAGE_WIDTH_MM - 2 * MARGIN_MM;
const CONTENT_HEIGHT_MM = PAGE_HEIGHT_MM - 2 * MARGIN_MM;

// Width (CSS px) the lesson is laid out at; it's then scaled to fit the page.
// Wider = smaller text in the PDF. 760px makes 16px text about 11pt.
export const PDF_LAYOUT_WIDTH = 760;
const PAGE_HEIGHT_PX = Math.floor(
  (PDF_LAYOUT_WIDTH * CONTENT_HEIGHT_MM) / CONTENT_WIDTH_MM,
);
const MM_PER_PX = CONTENT_WIDTH_MM / PDF_LAYOUT_WIDTH;

// Pixel density of the page images (2 = sharp text without huge files)
const SCALE = 2;
// Browsers can't draw very tall canvases, so long lessons are drawn a few
// pages at a time.
const PAGES_PER_DRAW = Math.max(
  1,
  Math.floor(14000 / (PAGE_HEIGHT_PX * SCALE)),
);

const ROOT_MARKER = "data-pdf-root";

/* ---------- Laying out the copy ---------- */

// Wait (briefly) for images in the copy, including lazy and newly shown ones.
function imagesLoaded(doc) {
  const waits = Array.from(doc.images).map((img) => {
    img.loading = "eager";
    if (img.complete) return null;
    return new Promise((resolve) => {
      img.addEventListener("load", resolve, { once: true });
      img.addEventListener("error", resolve, { once: true });
      setTimeout(resolve, 3000);
    });
  });
  return Promise.all(waits);
}

function topOf(element, root) {
  return element.getBoundingClientRect().top - root.getBoundingClientRect().top;
}

// The parent that actually lays `element` out (display: contents is skipped).
function layoutParent(element, view) {
  let parent = element.parentElement;
  while (parent && view.getComputedStyle(parent).display === "contents") {
    parent = parent.parentElement;
  }
  return parent;
}

// Move `element` down by `amount` px. Normally a spacer goes before it; a
// flex or grid item gets a bigger top margin instead (a spacer would become
// another item), and a table row gets an empty spacer row.
function pushDown(element, amount, root) {
  const doc = root.ownerDocument;
  const view = doc.defaultView;
  const desiredTop = topOf(element, root) + amount;
  const parentDisplay = view.getComputedStyle(
    layoutParent(element, view) || root,
  ).display;
  const ownDisplay = view.getComputedStyle(element).display;

  let grow; // (px) => makes the gap above `element` px bigger
  if (ownDisplay === "table-row") {
    const row = doc.createElement("tr");
    row.setAttribute("aria-hidden", "true");
    const cell = doc.createElement("td");
    cell.colSpan = 1000;
    cell.style.cssText = "padding:0;border:0;background:none;";
    row.append(cell);
    element.before(row);
    let height = 0;
    grow = (px) => (cell.style.height = `${(height += px)}px`);
  } else if (
    /flex|grid/.test(parentDisplay) ||
    ownDisplay.startsWith("inline")
  ) {
    let margin = parseFloat(view.getComputedStyle(element).marginTop) || 0;
    grow = (px) => (element.style.marginTop = `${(margin += px)}px`);
  } else {
    const spacer = doc.createElement("div");
    spacer.setAttribute("aria-hidden", "true");
    spacer.style.cssText = "display:block;margin:0;padding:0;border:0;";
    element.before(spacer);
    let height = 0;
    grow = (px) => (spacer.style.height = `${(height += px)}px`);
  }

  // collapsing margins, centring, etc. can move it by a different amount:
  // correct a couple of times
  grow(amount);
  for (let i = 0; i < 2; i += 1) {
    const off = desiredTop - topOf(element, root);
    if (Math.abs(off) < 0.5) break;
    grow(off);
  }
}

/*
  Tighten the vertical space between things: every top/bottom margin and
  every row gap in the lesson is multiplied by PDF_SPACING. Padding (the
  space inside boxes) is left alone. An element with class
  "pdf-keep-spacing" (and everything in it) keeps its spacing.
*/
const PDF_SPACING = 0.5;

function tightenSpacing(root) {
  const view = root.ownerDocument.defaultView;
  const elements = [root, ...root.querySelectorAll("*")];
  // read everything first, then write, so the page is only laid out once
  const changes = [];
  for (const element of elements) {
    if (element.ownerSVGElement || element.closest(".pdf-keep-spacing")) {
      continue;
    }
    const style = view.getComputedStyle(element);
    if (style.display === "none") continue;
    const change = {};
    for (const property of ["margin-top", "margin-bottom", "row-gap"]) {
      const px = parseFloat(style.getPropertyValue(property));
      if (px > 0) change[property] = px * PDF_SPACING;
    }
    if (Object.keys(change).length) changes.push([element, change]);
  }
  for (const [element, change] of changes) {
    for (const [property, px] of Object.entries(change)) {
      element.style.setProperty(property, `${px}px`, "important");
    }
  }
}

// inline elements that are boxes (they can be moved down like blocks)
const REPLACED = "img, svg, canvas, video, iframe, input, textarea, select";

// How far visible, absolutely positioned parts of `element` (its children and
// grandchildren, e.g. a floating title tab) stick out above its top edge, in
// px. Anything further up than MAX_OVERHANG is something parked off-screen,
// not a tab, and is ignored.
const MAX_OVERHANG = 60;

function overhang(element, view) {
  const top = element.getBoundingClientRect().top;
  let most = 0;
  for (const part of element.querySelectorAll(":scope > *, :scope > * > *")) {
    const style = view.getComputedStyle(part);
    if (style.position !== "absolute" || style.visibility === "hidden")
      continue;
    const rect = part.getBoundingClientRect();
    if (rect.height === 0 || rect.width === 0) continue;
    const above = top - rect.top;
    if (above > 0 && above <= MAX_OVERHANG) most = Math.max(most, above);
  }
  return most;
}

function isForcedBreak(element, style) {
  return (
    element.classList.contains("pdf-page-break") ||
    /^(page|always|left|right)$/.test(style.breakBefore)
  );
}

/*
  Add space so nothing is cut in two by a page edge: anything that would run
  over the bottom of a page moves to the next page. Something taller than a
  page can't move whole, so its children are fitted one by one instead.
  Works top to bottom, so each move is accounted for by the time later
  content is measured.
*/
function paginate(root) {
  const doc = root.ownerDocument;
  const view = doc.defaultView;

  // elements with a forced page break, and everything containing one
  const holdsBreak = new Set();
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.ownerSVGElement) continue;
    if (!isForcedBreak(node, view.getComputedStyle(node))) continue;
    for (let el = node; el && el !== root; el = el.parentElement) {
      holdsBreak.add(el);
    }
  }

  const H = PAGE_HEIGHT_PX;
  const NEAR_TOP = 0.15; // of a page

  // The block that most recently started a page with a forced break. The
  // first forced break inside it is ignored, so a heading stays on the page
  // with its first section instead of being left there alone.
  let pageOpener = null;

  function place(element) {
    if (element.ownerSVGElement) return; // shapes inside an <svg>
    const style = view.getComputedStyle(element);
    if (style.display === "none") return;
    // a wrapper with no box of its own: its children are laid out as if
    // they were its parent's
    if (style.display === "contents") {
      Array.from(element.children).forEach(place);
      return;
    }
    // words inside a line move with their line (images and inline-blocks
    // are boxes, so they're handled below)
    if (style.display === "inline" && !element.matches(REPLACED)) return;
    if (/absolute|fixed/.test(style.position)) return; // moves with its parent

    const rect = element.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;

    // measured from whatever pokes out above it (e.g. a floating title tab),
    // so that moves to the next page with it instead of being cut off
    const above = overhang(element, view);
    let top = topOf(element, root) - above;
    if (isForcedBreak(element, style)) {
      const first = pageOpener && pageOpener.contains(element);
      if (!first && top > 1 && top % H > 1) {
        pushDown(element, H - (top % H), root);
        top = topOf(element, root) - above;
      }
      pageOpener = element;
    }

    const bottom = top + above + rect.height;
    const crosses = Math.floor(top / H) !== Math.floor((bottom - 1) / H);

    // Move it whole to the next page if it fits there - unless it already
    // starts near the top of this page: then moving it would leave this page
    // almost empty, so it's split between its parts instead.
    const nearTop = top % H < H * NEAR_TOP;
    if (crosses && bottom - top <= H && !nearTop) {
      pushDown(element, H - (top % H), root);
      return;
    }
    // too tall to move whole, or contains a page break: fit what's inside
    if ((crosses || holdsBreak.has(element)) && element.tagName !== "svg") {
      Array.from(element.children).forEach(place);
    }
  }

  Array.from(root.children).forEach(place);
}

/*
  html2canvas draws checkboxes its own way (grey, blue tick, any size), not
  with the site's style. Each one is swapped for a <span class="pdf-checkbox">
  that pdf.css draws like the site's: a green box with a black tick when
  checked. Its other attributes are kept, so the layout rules still apply.
*/
function drawCheckboxes(root) {
  root.querySelectorAll('input[type="checkbox"]').forEach((input) => {
    const box = root.ownerDocument.createElement("span");
    for (const { name, value } of input.attributes) {
      if (!["type", "value", "checked", "name", "id"].includes(name)) {
        box.setAttribute(name, value);
      }
    }
    box.classList.add("pdf-checkbox");
    if (input.checked) {
      box.setAttribute("data-checked", "");
      // real text, not ::before (see refreshPseudoElements)
      box.textContent = "✓";
    }
    box.setAttribute("aria-hidden", "true");
    input.replaceWith(box);
  });
}

/*
  html2canvas turns every ::before / ::after into a real element before
  onclone runs, with the styles the live page gives it copied inline. The live
  page doesn't have .pdf-export, so PDF-only rules for pseudo-elements would
  never apply. This copies their styles again, now that the copy has the
  class.
*/
const PSEUDO = {
  before: "___html2canvas___pseudoelement_before",
  after: "___html2canvas___pseudoelement_after",
};

function refreshPseudoElements(doc) {
  const view = doc.defaultView;
  const found = [];
  for (const element of doc.querySelectorAll("html2canvaspseudoelement")) {
    const parent = element.parentElement;
    if (!parent) continue;
    const kind =
      element === parent.firstElementChild &&
      parent.classList.contains(PSEUDO.before)
        ? "before"
        : "after";
    found.push({ element, parent, kind });
  }
  if (!found.length) return;

  // html2canvas hides the real pseudo-elements by these classes: lift them
  // all at once to read the styles, then put them back
  const parents = new Set(found.map(({ parent }) => parent));
  const removed = [];
  for (const parent of parents) {
    for (const cls of Object.values(PSEUDO)) {
      if (parent.classList.contains(cls)) {
        parent.classList.remove(cls);
        removed.push([parent, cls]);
      }
    }
  }
  const styles = found.map(({ parent, kind }) => {
    const style = view.getComputedStyle(parent, `::${kind}`);
    const copy = {};
    for (let i = 0; i < style.length; i += 1) {
      const name = style[i];
      if (name !== "content") copy[name] = style.getPropertyValue(name);
    }
    return copy;
  });
  removed.forEach(([parent, cls]) => parent.classList.add(cls));

  found.forEach(({ element }, i) => {
    for (const [name, value] of Object.entries(styles[i])) {
      element.style.setProperty(name, value);
    }
  });
}

// Runs on html2canvas's copy of the page before each drawing.
async function prepareCopy(doc, layout) {
  doc.documentElement.classList.add("pdf-export");

  // every activity goes in the PDF, including ones not reached yet
  doc
    .querySelectorAll(".section.locked")
    .forEach((section) => section.classList.remove("locked"));

  const root = doc.querySelector(`[${ROOT_MARKER}]`);
  root.style.width = `${PDF_LAYOUT_WIDTH}px`;
  root.style.maxWidth = "none";
  root.style.margin = "0";

  refreshPseudoElements(doc);

  await imagesLoaded(doc);
  drawCheckboxes(root);
  tightenSpacing(root);
  paginate(root);
  layout.height = Math.ceil(root.getBoundingClientRect().height);
}

/* ---------- Saving ---------- */

function fileName(root) {
  const heading =
    root.querySelector("h1")?.textContent.trim() || document.title || "Lesson";
  const safe = heading.replace(/[\\/:*?"<>|\n\r\t]+/g, " ").trim();
  return `${safe} - my work.pdf`;
}

// Ask where to save first, while the click still counts as the user's
// (browsers refuse the dialog a few seconds later). null = no dialog here.
async function askWhereToSave(name) {
  if (!window.showSaveFilePicker) return null;
  try {
    return await window.showSaveFilePicker({
      suggestedName: name,
      types: [
        {
          description: "PDF document",
          accept: { "application/pdf": [".pdf"] },
        },
      ],
    });
  } catch (error) {
    if (error.name === "AbortError") throw error; // cancelled
    return null; // e.g. not allowed in an embedded frame: download instead
  }
}

async function makePDF(root) {
  const [{ jsPDF }, { default: html2canvas }] = await Promise.all([
    import("jspdf"),
    import("html2canvas-pro"),
  ]);

  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const layout = { height: 0 };
  const drawHeight = PAGES_PER_DRAW * PAGE_HEIGHT_PX;
  let pagesAdded = 0;

  for (let drawTop = 0; drawTop === 0 || drawTop < layout.height; ) {
    const canvas = await html2canvas(root, {
      scale: SCALE,
      backgroundColor: "#ffffff",
      useCORS: true,
      logging: false,
      windowWidth: PDF_LAYOUT_WIDTH,
      windowHeight: PAGE_HEIGHT_PX,
      scrollX: 0,
      scrollY: 0,
      width: PDF_LAYOUT_WIDTH,
      y: drawTop,
      height: drawHeight,
      onclone: (doc) => prepareCopy(doc, layout),
    });

    // cut the drawing into pages
    for (
      let pageTop = drawTop;
      pageTop < Math.min(drawTop + drawHeight, layout.height);
      pageTop += PAGE_HEIGHT_PX
    ) {
      const heightPx = Math.min(PAGE_HEIGHT_PX, layout.height - pageTop);
      const page = document.createElement("canvas");
      page.width = canvas.width;
      page.height = Math.ceil(heightPx * SCALE);
      page.getContext("2d").drawImage(canvas, 0, -(pageTop - drawTop) * SCALE);

      if (pagesAdded > 0) pdf.addPage();
      pdf.addImage(
        page.toDataURL("image/jpeg", 0.92),
        "JPEG",
        MARGIN_MM,
        MARGIN_MM,
        CONTENT_WIDTH_MM,
        heightPx * MM_PER_PX,
      );
      pagesAdded += 1;
    }
    drawTop += drawHeight;
  }
  return pdf;
}

function lessonRoot() {
  return (
    document.querySelector("main.page") ||
    document.querySelector(".page-transition")
  );
}

// Make the PDF of `root` and hand it to `use`; shows an error if it fails.
async function withPDF(root, use) {
  savingPDF.value = true;
  root.setAttribute(ROOT_MARKER, "");
  root.setAttribute("data-theme", "light");
  try {
    await use(await makePDF(root));
    return true;
  } catch (error) {
    console.error("Making the PDF failed", error);
    alert("Sorry, your work couldn't be saved. Please try again.");
    return false;
  } finally {
    root.removeAttribute(ROOT_MARKER);
    savingPDF.value = false;
  }
}

export async function saveLessonPDF() {
  const root = lessonRoot();
  if (savingPDF.value || !root) return;

  const name = fileName(root);
  let fileHandle;
  try {
    fileHandle = await askWhereToSave(name);
  } catch {
    return; // the student cancelled the Save dialog
  }

  await withPDF(root, async (pdf) => {
    if (fileHandle) {
      const file = await fileHandle.createWritable();
      await file.write(pdf.output("blob"));
      await file.close();
    } else {
      pdf.save(name);
    }
  });
}

/*
  For testing the layout: makes the same PDF and opens it in a new tab
  instead of saving it. The dev server shows a "Preview PDF" button
  (DevPDFPreviewButton.vue); it can also be run from the browser console
  in dev as previewLessonPDF().
*/
export async function previewLessonPDF() {
  const root = lessonRoot();
  if (savingPDF.value || !root) return;

  // open the tab now: browsers block tabs opened after a delay
  const tab = window.open("", "_blank");
  if (tab) tab.document.body.textContent = "Making the PDF…";

  const shown = await withPDF(root, (pdf) => {
    const url = URL.createObjectURL(pdf.output("blob"));
    if (tab) tab.location.href = url;
    else window.open(url, "_blank");
  });
  if (!shown) tab?.close();
}

if (import.meta.env?.DEV && typeof window !== "undefined") {
  window.previewLessonPDF = previewLessonPDF;
}
