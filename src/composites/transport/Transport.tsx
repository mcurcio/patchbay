// A transport (docs/components.md#transport): steers a running timebase. Play, pause and stop are IconButtons joined in
// a ButtonGroup (one tab stop, the arrow keys between them), the button of the state the app says pressed; the rate
// is a NumberStepper; a short note, read politely, and the app's actions end the row. The state and the rate are the
// app's: a press or a step only asks, through its callback. A control left out of `controls` is not drawn; one drawn
// without its callback is disabled (the rate, read-only), so it never looks as if it acts.
import type { ComponentPropsWithRef, ReactNode } from "react";
import { PauseGlyph, PlayGlyph, StopGlyph } from "../../icons";
import { type ButtonSize, ButtonGroup, decimalPlaces, IconButton, NumberStepper } from "../../primitives";
import "./Transport.css";

/** The timebase's state, the app's: running, paused or stopped; any other string presses no button. */
export type TransportState = "running" | "paused" | "stopped" | (string & {});

/** A control the transport can draw. */
export type TransportControl = "play" | "pause" | "stop" | "rate";

/** Every control, in the order they are drawn: the default for `controls`. */
export const transportControls: readonly TransportControl[] = ["play", "pause", "stop", "rate"];

/** The transport's own words, each replaceable. */
export interface TransportLabels {
  /** The group's name, when no `label` is given: "Transport". */
  name: string;
  /** The joined buttons' name, read inside the group's: "Playback". */
  buttons: string;
  /** The play button's name and tooltip: "Play". */
  play: string;
  /** The pause button's name and tooltip: "Pause". */
  pause: string;
  /** The stop button's name and tooltip: "Stop". */
  stop: string;
  /** The rate field's name: "Rate". */
  rate: string;
  /** Written after the rate, and read after it: "×". */
  rateUnit: string;
  /** The rate's minus button: "Slower". */
  slower: string;
  /** The rate's plus button: "Faster". */
  faster: string;
}

export const defaultTransportLabels: TransportLabels = {
  name: "Transport",
  buttons: "Playback",
  play: "Play",
  pause: "Pause",
  stop: "Stop",
  rate: "Rate",
  rateUnit: "×",
  slower: "Slower",
  faster: "Faster",
};

// A div's own onPlay, onPause and onRateChange (media events, which a div never fires) give way to the transport's.
export type TransportProps = Omit<
  ComponentPropsWithRef<"div">,
  "role" | "children" | "onPlay" | "onPause" | "onRateChange"
> & {
  /** The timebase's state, the app's: its button is drawn pressed. */
  state: TransportState;
  /** The rate, the app's: 1 is the normal speed, and the default. */
  rate?: number;
  /** Asks to run. Without it the play button is disabled. */
  onPlay?: () => void;
  /** Asks to pause. Without it the pause button is disabled. */
  onPause?: () => void;
  /** Asks to stop. Without it the stop button is disabled. */
  onStop?: () => void;
  /** Asks for a new rate: each step or typed value, and, when Escape cancels a step, the rate it began at if that is
   * not the rate now. Without it the rate is read-only. */
  onRateChange?: (rate: number) => void;
  /** The controls drawn, always in the order play, pause, stop, rate; every one by default. */
  controls?: readonly TransportControl[];
  /** The rate's least value: 0 by default. */
  rateMin?: number;
  /** The rate's greatest value: none by default. */
  rateMax?: number;
  /** What a rate step adds or takes away: 0.1 by default. */
  rateStep?: number;
  /** The places the rate is rounded to and shown at: by default the step's or the rate's, whichever has more, at most
   * three. */
  rateDecimals?: number;
  /** A short note after the controls (how the rate was set), read politely when it changes. */
  note?: ReactNode;
  /** A slot at the end: the app's buttons that act on the note. */
  actions?: ReactNode;
  /** md (the default) or sm, the compact one for a dense header; others draw as md. */
  size?: ButtonSize;
  /** The group's accessible name (what it steers, such as "Clock"), winning over `labels.name`. */
  label?: string;
  /** Words to replace; the rest keep their defaults. */
  labels?: Partial<TransportLabels>;
};

/** The most places a rate is shown at by default. */
const maxRatePlaces = 3;

export function Transport({
  state,
  rate = 1,
  onPlay,
  onPause,
  onStop,
  onRateChange,
  controls = transportControls,
  rateMin = 0,
  rateMax,
  rateStep = 0.1,
  rateDecimals,
  note,
  actions,
  size = "md",
  label,
  labels,
  className,
  ...rest
}: TransportProps) {
  const words = { ...defaultTransportLabels, ...labels };
  const name = label ?? words.name;
  const shown = new Set(controls);
  // A rate finer than its step (1.25 by steps of 0.1) is shown as it is, not rounded to the step.
  const places = rateDecimals ?? Math.min(Math.max(decimalPlaces(rateStep), decimalPlaces(rate)), maxRatePlaces);
  // A press on the button of the state already in force asks nothing, as a segmented ButtonGroup's pressed option.
  const button = (control: "play" | "pause" | "stop", pressedIn: TransportState, ask: (() => void) | undefined) => {
    if (!shown.has(control)) return null;
    const pressed = state === pressedIn;
    const glyph = control === "play" ? <PlayGlyph /> : control === "pause" ? <PauseGlyph /> : <StopGlyph />;
    return (
      <IconButton
        key={control}
        className={`pb-transport-${control}`}
        size={size}
        label={words[control]}
        aria-pressed={pressed}
        disabled={ask === undefined}
        onClick={() => {
          if (!pressed) ask?.();
        }}
      >
        {glyph}
      </IconButton>
    );
  };
  const buttons = [
    button("play", "running", onPlay),
    button("pause", "paused", onPause),
    button("stop", "stopped", onStop),
  ];
  const anyButton = buttons.some((drawn) => drawn !== null);

  return (
    <div
      {...rest}
      role="group"
      aria-label={name}
      className={className === undefined ? "pb-transport" : `pb-transport ${className}`}
      data-size={size}
      data-state={state}
    >
      {anyButton && (
        <ButtonGroup className="pb-transport-buttons" label={words.buttons}>
          {buttons}
        </ButtonGroup>
      )}
      {shown.has("rate") && (
        <NumberStepper
          className="pb-transport-rate"
          value={rate}
          min={rateMin}
          max={rateMax}
          step={rateStep}
          decimals={places}
          unit={words.rateUnit}
          label={words.rate}
          labels={{ decrease: words.slower, increase: words.faster }}
          readOnly={onRateChange === undefined}
          onChange={onRateChange}
          onCancel={
            onRateChange === undefined
              ? undefined
              : (start) => {
                  // Escape asks for the rate the step began at only when the app has moved off it.
                  if (start !== rate) onRateChange(start);
                }
          }
        />
      )}
      <span className="pb-transport-note" role="status">
        {note}
      </span>
      {actions !== undefined && <div className="pb-transport-actions">{actions}</div>}
    </div>
  );
}
