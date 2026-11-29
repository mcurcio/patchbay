// Every symbol patchbay draws is from its icon set (docs/foundations.md#glyphs, F51). This guard reads patchbay's own
// sources, components and stories alike, and fails on the hand-drawn symbols the set replaced: a JSX text glyph (a
// child of nothing but symbol characters, as "!", "×", "…" or "▸"), a string of symbols given as `children`, a
// pseudo-element whose `content` draws a character, and an inline SVG drawn outside the icon set, `Glyph` (an app's own
// glyph's grid) and the drawings (a wire). Tests are not read: they pass text glyphs on purpose, as an app may.
import { describe, expect, it } from "vitest";

const sources = import.meta.glob<string>(["../**/*.tsx", "!../**/*.test.tsx"], {
  query: "?raw",
  import: "default",
  eager: true,
});
const stylesheets = import.meta.glob<string>("../**/*.css", { query: "?raw", import: "default", eager: true });

/**
 * The text glyphs kept, each with its reason: these are words or an app's API, not patchbay's symbols.
 * Keyed by file, then the glyph's text.
 */
const keptText: Record<string, readonly string[]> = {
  // A toast's count, "×3", is typography beside the words, read as "3 times".
  "../composites/toaster/Toaster.tsx": ["×"],
  // The Glyph story shows that an app's own text glyph in a tool group is set in the same 16 px box.
  "../primitives/glyph/Glyph.stories.tsx": ["+"],
};

/** Pseudo-element content kept: StatusWords' "·" between words is punctuation, not a mark. */
const keptContent: Record<string, readonly string[]> = {
  "../composites/status-words/StatusWords.css": ["·"],
};

/** Where an inline SVG may be drawn: the icon set, the glyph grid, and a wire (a drawing, not a symbol). */
const svgAllowed = [/^\.\.\/icons\//, /^\.\.\/primitives\/glyph\//, /^\.\.\/graph\/wire\/Wire\.tsx$/];

/** Nothing but symbols: no letter, digit or white space, one to three characters. */
const symbols = String.raw`[^\p{L}\p{N}\s<>{}()\[\]"'\x60=;,.:/\\]{1,3}|\.{3}|…`;

function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
}

/** The text glyphs a TSX source draws: JSX text of symbols alone, and `children` strings of symbols alone. */
function textGlyphs(source: string): string[] {
  const code = stripComments(source);
  const found: string[] = [];
  // JSX text between a tag's end and the next tag or expression: `>!<`, `>\n  ×\n</`, `> ×{count}`. An expression
  // follows at once, so a type's `Props> & {` is not taken for text.
  for (const match of code.matchAll(new RegExp(String.raw`>\s*(${symbols})(?=\s*<|\{)`, "gu"))) {
    const text = match[1] ?? "";
    // An arrow function's `=>` and a generic's `>` are not JSX: the character before the `>` says which.
    const before = code[match.index - 1] ?? "";
    if (before === "=" || before === "-") continue;
    found.push(text);
  }
  for (const match of code.matchAll(new RegExp(String.raw`children:\s*"(${symbols})"`, "gu"))) {
    found.push(match[1] ?? "");
  }
  return found;
}

describe("every symbol patchbay draws is from its icon set", () => {
  it("reads patchbay's sources", () => {
    expect(Object.keys(sources).length).toBeGreaterThan(50);
    expect(Object.keys(stylesheets).length).toBeGreaterThan(30);
  });

  it("draws no text glyph", () => {
    const drawn = Object.entries(sources).flatMap(([file, source]) =>
      textGlyphs(source)
        .filter((text) => !(keptText[file] ?? []).includes(text))
        .map((text) => `${file}: ${text}`),
    );
    expect(drawn).toEqual([]);
  });

  it("catches a text glyph where one is drawn", () => {
    expect(textGlyphs(`<span aria-hidden="true">!</span>`)).toEqual(["!"]);
    expect(textGlyphs(`<IconButton label="Close">\n  ×\n</IconButton>`)).toEqual(["×"]);
    expect(textGlyphs(`<span> ▸{name}</span>`)).toEqual(["▸"]);
    expect(textGlyphs(`<i>…</i>`)).toEqual(["…"]);
    expect(textGlyphs(`args: { children: "+" }`)).toEqual(["+"]);
    expect(textGlyphs(`<b>3 items</b> <i>{count}</i> (x) => <A /> type P = Omit<A, "b"> & { c: string };`)).toEqual([]);
  });

  it("draws no character with a pseudo-element", () => {
    const drawn = Object.entries(stylesheets).flatMap(([file, css]) =>
      [...stripComments(css).matchAll(/\bcontent:\s*"([^"]+)"/g)]
        .map((match) => match[1] ?? "")
        .filter((text) => !(keptContent[file] ?? []).includes(text))
        .map((text) => `${file}: ${text}`),
    );
    expect(drawn).toEqual([]);
  });

  it("draws no inline SVG outside the icon set, the glyph grid and a wire", () => {
    const drawn = Object.entries(sources)
      .filter(([file]) => !file.endsWith(".stories.tsx") && !svgAllowed.some((allowed) => allowed.test(file)))
      .filter(([, source]) => /<(svg|path|circle|rect|line|polyline|polygon|ellipse)[\s>]/.test(stripComments(source)))
      .map(([file]) => file);
    expect(drawn).toEqual([]);
  });
});
