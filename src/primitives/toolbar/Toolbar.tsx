// A WAI-ARIA toolbar: a row (or column) of controls that is one tab stop, the arrow keys, Home and End moving the focus
// between its items (roving tabindex). The items are whatever controls its children render; the toolbar sets their
// tabIndex itself, so an item's own tabIndex is overwritten. The item last focused keeps the tab stop, and a text field
// inside keeps its own arrow keys. roving.ts holds the rules, useRoving.ts wires them.
import type { ComponentPropsWithRef } from "react";
import { useRoving, type RovingOrientation } from "./useRoving";
import "./Toolbar.css";

export type ToolbarOrientation = RovingOrientation;

export type ToolbarProps = Omit<ComponentPropsWithRef<"div">, "role" | "aria-orientation"> & {
  /** The toolbar's accessible name, such as "Canvas". */
  label: string;
  /** horizontal (the default) moves with the left and right arrows; vertical with up and down. */
  orientation?: ToolbarOrientation;
};

/** Draws a group of controls as one tab stop, with the arrow keys moving between them. */
export function Toolbar({
  label,
  orientation = "horizontal",
  className,
  ref,
  onKeyDown,
  onFocus,
  children,
  ...rest
}: ToolbarProps) {
  const { attach, focus, key } = useRoving(orientation);

  return (
    <div
      {...rest}
      ref={(element) => {
        attach(element);
        if (typeof ref === "function") return ref(element);
        if (ref) ref.current = element;
        return undefined;
      }}
      role="toolbar"
      aria-label={label}
      aria-orientation={orientation}
      className={className === undefined ? "pb-toolbar" : `pb-toolbar ${className}`}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        key(event);
      }}
      onFocus={(event) => {
        onFocus?.(event);
        focus(event);
      }}
    >
      {children}
    </div>
  );
}
