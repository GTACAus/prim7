/* ==================================================
   STYLE AUDIT
   Measures how much CSS still uses hard-coded values instead of :root tokens,
   and finds rules that can be deleted.

     node scripts/style-audit.mjs                 summary + worst files
     node scripts/style-audit.mjs --file Card     only files whose path contains "Card"
     node scripts/style-audit.mjs --values        most repeated hard-coded values
     node scripts/style-audit.mjs --unused        class selectors no template/script uses
     node scripts/style-audit.mjs --tokens        var(--x) that no stylesheet defines
     node scripts/style-audit.mjs --json          everything, as JSON (for comparing runs)

   Reads src/styles/**.css and every <style> block in src/**.vue.
   ================================================== */
import fs from "node:fs";
import path from "node:path";
import postcss from "postcss";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC = path.join(ROOT, "src");
const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const fileFilter = args.includes("--file")
  ? args[args.indexOf("--file") + 1]
  : null;

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const allFiles = walk(SRC);
const rel = (f) => path.relative(ROOT, f).replaceAll("\\", "/");

// ---------- Collect CSS (with its file) ----------
const sheets = [];
for (const file of allFiles) {
  if (file.endsWith(".css")) {
    sheets.push({ file: rel(file), css: fs.readFileSync(file, "utf8") });
  } else if (file.endsWith(".vue")) {
    const source = fs.readFileSync(file, "utf8");
    const blocks = [...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)];
    if (blocks.length) {
      sheets.push({ file: rel(file), css: blocks.map((m) => m[1]).join("\n") });
    }
  }
}

// ---------- Classify each declaration ----------
// Properties whose literal lengths should come from the space / radius / font-size scales.
const SIZE_PROPS =
  /^(padding|margin|gap|row-gap|column-gap|border-radius|font-size|letter-spacing)(-|$)/;
const LENGTH = /(^|[\s(,])-?\d*\.?\d+(px|rem|em)\b/;
const COLOUR = /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?)\(/i;
const IGNORE_VALUES = /^(0|none|inherit|initial|unset|auto|transparent|currentcolor)$/i;

function classify(prop, value) {
  if (prop.startsWith("--")) return null; // defining a variable is fine
  const v = value.trim();
  if (IGNORE_VALUES.test(v)) return null;
  if (prop === "font-weight") return /^\d+$/.test(v) ? "font-weight" : null;
  if (prop === "box-shadow" || prop === "text-shadow")
    return LENGTH.test(v.replace(/var\([^)]*\)/g, "")) ? "shadow" : null;
  if (/^border(-(top|right|bottom|left))?(-width)?$/.test(prop))
    return LENGTH.test(v) ? "border" : COLOUR.test(v) ? "colour" : null;
  if (COLOUR.test(v.replace(/var\([^)]*\)/g, ""))) return "colour";
  if (SIZE_PROPS.test(prop) && LENGTH.test(v.replace(/var\([^)]*\)/g, "")))
    return "size";
  return null;
}

const CATEGORIES = ["size", "colour", "font-weight", "border", "shadow"];
const perFile = [];
const repeated = new Map();
const usedVars = new Map(); // --name -> files
const definedVars = new Set();
const classSelectors = new Map(); // class -> files

for (const { file, css } of sheets) {
  let root;
  try {
    root = postcss.parse(css);
  } catch (error) {
    console.warn(`! could not parse ${file}: ${error.reason ?? error.message}`);
    continue;
  }
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c, 0]));
  let declarations = 0;
  let usesVar = 0;

  root.walkDecls((decl) => {
    declarations++;
    if (decl.prop.startsWith("--")) definedVars.add(decl.prop);
    for (const m of decl.value.matchAll(/var\(\s*(--[\w-]+)/g)) {
      usedVars.set(m[1], (usedVars.get(m[1]) ?? new Set()).add(file));
    }
    if (decl.value.includes("var(")) usesVar++;
    const category = classify(decl.prop, decl.value);
    if (!category) return;
    counts[category]++;
    const key = `${decl.prop}: ${decl.value.trim()}`;
    repeated.set(key, (repeated.get(key) ?? 0) + 1);
  });

  root.walkRules((rule) => {
    for (const m of rule.selector.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) {
      const name = m[1];
      if (!classSelectors.has(name)) classSelectors.set(name, new Set());
      classSelectors.get(name).add(file);
    }
  });

  const hardCoded = CATEGORIES.reduce((sum, c) => sum + counts[c], 0);
  perFile.push({ file, lines: css.split("\n").length, declarations, usesVar, hardCoded, ...counts });
}

// Variables set from script (style bindings like "--ui-bg") count as defined.
for (const file of allFiles.filter((f) => /\.(vue|js)$/.test(f))) {
  const text = fs.readFileSync(file, "utf8");
  for (const m of text.matchAll(/["'`](--[\w-]+)["'`]/g)) definedVars.add(m[1]);
}

const shown = perFile.filter((f) => !fileFilter || f.file.includes(fileFilter));
const total = (key) => shown.reduce((sum, f) => sum + f[key], 0);

// ---------- Unused classes ----------
// A class counts as used if its name appears as a whole word in any template or
// script (class="...", :class bindings, strings built in JS all count).
function findUnused() {
  const corpus = allFiles
    .filter((f) => /\.(vue|js|html)$/.test(f))
    .map((f) => {
      const text = fs.readFileSync(f, "utf8");
      // Ignore the <style> blocks themselves: a selector is not a use.
      return text.replace(/<style[^>]*>[\s\S]*?<\/style>/g, "");
    })
    .join("\n");
  // Names built in code: `grid--align-${align}` gives the prefix "grid--align-",
  // `${mode}-mode-button` the suffix "-mode-button". A class matching either is used.
  // 'postit-' + n works the same way.
  const prefixes = [
    ...corpus.matchAll(/([A-Za-z][\w-]*-)\$\{/g),
    ...corpus.matchAll(/["'`]([A-Za-z][\w-]*-)["'`]\s*\+/g),
  ].map((m) => m[1]);
  const suffixes = [
    ...corpus.matchAll(/\}(-[\w-]{3,})/g),
    ...corpus.matchAll(/\+\s*["'`](-[\w-]{3,})["'`]/g),
  ].map((m) => m[1]);
  // Vue <Transition name="x"> adds x-enter-active, x-leave-to... at runtime.
  const TRANSITION = /-(enter|leave)(-active|-from|-to)$|-move$/;

  const unused = [];
  for (const [name, files] of classSelectors) {
    if (TRANSITION.test(name)) continue;
    if (prefixes.some((p) => name.startsWith(p)) || suffixes.some((s) => name.endsWith(s))) continue;
    const word = new RegExp(`(^|[^\\w-])${name.replace(/[-]/g, "\\-")}(?![\\w-])`);
    if (!word.test(corpus)) {
      for (const file of files) {
        if (!fileFilter || file.includes(fileFilter)) unused.push({ class: name, file });
      }
    }
  }
  return unused.sort((a, b) => a.file.localeCompare(b.file) || a.class.localeCompare(b.class));
}

function findUndefinedTokens() {
  const out = [];
  for (const [name, files] of usedVars) {
    if (definedVars.has(name)) continue;
    for (const file of files) {
      if (!fileFilter || file.includes(fileFilter)) out.push({ token: name, file });
    }
  }
  return out.sort((a, b) => a.token.localeCompare(b.token));
}

// ---------- Output ----------
if (flag("json")) {
  console.log(
    JSON.stringify(
      {
        totals: Object.fromEntries(
          ["lines", "declarations", "usesVar", "hardCoded", ...CATEGORIES].map((k) => [k, total(k)]),
        ),
        files: shown,
        unused: findUnused(),
        undefinedTokens: findUndefinedTokens(),
      },
      null,
      2,
    ),
  );
  process.exit(0);
}

const pad = (s, n) => String(s).padEnd(n);
const num = (s, n) => String(s).padStart(n);

console.log(`\nCSS in ${shown.length} files${fileFilter ? ` matching "${fileFilter}"` : ""}`);
console.log(
  `  ${total("lines")} lines, ${total("declarations")} declarations, ` +
    `${total("usesVar")} use var(), ${total("hardCoded")} hard-coded`,
);
console.log(
  "  " + CATEGORIES.map((c) => `${c}: ${total(c)}`).join("   "),
);

console.log(`\n${pad("File", 62)}${num("lines", 7)}${num("hard", 7)}  size colour weight border shadow`);
for (const f of [...shown].sort((a, b) => b.hardCoded - a.hardCoded).slice(0, fileFilter ? 200 : 25)) {
  console.log(
    `${pad(f.file, 62)}${num(f.lines, 7)}${num(f.hardCoded, 7)}  ` +
      `${num(f.size, 4)} ${num(f.colour, 6)} ${num(f["font-weight"], 6)} ${num(f.border, 6)} ${num(f.shadow, 6)}`,
  );
}

if (flag("values")) {
  console.log("\nMost repeated hard-coded values:");
  for (const [value, count] of [...repeated].sort((a, b) => b[1] - a[1]).slice(0, 40)) {
    console.log(`${num(count, 5)}  ${value}`);
  }
}

if (flag("unused")) {
  const unused = findUnused();
  console.log(`\nClass selectors nothing uses (${unused.length}):`);
  for (const u of unused) console.log(`  ${pad(u.file, 62)} .${u.class}`);
}

if (flag("tokens")) {
  const missing = findUndefinedTokens();
  console.log(`\nvar() references to tokens nothing defines (${missing.length}):`);
  for (const m of missing) console.log(`  ${pad(m.token, 34)} ${m.file}`);
}
console.log("");
