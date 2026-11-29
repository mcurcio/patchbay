import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";
import { tokenColor } from "../../test/token-color";
import { underTouch } from "../../test/touch-rules";
import { type Condition, ConditionList } from "./ConditionList";

/** A fixed now, so the times in these stories do not move. */
const NOW = Date.UTC(2026, 10, 29, 15, 0, 0);

const conditions: Condition[] = [
  {
    id: "late",
    active: false,
    count: 3,
    last: NOW - 2 * 3_600_000,
    message: "The input arrived late.",
    subject: "first",
    code: "W2",
  },
  {
    id: "full",
    active: true,
    count: 1,
    last: NOW - 4 * 60_000,
    message: "The output is full, so new values are dropped until it drains.",
    code: "E4",
    severity: "error",
  },
  { id: "refused", active: false, count: 1, last: NOW - 9 * 60_000, message: "A setting was refused." },
  { id: "behind", active: true, count: 12, last: NOW - 20_000, message: "Falling behind.", subject: "second" },
];

const meta = {
  title: "Composites/ConditionList",
  component: ConditionList,
  args: { conditions, now: NOW, locale: "en" },
  argTypes: { conditions: { control: false } },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: "480px" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ConditionList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Active conditions first, marked by their severity's icon in its tone; settled ones after, a check, muted. */
export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    const rows = within(canvas.getByRole("list", { name: "Conditions" })).getAllByRole("listitem");
    await expect(rows.map((row) => row.getAttribute("data-state"))).toEqual(["active", "active", "settled", "settled"]);
    await expect(rows[0]).toHaveTextContent(/^Active: Falling behind\.second12 timeslast 20 sec\. ago$/);
    const error = rows[1]?.querySelector(".pb-severity-mark");
    if (error === null || error === undefined) throw new Error("no mark");
    await expect(getComputedStyle(error).color).toBe(tokenColor(canvasElement, "err"));
    await expect(getComputedStyle(rows[2] ?? document.body).color).toBe(tokenColor(canvasElement, "muted"));
    await expect(rows[2]?.querySelector("svg")).toHaveClass("pb-check-circle-glyph");
  },
};

/** Under the example harbor brand in dark. */
export const DefaultHarborDark: Story = { ...Default, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const DefaultEmberLight: Story = { ...Default, globals: { brand: "ember", theme: "light" } };

/** Subjects the app can go to: each an EntityLink, reached by Tab with the accent's ring. */
export const SubjectLinks: Story = {
  args: { onSubject: fn() },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.tab();
    const link = canvas.getByRole("button", { name: "second" });
    await expect(link).toHaveFocus();
    await expect(getComputedStyle(link).outlineStyle).toBe("solid");
    await userEvent.keyboard("{Enter}");
    await expect(args.onSubject).toHaveBeenCalledWith("second", conditions[3]);
  },
};

/** None. */
export const Empty: Story = {
  args: { conditions: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No conditions")).toBeInTheDocument();
  },
};

/** On touch its words are 16 px. */
export const Touch: Story = {
  play: async ({ canvas }) => {
    await underTouch(async () => {
      await expect(getComputedStyle(canvas.getAllByRole("listitem")[0] ?? document.body).fontSize).toBe("16px");
    });
  },
};

/** Its words through labels. */
export const Labels: Story = {
  args: { labels: { list: "Zustände", active: "Aktiv", count: (n) => `${String(n)} mal`, last: "zuletzt" } },
  play: async ({ canvas }) => {
    const rows = within(canvas.getByRole("list", { name: "Zustände" })).getAllByRole("listitem");
    await expect(rows[0]).toHaveTextContent(/^Aktiv: Falling behind\.second12 malzuletzt/);
  },
};

/** In right-to-left text the mark sits at the inline start, on the right. */
export const RightToLeft: Story = {
  decorators: [
    (Story) => (
      <div dir="rtl">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    const row = canvas.getAllByRole("listitem")[0];
    const mark = row?.querySelector(".pb-condition-mark")?.getBoundingClientRect();
    const message = row?.querySelector(".pb-condition-message")?.getBoundingClientRect();
    await expect((mark?.left ?? 0) > (message?.left ?? 0)).toBe(true);
  },
};
