import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, waitFor } from "storybook/test";
import { underTouch } from "../../test/touch-rules";
import { Button } from "../../primitives";
import { type Command, type CommandPaletteProps, CommandPalette } from "./CommandPalette";

const commands: Command[] = [
  { id: "add", label: "Add a node", group: "Edit", keys: "Shift+A", hint: "Pick a type, then place it", run: fn() },
  { id: "delete", label: "Delete the selection", group: "Edit", keys: ["Delete", "Backspace"], run: fn() },
  { id: "undo", label: "Undo", group: "Edit", keys: "Mod+Z", run: fn() },
  { id: "fit", label: "Fit view", group: "View", keys: "Shift+1", hint: "Every node in sight", run: fn() },
  { id: "zoom-in", label: "Zoom in", group: "View", keys: "Mod+=", run: fn() },
  { id: "zoom-out", label: "Zoom out", group: "View", keys: "Mod+-", run: fn() },
  { id: "save", label: "Save", group: "File", keys: "Mod+S", run: fn() },
  { id: "export", label: "Export as text", group: "File", disabled: true, hint: "Nothing to export yet", run: fn() },
  { id: "keys", label: "Show the keys", group: "Help", keys: "Shift+?", run: fn() },
];

/** The palette over app state, with a button that opens it again, as an app holds it. */
function Held(args: CommandPaletteProps) {
  const [open, setOpen] = useState(args.open);
  return (
    <div style={{ minHeight: "480px" }}>
      <Button
        onClick={() => {
          setOpen(true);
        }}
      >
        Open the palette
      </Button>
      <CommandPalette
        {...args}
        open={open}
        onClose={() => {
          args.onClose();
          setOpen(false);
        }}
      />
    </div>
  );
}

const meta = {
  title: "Composites/CommandPalette",
  component: CommandPalette,
  render: (args) => <Held {...args} />,
  args: { open: true, onClose: fn(), commands, platform: "other" },
  // The palette covers the page; give the docs page room for it.
  parameters: { docs: { story: { inline: false, height: "520px" } } },
} satisfies Meta<typeof CommandPalette>;

export default meta;
type Story = StoryObj<typeof meta>;

const long: Command[] = [
  {
    id: "route",
    label: "Connect every selected output to the nearest free input of the same type on any node in view",
    group: "Edit",
    hint: "Joins the outputs of the three selected nodes, one wire each, skipping any input already taken",
    keys: "Mod+J",
    run: fn(),
  },
  {
    id: "route-all",
    label: "Connect every output in the whole graph to the nearest free input of the same type on any node",
    group: "Edit",
    hint: "Joins every output that has no wire yet, across the whole graph, one wire each, skipping any input already taken",
    run: fn(),
  },
];

/** True when an element's text is cut: wider than its box, on one line. */
const cut = (element: Element | null | undefined) =>
  element instanceof HTMLElement && element.scrollWidth > element.clientWidth;

/**
 * A row too long for the box: cut with an ellipsis at rest, and written out whole, wrapping, while it is the active
 * row, so a keyboard user reads it without hovering (F20, U47). On touch, where a tap runs a row without making it
 * active, every row is written out.
 */
export const LongRows: Story = {
  args: { commands: long },
  play: async ({ userEvent }) => {
    const [first, second] = screen.getAllByRole("option");
    await expect(first).toHaveAttribute("aria-selected", "true");
    await expect(cut(first?.querySelector(".pb-palette-label"))).toBe(false);
    await expect(cut(first?.querySelector(".pb-palette-hint"))).toBe(false);
    await expect(cut(second?.querySelector(".pb-palette-label"))).toBe(true);
    await expect(cut(second?.querySelector(".pb-palette-hint"))).toBe(true);
    await expect(first?.getBoundingClientRect().height).toBeGreaterThan(second?.getBoundingClientRect().height ?? 0);
    await userEvent.keyboard("{ArrowDown}");
    await expect(second).toHaveAttribute("aria-selected", "true");
    await expect(cut(second?.querySelector(".pb-palette-label"))).toBe(false);
    await expect(cut(first?.querySelector(".pb-palette-label"))).toBe(true);
    await underTouch(async () => {
      for (const option of [first, second]) {
        await expect(cut(option?.querySelector(".pb-palette-label"))).toBe(false);
        await expect(cut(option?.querySelector(".pb-palette-hint"))).toBe(false);
      }
    });
  },
};

/** Centred near the top, every command in its group, the first active. */
export const Centred: Story = {
  play: async () => {
    const field = screen.getByRole("combobox", { name: "Commands" });
    await expect(field).toHaveFocus();
    await expect(screen.getByRole("option", { name: /^Add a node/ })).toHaveAttribute("aria-selected", "true");
  },
};

/** Typing ranks the commands and marks the matched letters; the arrows move and Enter runs. */
export const Typing: Story = {
  args: { open: false },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Open the palette" }));
    await userEvent.keyboard("zo");
    const options = screen.getAllByRole("option");
    await expect(options.map((option) => option.querySelector(".pb-palette-label")?.textContent)).toEqual([
      "Zoom in",
      "Zoom out",
    ]);
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect(commands[5]?.run).toHaveBeenCalled();
    await expect(args.onClose).toHaveBeenCalledOnce();
    await waitFor(() => expect(canvas.getByRole("button", { name: "Open the palette" })).toHaveFocus());
  },
};

/** The same commands with other names to be found by; a keyword is shown only on a row that matched through it. */
const withKeywords: Command[] = commands.map((command) => {
  const keywords: Record<string, string[]> = {
    delete: ["remove", "erase"],
    fit: ["frame all", "show everything"],
    "zoom-in": ["magnify", "enlarge"],
    "zoom-out": ["shrink"],
    keys: ["shortcuts", "help"],
  };
  const own = keywords[command.id];
  return own === undefined ? command : { ...command, keywords: own };
});

/**
 * Typing a word that is no command's label but is a command's keyword: the row is listed below the label matches, its
 * keyword on a quieter line ("also: shortcuts") with the matched letters marked, so the person sees why it is there.
 */
export const KeywordMatch: Story = {
  args: { commands: withKeywords },
  play: async ({ args, userEvent }) => {
    await expect(document.querySelector(".pb-palette-keyword")).toBeNull();
    await userEvent.keyboard("sh");
    const options = screen.getAllByRole("option");
    // "Show the keys" matches by its label, first; "Fit view" and "Zoom out" by their keywords, below it.
    await expect(options[0]?.querySelector(".pb-palette-label")).toHaveTextContent("Show the keys");
    await expect(options[0]?.querySelector(".pb-palette-keyword")).toBeNull();
    const shrink = screen.getByRole("option", { name: /^Zoom out\s*also: shrink/ });
    await expect([...shrink.querySelectorAll(".pb-palette-keyword mark")].map((mark) => mark.textContent)).toEqual([
      "sh",
    ]);
    await expect(screen.getByRole("option", { name: /^Fit view\s*also: show everything/ })).toBeInTheDocument();
    await userEvent.clear(screen.getByRole("combobox"));
    await userEvent.keyboard("shrink{Enter}");
    await expect(args.commands[5]?.run).toHaveBeenCalled();
  },
};

/** The keyword rows under the example harbor brand in dark, for the accessibility check's contrast. */
export const KeywordMatchHarborDark: Story = { ...KeywordMatch, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const KeywordMatchEmberLight: Story = { ...KeywordMatch, globals: { brand: "ember", theme: "light" } };

/** Anchored at a point (where a press on the canvas was), kept inside the window. */
export const Anchored: Story = { args: { at: { x: 120, y: 60 } } };

/** Anchored past the window's corner: moved back inside it. */
export const AnchoredAtTheEdge: Story = { args: { at: { x: 4000, y: 4000 } } };

/** Keys drawn for an Apple platform. */
export const ApplePlatform: Story = { args: { platform: "apple" } };

/** No command matches the query. */
export const NoMatch: Story = {
  play: async ({ userEvent }) => {
    await userEvent.keyboard("qqq");
    await expect(screen.getByRole("status")).toHaveTextContent("No command matches “qqq”");
  },
};

/** The app's words, through `labels`: the name, the placeholder, no match, and the keys' names. */
export const Labels: Story = {
  args: {
    labels: {
      palette: "Befehle",
      placeholder: "Befehl eingeben",
      noMatch: (query) => `Kein Befehl passt zu „${query}“`,
      keyNames: { Delete: "Entf", Backspace: "Rück" },
    },
  },
  play: async ({ userEvent }) => {
    // The palette fades in from transparent, so this asks for presence, not visibility.
    await expect(screen.getByRole("dialog", { name: "Befehle" })).toBeInTheDocument();
    await expect(screen.getByRole("combobox")).toHaveAttribute("placeholder", "Befehl eingeben");
    await expect(screen.getByRole("option", { name: /Delete the selection/ })).toHaveTextContent("Entf");
    await userEvent.keyboard("qqq");
    await expect(screen.getByRole("status")).toHaveTextContent("Kein Befehl passt zu „qqq“");
  },
};

/** No commands at all. */
export const Empty: Story = { args: { commands: [] } };

/** Tab closes it, as a combobox's list closes, and the focus goes back. */
export const TabCloses: Story = {
  args: { open: false },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Open the palette" }));
    await expect(screen.getByRole("combobox")).toHaveFocus();
    await userEvent.keyboard("{Tab}");
    await expect(args.onClose).toHaveBeenCalledOnce();
    await waitFor(() => expect(canvas.getByRole("button", { name: "Open the palette" })).toHaveFocus());
  },
};

/** At phone width the centred box takes the width less the gutters. */
export const Phone: Story = { globals: { viewport: { value: "phone" } } };

/** Typed, so marks, hints, keys, a disabled command and the active one show together under each brand and theme. */
export const All: Story = {
  play: async ({ userEvent }) => {
    await userEvent.keyboard("e");
    await expect(screen.getAllByRole("option").length).toBeGreaterThan(3);
  },
};

/** The same set under the example harbor brand in dark, so the accessibility check covers its contrast too. */
export const AllHarborDark: Story = { ...All, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const AllEmberLight: Story = { ...All, globals: { brand: "ember", theme: "light" } };
