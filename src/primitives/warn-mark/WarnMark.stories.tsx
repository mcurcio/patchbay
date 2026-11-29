import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { tokenColor } from "../../test/token-color";
import { WarnMark } from "./WarnMark";

const meta = {
  title: "Primitives/WarnMark",
  component: WarnMark,
  args: { label: "rose in the last minute" },
} satisfies Meta<typeof WarnMark>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The mark alone: the icon set's warning in the warning tone, in the glyph box; its words are for screen readers only. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const mark = canvasElement.querySelector(".pb-warn-mark");
    await expect(mark).toHaveAttribute("aria-hidden", "true");
    if (mark === null) throw new Error("no mark");
    await expect(getComputedStyle(mark).color).toBe(tokenColor(canvasElement, "warn"));
    const icon = mark.querySelector("svg.pb-warning-glyph");
    await expect(icon?.getBoundingClientRect().width).toBe(16);
    await expect(icon?.getBoundingClientRect().height).toBe(16);
    await expect(canvas.getByText("rose in the last minute")).toBeInTheDocument();
  },
};

/** Its meaning on hover. */
export const WithTitle: Story = { args: { title: "Retries rose in the last minute" } };

/** Beside the words it marks, as it sits in text. */
export const InText: Story = {
  render: (args) => (
    <span>
      Retries <WarnMark {...args} /> 3
    </span>
  ),
};
