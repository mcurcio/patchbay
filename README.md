<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-dark.svg">
    <img alt="patchbay" src="docs/assets/logo.svg" width="440">
  </picture>
</p>

patchbay is a React component library for apps that draw a live graph and let people edit it:
patch editors, pipeline and workflow builders, signal-flow and routing tools, dashboards over a
running engine. It gives you design tokens with light and dark themes, a brand mechanism so your
app keeps its own look, and accessible components that work from the keyboard and on a phone.

patchbay draws and handles interaction. Your app keeps its data, its protocol and its editing
model: components take props and report what the person did through callbacks.

**Status:** early (0.x). The tokens, the icon set, the primitives, the first composites and hooks, the level
meter, the graph layer (node box, port rows, wires, connection hints, canvas tools) and the app
shell are built; the rest is designed in
[`docs/design/patchbay.md`](docs/design/patchbay.md) and not built yet. Expect
breaking changes between minor versions until 1.0.

## Install

```bash
npm install @mcurcio/patchbay react react-dom
```

React 19 is a peer dependency. The graph layer (`@mcurcio/patchbay/graph`) also needs
`@xyflow/react` 12 (12.1.0 or newer), and the code views can highlight [knobly](https://github.com/mcurcio/knobly)
text if you install `knobly`; both are optional, needed only by the parts that use them. The icon
set (`@mcurcio/patchbay/icons`) draws [Lucide](https://lucide.dev)'s icons through `lucide-react`
(ISC), patchbay's one dependency, which your package manager installs with it; it is not bundled
into patchbay, so your bundler keeps only the icons you import.

### Browsers

The stylesheets are written for Chrome and Edge 120, Firefox 121 and Safari 16.4, or newer: they use
`:dir()`, `:has()` and `color-mix()`, and the build keeps them as written.

## Quickstart

Load the tokens once, at your app's entry, then use the components:

```tsx
import "@mcurcio/patchbay/tokens.css";
import "@mcurcio/patchbay/base.css"; // optional: body font, background and focus ring from the tokens
import { Button, Field, Pill, TextInput, ThemeSwitch } from "@mcurcio/patchbay/primitives";
import { useTheme } from "@mcurcio/patchbay/hooks";

export function Example() {
  const [theme, setTheme] = useTheme(); // "system" | "light" | "dark", kept in localStorage
  return (
    <form>
      <ThemeSwitch choice={theme} onChoose={setTheme} />
      <Field label="Name" hint="Letters and digits">
        <TextInput name="name" />
      </Field>
      <Pill tone="ok" label="running" />
      <Button tone="primary" type="submit">
        Save
      </Button>
    </form>
  );
}
```

The theme follows the system until the person picks one; `data-theme="light"` or `"dark"` on
`<html>` chooses it. `themeScript()` from `/hooks` gives the inline script that applies a kept
choice before the first paint.

## Your own look: brands

A brand is a stylesheet of your own that overrides patchbay's `--pb-` tokens under
`:root[data-brand="your-app"]`, for light and dark. Load it after `tokens.css` and set
`data-brand` on `<html>`. [`docs/tokens.md`](docs/tokens.md) lists every token and says how to
write a brand; [`examples/brands/`](examples/brands/) has two worked examples.

## Documentation

- [`docs/language.md`](docs/language.md): the design language, how an app on patchbay looks and
  behaves: its principles, [foundations](docs/foundations.md), [UX rules](docs/ux-rules.md) and
  [patterns for editing a live graph](docs/patterns.md)
- [`docs/tokens.md`](docs/tokens.md): the tokens, the themes, writing a brand, and the contrast rules,
  with `@mcurcio/patchbay/testing`'s `checkBrandContrast` to hold your brand to them in your own tests
- [`docs/components.md`](docs/components.md): every built component and hook, with props, keyboard
  and touch behaviour
- [`docs/icons.md`](docs/icons.md): the icon set, how an icon draws and is named, and every icon
- [Storybook](https://mcurcio.github.io/patchbay/): every component's states under each example
  brand and theme, and the design language's foundations and patterns shown live (`pnpm storybook`
  in a clone)

## Contributing

Bug reports, ideas and pull requests are welcome: see [`CONTRIBUTING.md`](CONTRIBUTING.md), and
please follow the [Code of Conduct](CODE_OF_CONDUCT.md). Security issues: [`SECURITY.md`](SECURITY.md).

## License

[MIT](LICENSE)
