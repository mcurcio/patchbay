// CopyButton: a press writing its text to the clipboard, the check mark for a moment after, the outcome said in a
// polite live region there from the start; the target's text selected where the clipboard is missing or refuses; its
// words through labels; and its stylesheet's tone and forced-colours rules.
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { COPIED_FOR_MS, CopyButton, defaultCopyButtonLabels } from "./CopyButton";
import css from "./CopyButton.css?raw";

/** Puts a clipboard on the navigator, or takes it away, for one test. */
function clipboard(writeText: ((text: string) => Promise<void>) | undefined) {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: writeText === undefined ? undefined : { writeText },
  });
}

afterEach(() => {
  vi.useRealTimers();
  clipboard(undefined);
});

describe("CopyButton", () => {
  it("is an icon button named Copy with the clipboard glyph, and a polite region there from the start", () => {
    render(<CopyButton text="A1B2" />);
    const button = screen.getByRole("button", { name: "Copy" });
    expect(button).toHaveClass("pb-icon-button", "pb-copy-button");
    expect(button).toHaveAttribute("title", "Copy");
    expect(button.querySelector("svg")).toHaveClass("pb-clipboard-glyph");
    const region = document.querySelector(".pb-copy-button-announce");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toHaveTextContent("");
  });

  it("writes its text to the clipboard, says Copied and shows the check mark for a moment", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const writeText = vi.fn(() => Promise.resolve());
    clipboard(writeText);
    const onCopy = vi.fn();
    render(<CopyButton text="A1B2" onCopy={onCopy} />);
    const button = screen.getByRole("button", { name: "Copy" });
    await userEvent.click(button);
    expect(writeText).toHaveBeenCalledWith("A1B2");
    expect(onCopy).toHaveBeenCalledWith("copied");
    expect(document.querySelector(".pb-copy-button-announce")).toHaveTextContent("Copied");
    expect(button).toHaveAttribute("data-copied");
    expect(button.querySelector("svg")).toHaveClass("pb-check-glyph");
    expect(button).toHaveAccessibleName("Copy");
    act(() => {
      vi.advanceTimersByTime(COPIED_FOR_MS);
    });
    expect(button).not.toHaveAttribute("data-copied");
    expect(button.querySelector("svg")).toHaveClass("pb-clipboard-glyph");
  });

  it("selects the target's text when the clipboard refuses, and says so", async () => {
    clipboard(() => Promise.reject(new Error("denied")));
    const target = createRef<HTMLElement>();
    const onCopy = vi.fn();
    render(
      <>
        <code ref={target}>A1B2</code>
        <CopyButton text="A1B2" target={target} onCopy={onCopy} />
      </>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onCopy).toHaveBeenCalledWith("selected");
    expect(window.getSelection()?.toString()).toBe("A1B2");
    expect(document.querySelector(".pb-copy-button-announce")).toHaveTextContent(defaultCopyButtonLabels.selected);
    expect(screen.getByRole("button")).not.toHaveAttribute("data-copied");
  });

  it("selects an input's value, focused, where there is no clipboard at all", async () => {
    const target = createRef<HTMLInputElement>();
    render(
      <>
        <input ref={target} readOnly defaultValue="A1B2" aria-label="Code" />
        <CopyButton text="A1B2" target={target} />
      </>,
    );
    await userEvent.click(screen.getByRole("button"));
    const input = screen.getByRole("textbox");
    expect(input).toHaveFocus();
    expect(input).toHaveProperty("selectionStart", 0);
    expect(input).toHaveProperty("selectionEnd", 4);
  });

  it("says it could not copy when the clipboard refuses and there is no target", async () => {
    const onCopy = vi.fn();
    render(<CopyButton text="A1B2" onCopy={onCopy} />);
    await userEvent.click(screen.getByRole("button"));
    expect(onCopy).toHaveBeenCalledWith("refused");
    expect(document.querySelector(".pb-copy-button-announce")).toHaveTextContent("Could not copy");
  });

  it("leaves a press its onClick prevented alone, and passes IconButton's props through", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    clipboard(writeText);
    const ref = createRef<HTMLButtonElement>();
    render(
      <CopyButton
        text="A1B2"
        size="sm"
        ref={ref}
        className="mine"
        onClick={(event) => {
          event.preventDefault();
        }}
      />,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(writeText).not.toHaveBeenCalled();
    expect(ref.current).toHaveClass("pb-copy-button", "mine");
    expect(ref.current).toHaveAttribute("data-size", "sm");
  });

  it("takes its words through labels", async () => {
    clipboard(() => Promise.resolve());
    render(<CopyButton text="A1B2" labels={{ copy: "Copy the code", copied: "Kopiert" }} />);
    await userEvent.click(screen.getByRole("button", { name: "Copy the code" }));
    expect(document.querySelector(".pb-copy-button-announce")).toHaveTextContent("Kopiert");
  });

  it("draws the check in the ok tone, and in the button's text colour under forced colours", () => {
    expect(css).toMatch(/\[data-copied\] \.pb-icon-button-glyph \{\s*color: var\(--pb-ok\);/);
    expect(css).toMatch(/@media \(forced-colors: active\)[^@]*ButtonText/);
  });
});
