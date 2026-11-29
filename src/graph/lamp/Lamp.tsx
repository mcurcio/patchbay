// An on/off light (docs/graph.md#lamp): lit in its tone while on, a ring while off, a dashed outline with no reading,
// and its state in words in its accessible name and tooltip, so it never rests on colour. It is painted through refs
// as Meter is and never re-renders through React for a reading: useLiveValue hands each new reading to paint(), which
// writes the DOM only when the state changes.
import {
  type ComponentPropsWithoutRef,
  type Ref,
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useState,
} from "react";
import { type LiveSubscribe, useLiveValue } from "../../hooks";
import type { MeterHandle } from "../meter";
import "./Lamp.css";

/** What a lit lamp is drawn in: an open enum, and one it does not know is lit in `--pb-muted`. */
export type LampTone = "ok" | "warn" | "err" | "quiet" | "accent" | (string & {});

/** A lamp's state: on, off, or `null` for no reading. */
export type LampState = boolean | null;

/** The lamp's own words, each replaceable. */
export interface LampLabels {
  /** What the lamp shows when the app gives no `label`: "Light". */
  name: string;
  /** The state in words, for the tooltip and the accessible name: "on", "off", "no reading". */
  title: (on: LampState) => string;
  /** The accessible name from what the lamp shows and its state in words: "Light: on". */
  named: (name: string, state: string) => string;
}

export const defaultLampLabels: LampLabels = {
  name: "Light",
  title: (on) => (on === null ? "no reading" : on ? "on" : "off"),
  named: (name, state) => `${name}: ${state}`,
};

export type LampProps = Omit<ComponentPropsWithoutRef<"span">, "children" | "title" | "role"> & {
  /** Adds a listener that means a new reading is ready to read; returns what removes it. */
  subscribe: LiveSubscribe;
  /** The current state: `true` on, `false` off, `null` no reading (anything else is no reading too). */
  read: () => LampState;
  /** What it is lit in while on: `ok` (the default), `warn`, `err`, `quiet` or `accent`; open. */
  tone?: LampTone;
  /** What the lamp shows ("Open"), the app's words; the accessible name adds the state. Without it, `labels.name`. */
  label?: string;
  /** Words to replace; the rest keep their defaults. */
  labels?: Partial<LampLabels>;
  /** `reset()`, for when the source closes: no reading. */
  ref?: Ref<MeterHandle>;
};

/** A reading as a state: true and false as they are, anything else no reading. */
function stateOf(value: unknown): LampState {
  return value === true || value === false ? value : null;
}

type Words = { name: string } & Pick<LampLabels, "title" | "named">;

/** One mounted lamp's state outside React: it writes the DOM when the state or the words change, never otherwise. */
function createPainter(initial: Words) {
  let element: HTMLElement | null = null;
  let words = initial;
  let state: LampState = null;

  const paint = () => {
    if (element === null) return;
    const said = words.title(state);
    element.dataset["state"] = state === null ? "none" : state ? "on" : "off";
    element.setAttribute("aria-label", words.named(words.name, said));
    element.title = said;
  };

  return {
    attach(next: HTMLElement | null) {
      element = next;
      paint();
    },
    setWords(next: Words) {
      words = next;
      paint();
    },
    take: (value: unknown) => {
      const next = stateOf(value);
      if (next === state) return;
      state = next;
      paint();
    },
    reset: () => {
      state = null;
      paint();
    },
  };
}

/** Draws an on/off light; render it where a `Meter` would go. */
export function Lamp({ subscribe, read, tone = "ok", label, labels, ref, className, ...rest }: LampProps) {
  const { name, title, named } = { ...defaultLampLabels, ...labels };
  const shown = label ?? name;
  const [painter] = useState(() => createPainter({ name: shown, title, named }));
  // Every render hands the painter the words, and it writes them again over what React set.
  useLayoutEffect(() => {
    painter.setWords({ name: shown, title, named });
  });
  const attach = useCallback(
    (element: HTMLSpanElement | null) => {
      painter.attach(element);
    },
    [painter],
  );
  useLiveValue(subscribe, read, painter.take);
  useImperativeHandle(ref, () => ({ reset: painter.reset }), [painter]);

  return (
    <span
      {...rest}
      ref={attach}
      className={className === undefined ? "pb-lamp" : `pb-lamp ${className}`}
      role="img"
      aria-label={named(shown, title(null))}
      data-tone={tone}
      data-state="none"
    />
  );
}
