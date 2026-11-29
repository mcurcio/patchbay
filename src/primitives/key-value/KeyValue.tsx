// Facts as a two-column list of keys and values (a status summary, an inspector's details), drawn as a <dl> so each key
// names its value for screen readers. A row's tone colours its value and adds a dot before it, as Pill's, so the tone
// never rests on colour alone; a tone it does not know draws it muted. A row may add an aside, a trailing note in a
// third column (a recent change, a unit, a small action), and set its key in the code face (a name written as code).
import type { ReactNode } from "react";
import "./KeyValue.css";

/** The tones a value draws in; any other string draws it muted. */
export type KeyValueTone = "ok" | "warn" | "err" | "quiet" | "off" | "accent" | "muted" | (string & {});

/** A key's face: ui (the default) for a name in words, code for one written as code; others draw as ui. */
export type KeyValueKeyFont = "ui" | "code" | (string & {});

export type KeyValueRow = {
  /** The fact's name. */
  key: string;
  /** Its value. */
  value: ReactNode;
  /** Colours the value and adds a dot before it: a fact that is wrong or worth a look. */
  tone?: KeyValueTone;
  /** Shown on hover over the key: what the fact means. */
  title?: string;
  /** A trailing note after the value, in a third column the list adds when any row has one: a recent change, a small
   * action. It is a second definition of the key, read after the value. */
  aside?: ReactNode;
  /** The key's face: code for a name written as code (one the app has no words for). */
  keyFont?: KeyValueKeyFont;
};

export type KeyValueProps = {
  /** The facts, in order. */
  rows: readonly KeyValueRow[];
  /** Names the list for screen readers when no heading does. */
  label?: string;
  /** A class added to the list. */
  className?: string;
};

/** Draws facts as keys and their values, side by side. */
export function KeyValue({ rows, label, className }: KeyValueProps) {
  return (
    <dl
      className={className === undefined ? "pb-key-value" : `pb-key-value ${className}`}
      aria-label={label}
      data-aside={rows.some((row) => row.aside !== undefined) || undefined}
    >
      {rows.map((row, index) => (
        // Rows have no identity beyond their place; two may share a key.
        <div key={index} className="pb-key-value-row" data-tone={row.tone}>
          <dt title={row.title} data-font={row.keyFont}>
            {row.key}
          </dt>
          <dd>
            {row.tone !== undefined && <span className="pb-key-value-dot" aria-hidden="true" />}
            {row.value}
          </dd>
          {row.aside !== undefined && <dd className="pb-key-value-aside">{row.aside}</dd>}
        </div>
      ))}
    </dl>
  );
}
