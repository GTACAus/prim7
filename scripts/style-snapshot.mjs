/* ==================================================
   STYLE SNAPSHOT
   Records what every page looks like so a styling refactor can be checked for
   unintended changes. For every route at three widths it saves:
     - the computed style and size of every element (and ::before / ::after)
     - a full-page screenshot (to look at by eye)

     node scripts/style-snapshot.mjs capture              -> style-snapshots/baseline/
     node scripts/style-snapshot.mjs capture after-cards  -> style-snapshots/after-cards/
     node scripts/style-snapshot.mjs compare              baseline vs "current" (captured first)
     node scripts/style-snapshot.mjs compare baseline after-cards

     --routes lesson1,lesson5   only these routes (names from src/main.js)
     --widths 1280,390          only these widths
     --verbose                  list every changed element, not just a summary

   It builds the site and serves the production build (so CSS loads in the same
   order as for students), opens it in Microsoft Edge through Playwright, and
   saves each lesson's progress as "show everything" first, so every section
   is on the page, not just the unlocked ones. Animations are switched off and
   Math.random is seeded, so two captures of an unchanged site match.

   Limit: only what is on the page when it loads is recorded. Things that
   appear after an interaction (feedback boxes, later stages of an activity,
   modals) are not; check those by hand.
   ================================================== */
import fs from "node:fs";
import path from "node:path";
import { build, preview } from "vite";
import { chromium } from "playwright";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "style-snapshots");
const SITE = path.join(OUT, ".site");

const ROUTES = {
  home: "/",
  pretask: "/pretask",
  "plant-experiment": "/plant-experiment",
  lesson1: "/lesson1",
  lesson2: "/lesson2",
  lesson3: "/lesson3",
  lesson4: "/lesson4",
  lesson5: "/lesson5",
  lesson6: "/lesson6",
  lesson7: "/lesson7",
  "lesson7-draft": "/lesson7-draft",
  lesson8: "/lesson8",
};
// desktop / tablet (between the 900px and 800px breakpoints) / phone
const WIDTHS = [1280, 850, 390];
// Page.vue keeps progress under prim7:<lessonId>
const LESSON_IDS = Object.keys(ROUTES).filter((r) => r !== "home");

const PROPS = [
  "display", "position", "box-sizing", "float",
  "margin-top", "margin-right", "margin-bottom", "margin-left",
  "padding-top", "padding-right", "padding-bottom", "padding-left",
  "border-top-width", "border-right-width", "border-bottom-width", "border-left-width",
  "border-top-style", "border-right-style", "border-bottom-style", "border-left-style",
  "border-top-color", "border-right-color", "border-bottom-color", "border-left-color",
  "border-top-left-radius", "border-top-right-radius",
  "border-bottom-right-radius", "border-bottom-left-radius",
  "background-color", "background-image", "color", "opacity", "box-shadow",
  "font-family", "font-size", "font-weight", "font-style", "line-height",
  "letter-spacing", "text-transform", "text-align", "text-decoration-line",
  "gap", "grid-template-columns", "flex-direction", "flex-wrap",
  "justify-content", "align-items", "z-index", "overflow-x", "overflow-y",
  "transform", "visibility", "list-style-type", "outline-style",
];
const PSEUDO_PROPS = [
  "content", "display", "width", "height", "background-color",
  "border-top-width", "border-top-style", "border-top-color", "color",
];

const args = process.argv.slice(2);
const option = (name) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? null : args[i + 1];
};
const positional = args.filter(
  (a, i) => !a.startsWith("--") && !(args[i - 1] ?? "").startsWith("--"),
);
const [command = "capture", nameA, nameB] = positional;
const routes = option("routes")?.split(",") ?? Object.keys(ROUTES);
const widths = option("widths")?.split(",").map(Number) ?? WIDTHS;
const verbose = args.includes("--verbose");

// ---------------------------------------------------------------- capture
async function capture(name) {
  const dir = path.join(OUT, name);
  fs.mkdirSync(dir, { recursive: true });

  console.log("Building the site...");
  await build({
    root: ROOT,
    base: "/",
    logLevel: "warn",
    build: { outDir: SITE, emptyOutDir: true },
  });
  const server = await preview({
    root: ROOT,
    base: "/",
    logLevel: "warn",
    build: { outDir: SITE },
    preview: { port: 4199, strictPort: false, open: false },
  });
  const origin = server.resolvedUrls.local[0].replace(/\/$/, "");

  const browser = await chromium.launch({ channel: "msedge" });
  try {
    for (const route of routes) {
      for (const width of widths) {
        const file = `${route}@${width}`;
        process.stdout.write(`  ${file.padEnd(24)}`);
        const page = await browser.newPage({ viewport: { width, height: 900 } });
        await page.addInitScript(
          ({ ids }) => {
            for (const id of ids) {
              localStorage.setItem(
                `prim7:${id}`,
                JSON.stringify({ page: { showEverything: true } }),
              );
            }
            // Same "random" numbers every run (mulberry32).
            let seed = 12345;
            Math.random = () => {
              seed |= 0;
              seed = (seed + 0x6d2b79f5) | 0;
              let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
              t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
              return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
            };
          },
          { ids: LESSON_IDS },
        );
        await page.goto(origin + ROUTES[route], { waitUntil: "networkidle" });
        await page.addStyleTag({
          content: `*, *::before, *::after {
            animation-duration: 0s !important; animation-delay: 0s !important;
            transition: none !important; caret-color: transparent !important; }`,
        });
        // Scroll through once so lazy images load, then settle at the top.
        await page.evaluate(async () => {
          await document.fonts.ready;
          for (let y = 0; y < document.body.scrollHeight; y += 700) {
            window.scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 40));
          }
          window.scrollTo(0, 0);
        });
        await page.waitForLoadState("networkidle");
        await page.waitForTimeout(400);

        const data = await page.evaluate(
          ({ props, pseudoProps }) => {
            const round = (n) => Math.round(n * 2) / 2;
            const key = (el) => {
              const parts = [];
              for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
                const i = [...e.parentElement.children].indexOf(e) + 1;
                parts.unshift(`${e.tagName.toLowerCase()}:${i}`);
              }
              return parts.join(">");
            };
            const elements = {};
            for (const el of document.body.querySelectorAll("*")) {
              if (el.closest("script, style, noscript")) continue;
              const style = getComputedStyle(el);
              const rect = el.getBoundingClientRect();
              const values = props.map((p) => style.getPropertyValue(p));
              values.push(round(rect.width), round(rect.height));
              const entry = { c: el.getAttribute("class") ?? "", v: values };
              for (const pseudo of ["::before", "::after"]) {
                const ps = getComputedStyle(el, pseudo);
                if (ps.content && ps.content !== "none" && ps.content !== "normal") {
                  entry[pseudo] = pseudoProps.map((p) => ps.getPropertyValue(p));
                }
              }
              elements[key(el)] = entry;
            }
            return { props: [...props, "width", "height"], pseudoProps, elements };
          },
          { props: PROPS, pseudoProps: PSEUDO_PROPS },
        );
        fs.writeFileSync(path.join(dir, `${file}.json`), JSON.stringify(data));
        await page.screenshot({ path: path.join(dir, `${file}.png`), fullPage: true });
        console.log(`${Object.keys(data.elements).length} elements`);
        await page.close();
      }
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.httpServer.close(resolve));
  }
  console.log(`\nSaved to ${path.relative(ROOT, dir)}/`);
}

// ---------------------------------------------------------------- compare
function compare(a, b) {
  const dirA = path.join(OUT, a);
  const dirB = path.join(OUT, b);
  let pagesChanged = 0;

  for (const route of routes) {
    for (const width of widths) {
      const file = `${route}@${width}.json`;
      if (!fs.existsSync(path.join(dirA, file)) || !fs.existsSync(path.join(dirB, file))) {
        console.log(`${route}@${width}: missing in one of the snapshots`);
        continue;
      }
      const A = JSON.parse(fs.readFileSync(path.join(dirA, file)));
      const B = JSON.parse(fs.readFileSync(path.join(dirB, file)));
      const added = Object.keys(B.elements).filter((k) => !(k in A.elements));
      const removed = Object.keys(A.elements).filter((k) => !(k in B.elements));

      // Group identical changes: "padding-top: 20px -> 24px" on 12 elements.
      const groups = new Map();
      const note = (label, k, cls) => {
        if (!groups.has(label)) groups.set(label, []);
        groups.get(label).push(cls ? `${k} (.${cls.trim().split(/\s+/).join(".")})` : k);
      };
      for (const [k, ea] of Object.entries(A.elements)) {
        const eb = B.elements[k];
        if (!eb) continue;
        A.props.forEach((p, i) => {
          const va = ea.v[i];
          const vb = eb.v[i];
          if (va === vb) return;
          if (typeof va === "number" && Math.abs(va - vb) <= 0.5) return;
          note(`${p}: ${va} -> ${vb}`, k, eb.c);
        });
        for (const pseudo of ["::before", "::after"]) {
          if (JSON.stringify(ea[pseudo]) !== JSON.stringify(eb[pseudo])) {
            note(`${pseudo} changed`, k, eb.c);
          }
        }
      }

      if (!groups.size && !added.length && !removed.length) continue;
      pagesChanged++;
      console.log(`\n== ${route} @ ${width}px`);
      if (added.length || removed.length) {
        console.log(`   elements: +${added.length} -${removed.length} (markup changed)`);
      }
      const sorted = [...groups].sort((x, y) => y[1].length - x[1].length);
      for (const [label, keys] of verbose ? sorted : sorted.slice(0, 15)) {
        console.log(`   ${String(keys.length).padStart(4)} x ${label}`);
        if (verbose) for (const k of keys.slice(0, 5)) console.log(`          ${k}`);
        else console.log(`          e.g. ${keys[0]}`);
      }
      if (!verbose && sorted.length > 15) {
        console.log(`   ...and ${sorted.length - 15} more kinds of change (use --verbose)`);
      }
    }
  }
  console.log(
    pagesChanged
      ? `\n${pagesChanged} page/width combination(s) changed.`
      : "\nNo differences.",
  );
  process.exitCode = pagesChanged ? 1 : 0;
}

if (command === "capture") {
  await capture(nameA ?? "baseline");
} else if (command === "compare") {
  const a = nameA ?? "baseline";
  let b = nameB;
  if (!b) {
    b = "current";
    await capture(b);
  }
  compare(a, b);
} else {
  console.log("Usage: node scripts/style-snapshot.mjs capture [name] | compare [a] [b]");
}
