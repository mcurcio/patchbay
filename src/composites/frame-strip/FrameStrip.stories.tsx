import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { tokenColor } from "../../test/token-color";
import { FrameStrip } from "./FrameStrip";

/** A neutral run of colours: a slow sweep through the hues, as an output that draws a colour per frame. */
const sweep = Array.from({ length: 48 }, (_, index) => `hsl(${String(index * 7.5)} 70% 50%)`);

/** A neutral run of levels between 0 and 1: a slow wave. */
const wave = Array.from({ length: 60 }, (_, index) => 0.5 + 0.5 * Math.sin(index / 5));

const meta = {
  title: "Composites/FrameStrip",
  component: FrameStrip,
  args: { label: "Output 1", frames: sweep, start: 0, end: 4.8 },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 480 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof FrameStrip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Colour frames, each drawn in the colour the app gives. */
export const Colors: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("figure", { name: "Output 1" })).toBeInTheDocument();
    await expect(canvas.getByRole("img", { name: "48 frames from 0 to 4.8" })).toBeInTheDocument();
  },
};

/** Number frames, each in the accent at its level between min and max. */
export const Levels: Story = {
  args: { frames: wave, end: 6 },
  play: async ({ canvasElement }) => {
    const cells = canvasElement.querySelectorAll(".pb-frame-strip-cell[data-kind='level']");
    await expect(cells).toHaveLength(60);
  },
};

/** A computed colour as 0 to 255 channels, whether the browser writes it as rgb() or color(srgb ...). */
function channels(color: string): number[] {
  const parts = (color.match(/[\d.]+/g) ?? []).map(Number);
  return color.startsWith("color(") ? parts.slice(0, 3).map((part) => Math.round(part * 255)) : parts.slice(0, 3);
}

/** A number range of the app's own: -60 to 0. The full level is the accent, the empty one the track. */
export const Range: Story = {
  args: { frames: [-60, -48, -36, -24, -12, 0, -12, -24, -36, -48], min: -60, max: 0, end: 1 },
  play: async ({ canvasElement }) => {
    const cells = [...canvasElement.querySelectorAll(".pb-frame-strip-cell")].map((cell) =>
      channels(getComputedStyle(cell).backgroundColor),
    );
    await expect(cells[5]).toEqual(channels(tokenColor(canvasElement, "accent")));
    await expect(cells[0]).toEqual(channels(tokenColor(canvasElement, "sunken")));
    await expect(cells[2]).not.toBe(cells[0]);
    await expect(cells[2]).not.toBe(cells[5]);
  },
};

/** Frames with no value (null) between others: the track shows through. */
export const Gaps: Story = {
  args: { frames: ["#2563eb", "#2563eb", null, null, "#16a34a", 0.8, null, 0.2], end: 8 },
};

/** The axis in the app's words, and a caption. */
export const AxisAndCaption: Story = {
  args: {
    frames: wave,
    end: 6,
    labels: { time: (time: number) => `${time.toFixed(1)} s` },
    caption: "The last six seconds",
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("6.0 s")).toBeInTheDocument();
    await expect(canvas.getByText("The last six seconds")).toBeInTheDocument();
  },
};

/** Many frames in a narrow box, a node's width. */
export const Narrow: Story = {
  args: { frames: Array.from({ length: 240 }, (_, index) => (index % 40) / 40), end: 24 },
  decorators: [
    (Story) => (
      <div style={{ width: 240 }}>
        <Story />
      </div>
    ),
  ],
};

/** No frames: the strip says so. */
export const Empty: Story = {
  args: { frames: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No frames")).toBeInTheDocument();
  },
};

/** Unavailable: the app's reason in place of the frames. */
export const Unavailable: Story = {
  args: { reason: "Not running: start it to see its frames" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Not running: start it to see its frames")).toBeInTheDocument();
    await expect(canvas.queryByRole("img")).toBeNull();
  },
};

/** Levels under the example harbor brand in dark, so the accessibility check covers its contrast too. */
export const LevelsHarborDark: Story = { ...Levels, globals: { brand: "harbor", theme: "dark" } };

/** Unavailable under the example ember brand in light. */
export const UnavailableEmberLight: Story = { ...Unavailable, globals: { brand: "ember", theme: "light" } };

/** Levels and a caption in the base theme's dark. */
export const AxisAndCaptionDark: Story = { ...AxisAndCaption, globals: { theme: "dark" } };
