import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef } from "react";
import { expect, fn, waitFor } from "storybook/test";
import { tokenColor } from "../../test/token-color";
import { underTouch } from "../../test/touch-rules";
import { CopyButton, type CopyButtonProps } from "./CopyButton";

/** Gives the page a clipboard that takes a write (and keeps it here) or refuses it, so no story needs a permission. */
function stubClipboard(accepts: boolean): { written: string[] } {
  const written: string[] = [];
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: (text: string) => {
        if (!accepts) return Promise.reject(new DOMException("refused", "NotAllowedError"));
        written.push(text);
        return Promise.resolve();
      },
    },
  });
  return { written };
}

/** A value shown in code type with its copy button after it, as an app sets one. */
function Demo(props: Omit<CopyButtonProps, "target">) {
  const code = useRef<HTMLElement>(null);
  return (
    <p
      style={{
        display: "flex",
        alignItems: "center",
        gap: "var(--pb-space-2)",
        margin: 0,
        color: "var(--pb-text)",
        fontSize: "var(--pb-text-md)",
      }}
    >
      <code ref={code} style={{ fontFamily: "var(--pb-font-code)" }}>
        {props.text}
      </code>
      <CopyButton {...props} target={code} />
    </p>
  );
}

const meta = {
  title: "Primitives/CopyButton",
  component: CopyButton,
  args: { text: "K7Q-42X", onCopy: fn() },
  render: (args) => <Demo {...args} />,
} satisfies Meta<typeof CopyButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A press copies the text, says Copied politely, and shows the check mark in the ok tone for a moment. */
export const Default: Story = {
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const clipboard = stubClipboard(true);
    const button = canvas.getByRole("button", { name: "Copy" });
    await userEvent.click(button);
    await waitFor(() => expect(args.onCopy).toHaveBeenCalledWith("copied"));
    await expect(clipboard.written).toEqual(["K7Q-42X"]);
    await expect(canvasElement.querySelector("[aria-live=polite]")).toHaveTextContent("Copied");
    await expect(button.querySelector("svg")).toHaveClass("pb-check-glyph");
    const glyph = button.querySelector(".pb-icon-button-glyph");
    if (glyph === null) throw new Error("no glyph");
    await expect(getComputedStyle(glyph).color).toBe(tokenColor(canvasElement, "ok"));
  },
};

/** Under the example harbor brand in dark. */
export const DefaultHarborDark: Story = { ...Default, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const DefaultEmberLight: Story = { ...Default, globals: { brand: "ember", theme: "light" } };

/** The check mark goes back to the clipboard after its moment. */
export const AfterTheMoment: Story = {
  args: { copiedFor: 200 },
  play: async ({ canvas, userEvent }) => {
    stubClipboard(true);
    const button = canvas.getByRole("button", { name: "Copy" });
    await userEvent.click(button);
    await waitFor(() => expect(button).toHaveAttribute("data-copied"));
    await waitFor(() => expect(button).not.toHaveAttribute("data-copied"));
    await expect(button.querySelector("svg")).toHaveClass("pb-clipboard-glyph");
  },
};

/** The clipboard refuses: the shown text is selected instead, and the region says to copy it with the keyboard. */
export const Refused: Story = {
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    stubClipboard(false);
    await userEvent.click(canvas.getByRole("button", { name: "Copy" }));
    await waitFor(() => expect(args.onCopy).toHaveBeenCalledWith("selected"));
    await expect(window.getSelection()?.toString()).toBe("K7Q-42X");
    await expect(canvasElement.querySelector("[aria-live=polite]")).toHaveTextContent(/the text is selected/);
  },
};

/** From the keyboard: Tab reaches it, its ring is the accent's, and Enter copies. */
export const Keyboard: Story = {
  play: async ({ args, canvas, userEvent }) => {
    stubClipboard(true);
    await userEvent.tab();
    const button = canvas.getByRole("button", { name: "Copy" });
    await expect(button).toHaveFocus();
    await expect(getComputedStyle(button).outlineStyle).toBe("solid");
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(args.onCopy).toHaveBeenCalledWith("copied"));
  },
};

/** Compact, in a dense row. */
export const Small: Story = {
  args: { size: "sm" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button").getBoundingClientRect().height).toBe(22);
  },
};

/** On touch it is a full target, edged at rest. */
export const Touch: Story = {
  args: { size: "sm" },
  play: async ({ canvas }) => {
    await underTouch(async () => {
      await expect(canvas.getByRole("button").getBoundingClientRect().height).toBeGreaterThanOrEqual(36);
    });
  },
};

/** Its words through labels. */
export const Labels: Story = {
  args: { labels: { copy: "Copy the code", copied: "Kopiert" } },
  play: async ({ canvas, canvasElement, userEvent }) => {
    stubClipboard(true);
    await userEvent.click(canvas.getByRole("button", { name: "Copy the code" }));
    await waitFor(() => expect(canvasElement.querySelector("[aria-live=polite]")).toHaveTextContent("Kopiert"));
  },
};

/** In right-to-left text the button follows the value at the inline end, on the left. */
export const RightToLeft: Story = {
  render: (args) => (
    <div dir="rtl">
      <Demo {...args} />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const button = canvas.getByRole("button").getBoundingClientRect();
    const code = canvasElement.querySelector("code")?.getBoundingClientRect();
    await expect(button.right <= (code?.left ?? 0)).toBe(true);
  },
};
