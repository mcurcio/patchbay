// An on/off toggle (docs/components.md#forms): a button with role="switch" whose thumb slides to the inline end and
// whose track fills in the accent while on, distinct from a Checkbox (a choice kept until a form is sent): a switch
// acts at once. The state is aria-checked, and never rests on colour: the thumb's side says it too, and showState adds
// its word. Every native button prop passes through, ref included, and id and aria props reach the button, so a Field
// can wire it.
import { type ComponentPropsWithRef, type ReactNode, useId } from "react";
import "./Switch.css";

/** Its own words: the state's word, shown with `showState`. */
export interface SwitchLabels {
  on: string;
  off: string;
}

export const defaultSwitchLabels: SwitchLabels = { on: "On", off: "Off" };

export type SwitchProps = Omit<ComponentPropsWithRef<"button">, "onChange" | "role" | "aria-checked" | "children"> & {
  /** On or off, the app's. */
  checked: boolean;
  /** Asks for the other state; the switch changes when the app passes it back. */
  onChange?: (checked: boolean) => void;
  /** The words beside it, which name it and press it too; without them, name it by a Field or aria-label. */
  label?: ReactNode;
  /** Shows the state's word (`labels.on`, `labels.off`) after the track. */
  showState?: boolean;
  /** Words to replace; the rest keep their defaults. */
  labels?: Partial<SwitchLabels>;
};

export function Switch({
  checked,
  onChange,
  label,
  showState = false,
  labels,
  className,
  id,
  onClick,
  type = "button",
  ...rest
}: SwitchProps) {
  const words = { ...defaultSwitchLabels, ...labels };
  const own = useId();
  const buttonId = id ?? own;
  const button = (
    <button
      {...rest}
      id={buttonId}
      type={type}
      role="switch"
      aria-checked={checked}
      className={label === undefined && className !== undefined ? `pb-switch ${className}` : "pb-switch"}
      data-checked={checked ? "" : undefined}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) onChange?.(!checked);
      }}
    >
      <span className="pb-switch-track" aria-hidden="true">
        <span className="pb-switch-thumb" />
      </span>
      {showState && (
        <span className="pb-switch-state" aria-hidden="true">
          {checked ? words.on : words.off}
        </span>
      )}
    </button>
  );
  if (label === undefined) return button;
  return (
    <span
      className={className === undefined ? "pb-switch-row" : `pb-switch-row ${className}`}
      data-disabled={rest.disabled === true || undefined}
    >
      {button}
      <label className="pb-switch-label" htmlFor={buttonId}>
        {label}
      </label>
    </span>
  );
}
