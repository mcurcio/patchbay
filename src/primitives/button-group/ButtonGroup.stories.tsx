import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn } from "storybook/test";
import { tokenColor } from "../../test/token-color";
import { underTouch } from "../../test/touch-rules";
import { GridGlyph, ListGlyph, PauseGlyph, PlayGlyph, RefreshGlyph } from "../../icons";
import { Button } from "../button";
import { IconButton } from "../icon-button";
import { ButtonGroup, type ButtonGroupProps } from "./ButtonGroup";

const views = [
  { value: "list", label: "List" },
  { value: "grid", label: "Grid" },
  { value: "board", label: "Board" },
];

/** The story holds the choice, as an app does. */
function Held(args: ButtonGroupProps) {
  const [value, setValue] = useState(args.value);
  return (
    <ButtonGroup
      {...args}
      value={value}
      onChange={(next) => {
        setValue(next);
        args.onChange?.(next);
      }}
    />
  );
}

const meta = {
  title: "Primitives/ButtonGroup",
  component: ButtonGroup,
  args: { label: "Run" },
} satisfies Meta<typeof ButtonGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

const actions = (
  <>
    <Button>Start</Button>
    <Button>Stop</Button>
    <Button>Restart</Button>
  </>
);

/** Actions joined as one control: one tab stop, the arrows moving between them. */
export const Actions: Story = {
  args: { children: actions },
  play: async ({ canvas, userEvent }) => {
    const [start, stop, restart] = canvas.getAllByRole("button");
    if (start === undefined || stop === undefined || restart === undefined) throw new Error("no buttons");
    // Joined: each button after the first overlaps the one before it by the 1 px line.
    await expect(stop.getBoundingClientRect().left).toBeCloseTo(start.getBoundingClientRect().right - 1, 0);
    await expect(getComputedStyle(start).borderStartEndRadius).toBe("0px");
    await expect(getComputedStyle(start).borderStartStartRadius).not.toBe("0px");
    await userEvent.tab();
    await expect(start).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(stop).toHaveFocus();
    await userEvent.keyboard("{End}");
    await expect(restart).toHaveFocus();
  },
};

/** A segmented choice of one: the pressed option in the accent on the sunken face. */
export const Segmented: Story = {
  args: { label: "View", options: views, value: "grid", onChange: fn() },
  render: (args) => <Held {...args} />,
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const grid = canvas.getByRole("button", { name: "Grid" });
    await expect(grid).toHaveAttribute("aria-pressed", "true");
    await expect(getComputedStyle(grid).color).toBe(tokenColor(canvasElement, "accent"));
    await userEvent.click(canvas.getByRole("button", { name: "Board" }));
    await expect(args.onChange).toHaveBeenCalledWith("board");
    await expect(canvas.getByRole("button", { name: "Board" })).toHaveAttribute("aria-pressed", "true");
    await expect(grid).toHaveAttribute("aria-pressed", "false");
  },
};

/** The pressed option holds the tab stop; the arrows move the focus, Space or Enter picks. */
export const SegmentedKeyboard: Story = {
  args: { label: "View", options: views, value: "board", onChange: fn() },
  render: (args) => <Held {...args} />,
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.tab();
    const board = canvas.getByRole("button", { name: "Board" });
    await expect(board).toHaveFocus();
    await expect(getComputedStyle(board).outlineWidth).toBe("2px");
    await userEvent.keyboard("{ArrowLeft}");
    await expect(canvas.getByRole("button", { name: "Grid" })).toHaveFocus();
    await expect(args.onChange).not.toHaveBeenCalled();
    await userEvent.keyboard("{Enter}");
    await expect(args.onChange).toHaveBeenCalledWith("grid");
  },
};

/** Small options, and one that cannot be picked, which the arrows pass over. */
export const SmallWithDisabled: Story = {
  args: {
    label: "View",
    size: "sm",
    options: [views[0], { value: "grid", label: "Grid", disabled: true }, views[2]].filter((o) => o !== undefined),
    value: "list",
  },
  render: (args) => <Held {...args} />,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole("button", { name: "Grid" })).toBeDisabled();
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getByRole("button", { name: "Board" })).toHaveFocus();
  },
};

/** Every option disabled, as when the app shows a choice the person cannot change here: the pressed one keeps the accent
 * on the sunken face, so the choice in force still shows. */
export const PressedAndDisabled: Story = {
  args: {
    label: "View",
    options: views.map((view) => ({ ...view, disabled: true })),
    value: "grid",
  },
  play: async ({ canvas, canvasElement }) => {
    const grid = canvas.getByRole("button", { name: "Grid", pressed: true });
    await expect(grid).toBeDisabled();
    await expect(getComputedStyle(grid).backgroundColor).toBe(tokenColor(canvasElement, "sunken"));
    await expect(getComputedStyle(grid).color).toBe(tokenColor(canvasElement, "accent"));
    const list = canvas.getByRole("button", { name: "List" });
    await expect(getComputedStyle(list).backgroundColor).toBe(tokenColor(canvasElement, "raised"));
  },
};

/** Glyph options, each named by its `name`. */
export const Glyphs: Story = {
  args: {
    label: "Layout",
    options: [
      { value: "list", label: <ListGlyph />, name: "List" },
      { value: "grid", label: <GridGlyph />, name: "Grid" },
    ],
    value: "list",
  },
  render: (args) => <Held {...args} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Grid" })).toHaveAttribute("aria-pressed", "false");
  },
};

/** IconButtons joined: in a group they take Button's face and edge at rest. */
export const IconButtons: Story = {
  args: {
    children: (
      <>
        <IconButton label="Play">
          <PlayGlyph />
        </IconButton>
        <IconButton label="Pause">
          <PauseGlyph />
        </IconButton>
        <IconButton label="Again">
          <RefreshGlyph />
        </IconButton>
      </>
    ),
  },
  play: async ({ canvas, canvasElement }) => {
    const play = canvas.getByRole("button", { name: "Play" });
    await expect(getComputedStyle(play).borderTopColor).toBe(tokenColor(canvasElement, "line-strong"));
  },
};

/** A column: joined top to bottom, up and down move the focus. */
export const Vertical: Story = {
  args: { orientation: "vertical", children: actions },
  play: async ({ canvas, userEvent }) => {
    const [start, stop] = canvas.getAllByRole("button");
    if (start === undefined || stop === undefined) throw new Error("no buttons");
    await expect(stop.getBoundingClientRect().top).toBeCloseTo(start.getBoundingClientRect().bottom - 1, 0);
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}");
    await expect(stop).toHaveFocus();
  },
};

/** Right-to-left text: the first button at the right, rounded at its right; left moves forward. */
export const RightToLeft: Story = {
  args: { children: actions },
  render: (args) => (
    <div dir="rtl">
      <ButtonGroup {...args} />
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    const [start, stop] = canvas.getAllByRole("button");
    if (start === undefined || stop === undefined) throw new Error("no buttons");
    await expect(start.getBoundingClientRect().left).toBeGreaterThan(stop.getBoundingClientRect().left);
    await expect(getComputedStyle(start).borderTopRightRadius).not.toBe("0px");
    await expect(getComputedStyle(start).borderTopLeftRadius).toBe("0px");
    await userEvent.tab();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(stop).toHaveFocus();
  },
};

/** On a touch screen each button is a 36 px target. */
export const Touch: Story = {
  args: { label: "View", options: views, value: "list", size: "sm" },
  render: (args) => <Held {...args} />,
  play: async ({ canvas }) => {
    await underTouch(async () => {
      for (const button of canvas.getAllByRole("button")) {
        await expect(button.getBoundingClientRect().height).toBe(36);
      }
    });
  },
};

/** Every look at once. */
export const All: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "var(--pb-space-3)", justifyItems: "start" }}>
      <ButtonGroup label="Run">{actions}</ButtonGroup>
      <Held label="View" options={views} value="grid" />
      <Held label="Compact view" options={views} value="list" size="sm" />
      <ButtonGroup label="Again">
        <IconButton label="Play">
          <PlayGlyph />
        </IconButton>
        <IconButton label="Pause" disabled>
          <PauseGlyph />
        </IconButton>
      </ButtonGroup>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("toolbar")).toHaveLength(4);
  },
};

/** The same set under the example harbor brand in dark. */
export const AllHarborDark: Story = { ...All, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const AllEmberLight: Story = { ...All, globals: { brand: "ember", theme: "light" } };
