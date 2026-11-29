// Joined buttons that act as one group (docs/components.md#actions): drawn edge to edge as one control, and one tab
// stop whose arrow keys, Home and End move between the buttons, as a Toolbar's (role="toolbar", the roving tab stop in
// ../toolbar/useRoving.ts). Its buttons are the app's children (actions side by side), or, given `options`, a
// segmented choice of one: each option a Button whose aria-pressed says whether it is the `value`, a press asking
// `onChange` for it. In that mode the pressed option holds the tab stop until another button has had the focus.
import type { ComponentPropsWithRef, ReactNode } from "react";
import { Button, type ButtonSize } from "../button";
import { useRoving, type RovingOrientation } from "../toolbar/useRoving";
import "./ButtonGroup.css";

export type ButtonGroupOption = {
  /** The option's value, unique in the group. */
  value: string;
  /** Its words (or a glyph, named by `name`). */
  label: ReactNode;
  /** Its accessible name, when `label` is a glyph alone or says less than the name should. */
  name?: string;
  /** Shown on hover. */
  title?: string;
  /** Cannot be picked. */
  disabled?: boolean;
};

export type ButtonGroupProps = Omit<ComponentPropsWithRef<"div">, "role" | "aria-orientation" | "onChange"> & {
  /** The group's accessible name, such as "View". */
  label: string;
  /** horizontal (the default) joins the buttons in a row and moves with the left and right arrows; vertical in a
   * column, with up and down. */
  orientation?: RovingOrientation;
  /** A segmented choice of one: the options, drawn as joined Buttons in order. Given, `children` are not drawn. */
  options?: readonly ButtonGroupOption[];
  /** The pressed option's value (segmented); one no option has presses none. */
  value?: string;
  /** Asks for an option a press picked (segmented); a press on the pressed one asks nothing. */
  onChange?: (value: string) => void;
  /** The options' size, `md` or `sm` (segmented). */
  size?: ButtonSize;
  /** The group's buttons (Buttons, IconButtons), when it has no `options`. */
  children?: ReactNode;
};

/** The pressed button, which holds the tab stop while no other has had the focus. */
function pressed(all: HTMLElement[]): HTMLElement | null {
  return all.find((item) => item.getAttribute("aria-pressed") === "true") ?? null;
}

/** Draws buttons joined as one group, one tab stop with the arrow keys moving between them. */
export function ButtonGroup({
  label,
  orientation = "horizontal",
  options,
  value,
  onChange,
  size,
  className,
  ref,
  onKeyDown,
  onFocus,
  children,
  ...rest
}: ButtonGroupProps) {
  const { attach, focus, key } = useRoving(orientation, pressed);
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
      className={className === undefined ? "pb-button-group" : `pb-button-group ${className}`}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        key(event);
      }}
      onFocus={(event) => {
        onFocus?.(event);
        focus(event);
      }}
    >
      {options === undefined
        ? children
        : options.map((option) => (
            <Button
              key={option.value}
              size={size}
              aria-pressed={option.value === value}
              aria-label={option.name}
              title={option.title}
              disabled={option.disabled}
              onClick={() => {
                if (option.value !== value) onChange?.(option.value);
              }}
            >
              {option.label}
            </Button>
          ))}
    </div>
  );
}
