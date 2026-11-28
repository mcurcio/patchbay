# patchbay: design

This page is the design for the first version's unbuilt parts; when a part is built, what lasts of it moves into the library docs and is
deleted from here (the rule in [`AGENTS.md`](../../AGENTS.md#docs)).

## 1. What patchbay is

Built: [`docs/language.md`](../language.md#principles) (what patchbay owns and what each app owns,
and one look with each app its own brand).

## 2. Rules every component keeps

Built: [`docs/components.md`](../components.md#rules-every-component-keeps).

## 3. Tokens, themes and brands

Built: [`docs/tokens.md`](../tokens.md).

## 4. The components

Four layers, each a subpath export ([§6](#6-packaging-and-releases)). Props are sketches; each
lands with its stories and its tests, and the final names are settled there.

### 4.1 Primitives (`/primitives`)

Built: [`docs/components.md`](../components.md#primitives-primitives).

### 4.2 Composites (`/composites`)

`Banner`, `StatusWords`, `Toaster`, `DiffView`, `CommandPalette`, `ShortcutSheet`, `CodeEditor` and
`CodeText` are built: [`docs/components.md`](../components.md#composites-composites). Still to
build:

| Component | Props (sketch) |
|---|---|
| `SchemaForm` | Deferred by the owner (2026-11-26), not in the first version. `schema` (JSON Schema subset), `value`, `onChange`, `errors?`, `fieldSlot?` |

### 4.3 Shell (`/shell`)

Built: [`docs/components.md`](../components.md#shell-shell).

### 4.4 Graph (`/graph`)

Built: [`docs/graph.md`](../graph.md).

### 4.5 Hooks (`/hooks`)

Built: [`docs/components.md`](../components.md#hooks-hooks).

## 5. Storybook

Storybook is the catalogue, the documentation and the test surface.

- Every component has stories for its states; a toolbar switches **brand** (the base theme
  and the example brands in `examples/brands/`) and **theme** (system, light, dark), and a viewport switch covers the shell's three widths.
- Stories double as tests through Storybook's test runner on Playwright: interaction tests
  (`play`), the accessibility check, and screenshot comparison per brand × theme.
  *As built:* the runner is Storybook's Vitest addon (`@storybook/addon-vitest`, Vitest's browser
  mode on Playwright's Chromium) rather than the standalone `@storybook/test-runner`: it runs the
  stories straight from source with no Storybook server, and shares Vitest with the unit tests.
  Interaction tests and the accessibility check (a violation fails the story) are built; screenshot
  comparison is not yet (baselines must come from one pinned browser and font set, or CI and a
  laptop disagree on every pixel of text).
- Published to GitHub Pages from `main`: built ([`CONTRIBUTING.md`](../../CONTRIBUTING.md#storybook-on-github-pages)).
- **Foundations and Patterns pages:** built ([`docs/language.md`](../language.md#the-pages)).

## 6. Packaging and releases

- **One package**, `@mcurcio/patchbay` on npm, ES modules with `.d.ts`, built with Vite's library
  mode. Subpath exports: `tokens.css`, `base.css`, `icons`, `primitives`, `composites`, `shell`,
  `graph`, `hooks`. Each layer's CSS is a file of its own beside its JS. Brands are the app's own
  stylesheets ([`docs/tokens.md`](../tokens.md)); patchbay ships none.
- **Peer dependencies:** React 19 and React DOM 19 for all; `@xyflow/react` 12 (12.1.0 or newer) for `/graph`;
  `knobly`, optional, for `/composites`' built-in knobly highlighting. One dependency, `lucide-react`,
  for `/icons` ([`docs/icons.md`](../icons.md)). None is bundled.
- **Releases:** semantic-release on `main` from Conventional Commits, publishing to npm with
  provenance; how it works is in [`CONTRIBUTING.md`](../../CONTRIBUTING.md#releases).

## 7. Open questions

1. **A headless graph-overlay helper**: pure functions that lay edits not yet confirmed over the
   app's confirmed graph (requests on their way, or edits queued until a save). Not in the first
   version; revisit once `/graph` is in use.
