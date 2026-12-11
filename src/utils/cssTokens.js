/* ==================================================
   CSS TOKENS
   Turn a friendly prop value into one of the design tokens in base.css.

     resolveToken("orange")                          -> "var(--orange)"
     resolveToken("small", { prefix: "border-width" }) -> "var(--border-width--sm)"
     resolveToken("lg", { prefix: "radius" })        -> "var(--radius--lg)"
     resolveToken("3px", { prefix: "border-width" }) -> "3px" (not a token: used as-is)

   Tokens follow base.css's naming: colours have no prefix (--orange),
   everything else is --{prefix}--{size} (--border-width--sm, --shadow--size--md).
   ================================================== */

// Long size names -> the short names the tokens use. Short names pass through.
export const SIZE_ALIASES = {
  "extra-small": "xs",
  small: "sm",
  medium: "md",
  large: "lg",
  "extra-large": "xl",
};

// Existence is cached: themes only re-point tokens, they never add or remove one.
const cache = new Map();

/** True if --{name} is defined on :root. */
export function tokenExists(name) {
  if (!cache.has(name)) {
    const value = getComputedStyle(document.documentElement)
      .getPropertyValue(`--${name}`)
      .trim();
    cache.set(name, value !== "");
  }
  return cache.get(name);
}

/**
 * Resolve a value to var(--token) if a matching token exists, otherwise return
 * it unchanged as raw CSS. With `property` (e.g. "border-width"), a value that
 * is neither a token nor valid CSS (a typo) returns undefined and warns in dev.
 */
export function resolveToken(value, { prefix = "", property } = {}) {
  if (value == null || value === "") return undefined;

  const raw = String(value).trim();
  const key = SIZE_ALIASES[raw.toLowerCase()] ?? raw;
  const name = prefix ? `${prefix}--${key}` : key;

  // Only plain words can be token names; "3px", "#fff", "var(...)" go straight through.
  if (/^[\w-]+$/.test(key) && tokenExists(name)) return `var(--${name})`;

  // Neither a token nor valid CSS (a typo): drop it so the default applies,
  // rather than letting one bad value invalidate a whole shorthand like `border`.
  if (property && !CSS.supports(property, raw)) {
    if (import.meta.env.DEV) {
      console.warn(
        `[cssTokens] "${raw}" is not a --${prefix ? prefix + "--" : ""}* token or a valid ${property} value.`,
      );
    }
    return undefined;
  }
  return raw;
}
