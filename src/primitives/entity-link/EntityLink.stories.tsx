import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";
import { tokenColor } from "../../test/token-color";
import { underTouch } from "../../test/touch-rules";
import { NodeGlyph, PortGlyph } from "../../icons";
import { KeyValue } from "../key-value";
import { EntityLink } from "./EntityLink";

const meta = {
  title: "Primitives/EntityLink",
  component: EntityLink,
  args: { children: "first", onSelect: fn() },
} satisfies Meta<typeof EntityLink>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The name in the accent on a sunken chip; a press asks the app to select the thing. */
export const Default: Story = {
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const link = canvas.getByRole("button", { name: "first" });
    await expect(getComputedStyle(link).color).toBe(tokenColor(canvasElement, "accent"));
    await userEvent.click(link);
    await expect(args.onSelect).toHaveBeenCalledTimes(1);
  },
};

/** Inline in a sentence: it takes the text's size and keeps the line's height. */
export const InText: Story = {
  render: (args) => (
    <p style={{ maxWidth: 360, margin: 0, fontSize: "var(--pb-text-md)", lineHeight: 1.5 }}>
      The value comes from <EntityLink {...args} /> and goes on to{" "}
      <EntityLink onSelect={args.onSelect}>second</EntityLink>, where it is kept.
    </p>
  ),
  play: async ({ canvas, canvasElement }) => {
    const paragraph = canvasElement.querySelector("p");
    if (paragraph === null) throw new Error("no paragraph");
    const link = canvas.getByRole("button", { name: "first" });
    await expect(getComputedStyle(link).fontSize).toBe(getComputedStyle(paragraph).fontSize);
    // The chip sits within the line box: no taller than the paragraph's line.
    await expect(link.getBoundingClientRect().height).toBeLessThanOrEqual(
      parseFloat(getComputedStyle(paragraph).lineHeight) + 2,
    );
  },
};

/** Reached by Tab; Enter and Space press it; the focus ring is the accent's. */
export const Keyboard: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.tab();
    const link = canvas.getByRole("button");
    await expect(link).toHaveFocus();
    await expect(getComputedStyle(link).outlineWidth).toBe("2px");
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    await expect(args.onSelect).toHaveBeenCalledTimes(2);
  },
};

/** With a glyph of the icon set before the name, and a name written as code. */
export const IconAndCode: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: "var(--pb-space-2)" }}>
      <EntityLink {...args} icon={<NodeGlyph />} />
      <EntityLink {...args} icon={<PortGlyph />} font="code">
        first:out
      </EntityLink>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "first" })).toBeVisible();
    const code = canvas.getByRole("button", { name: "first:out" });
    await expect(getComputedStyle(code).fontFamily).not.toBe(
      getComputedStyle(canvas.getByRole("button", { name: "first" })).fontFamily,
    );
  },
};

/** A thing that is gone: muted and not pressable. */
export const Disabled: Story = {
  args: { disabled: true, children: "removed" },
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const link = canvas.getByRole("button");
    await expect(getComputedStyle(link).color).toBe(tokenColor(canvasElement, "muted"));
    await userEvent.click(link);
    await expect(args.onSelect).not.toHaveBeenCalled();
  },
};

/** A long name wraps inside its chip, never past the column. */
export const LongName: Story = {
  args: { children: "a-thing-with-a-very-long-name-that-keeps-going-without-a-single-space-in-it" },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 200 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button").getBoundingClientRect().width).toBeLessThanOrEqual(200);
  },
};

/** In a list of facts, each value a reference. */
export const InFacts: Story = {
  render: (args) => (
    <KeyValue
      label="Ends"
      rows={[
        {
          key: "From",
          value: (
            <EntityLink {...args} font="code">
              first:out
            </EntityLink>
          ),
        },
        {
          key: "To",
          value: (
            <EntityLink {...args} font="code">
              second:in
            </EntityLink>
          ),
        },
      ]}
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("button")).toHaveLength(2);
  },
};

/** Right-to-left text: the glyph at the right, before the name. */
export const RightToLeft: Story = {
  render: (args) => (
    <div dir="rtl">
      <EntityLink {...args} icon={<NodeGlyph />} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const icon = canvasElement.querySelector(".pb-entity-link-icon")?.getBoundingClientRect();
    const name = canvasElement.querySelector(".pb-entity-link-name")?.getBoundingClientRect();
    if (icon === undefined || name === undefined) throw new Error("no parts");
    await expect(icon.left).toBeGreaterThan(name.left);
  },
};

/** On a touch screen the hit area is a 36 px target round the chip; the chip keeps its size. */
export const Touch: Story = {
  play: async ({ canvas }) => {
    const link = canvas.getByRole("button");
    const before = link.getBoundingClientRect().height;
    await underTouch(async () => {
      await expect(link.getBoundingClientRect().height).toBe(before);
      const area = getComputedStyle(link, "::before");
      await expect(area.height).toBe("36px");
      await expect(parseFloat(area.width)).toBeGreaterThanOrEqual(36);
    });
  },
};

/** Every look at once. */
export const All: Story = {
  render: (args) => (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--pb-space-3)", alignItems: "baseline" }}>
      <EntityLink {...args} />
      <EntityLink {...args} icon={<NodeGlyph />}>
        with a glyph
      </EntityLink>
      <EntityLink {...args} font="code">
        first:out
      </EntityLink>
      <EntityLink {...args} disabled>
        removed
      </EntityLink>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("button")).toHaveLength(4);
  },
};

/** The same set under the example harbor brand in dark. */
export const AllHarborDark: Story = { ...All, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const AllEmberLight: Story = { ...All, globals: { brand: "ember", theme: "light" } };
