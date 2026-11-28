import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect } from "storybook/test";
import { Field, IconButton, TextInput } from "../../primitives";
import * as icons from "..";
import type { IconGlyphProps } from "..";

type IconComponent = (props: IconGlyphProps) => React.JSX.Element;

const all = Object.entries(icons as unknown as Record<string, IconComponent>).sort(([a], [b]) => a.localeCompare(b));

/** Every icon in the set with its name, and a search over the names. */
function Catalogue() {
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase();
  const shown = all.filter(([name]) => name.toLowerCase().includes(words));
  return (
    <div style={{ display: "grid", gap: "var(--pb-space-3)" }}>
      <div style={{ maxWidth: "320px" }}>
        <Field label="Search the icons" hint={`${String(shown.length)} of ${String(all.length)}`}>
          <TextInput
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
            }}
          />
        </Field>
      </div>
      <ul
        aria-label="Icons"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
          gap: "var(--pb-space-2)",
          listStyle: "none",
          margin: 0,
          padding: 0,
        }}
      >
        {shown.map(([name, Icon]) => (
          <li
            key={name}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--pb-space-2)",
              padding: "var(--pb-space-2)",
              color: "var(--pb-text)",
              fontFamily: "var(--pb-font-code)",
              fontSize: "var(--pb-text-sm)",
            }}
          >
            <Icon />
            <span>{name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const meta = {
  title: "Icons/Catalogue",
  component: Catalogue,
} satisfies Meta<typeof Catalogue>;

export default meta;
type Story = StoryObj<typeof meta>;

/** All the icons, searchable by name; each drawn in the 16 px box at a 1.75 px stroke, hidden from screen readers. */
export const All: Story = {
  play: async ({ canvas, canvasElement, userEvent }) => {
    const list = canvas.getByRole("list", { name: "Icons" });
    await expect(list.querySelectorAll("li")).toHaveLength(all.length);
    for (const svg of list.querySelectorAll<SVGSVGElement>("svg.pb-icon")) {
      const box = svg.getBoundingClientRect();
      await expect([box.width, box.height]).toEqual([16, 16]);
      await expect(svg).toHaveAttribute("aria-hidden", "true");
    }
    await userEvent.type(canvas.getByRole("searchbox", { name: "Search the icons" }), "chevron");
    const found = [...list.querySelectorAll("li")].map((item) => item.textContent);
    await expect(found).toEqual(["ChevronDownGlyph", "ChevronLeftGlyph", "ChevronRightGlyph", "ChevronUpGlyph"]);
    await expect(canvasElement.querySelectorAll("svg.pb-icon")).toHaveLength(4);
  },
};

/** Under the example harbor brand in dark. */
export const AllHarborDark: Story = { globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const AllEmberLight: Story = { globals: { brand: "ember", theme: "light" } };

/**
 * On a control, the control names the icon and the icon is hidden; alone, an icon that means something is named by its
 * `title` (an image, with the title as its tooltip) or `aria-label`.
 */
export const Named: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "var(--pb-space-3)", alignItems: "center", color: "var(--pb-text)" }}>
      <IconButton label="Save">
        <icons.SaveGlyph />
      </IconButton>
      <IconButton label="Undo">
        <icons.UndoGlyph />
      </IconButton>
      <span style={{ color: "var(--pb-warn)" }}>
        <icons.WarningGlyph title="Out of date" />
      </span>
      <icons.OfflineGlyph aria-label="Offline" />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Save" })).toBeVisible();
    await expect(canvas.getByRole("img", { name: "Out of date" })).toBeVisible();
    await expect(canvas.getByRole("img", { name: "Offline" })).toBeVisible();
  },
};
