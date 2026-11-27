/**
 * What a demo lets a reader change. A control is one line where the demo is declared: a label, the thing in the demo
 * it changes, and the classes or the attribute it switches between. Each class is written whole there, so Tailwind
 * reads it and writes its rule.
 */

/** A choice of one among several classes. `""` is none of them. */
export interface Pick {
  readonly label: string;
  /** A selector inside the demo. Everything it matches is changed together. */
  readonly on: string;
  readonly classes: readonly string[];
  /** What each choice is called, in order. Without it a choice is called by its class, and none is "None". */
  readonly names?: readonly string[];
}

/** One class, on or off. */
export interface ClassSwitch {
  readonly label: string;
  readonly on: string;
  readonly class: string;
}

/** One attribute, on or off: bare, or with a value. */
export interface AttributeSwitch {
  readonly label: string;
  readonly on: string;
  readonly attribute: string;
  readonly value?: string;
}

export type Control = Pick | ClassSwitch | AttributeSwitch;

export const isPick = (control: Control): control is Pick => "classes" in control;

/** What each choice of a pick is called. */
export const namesOf = (pick: Pick): readonly string[] => pick.classes.map((name, at) => pick.names?.[at] ?? (name || "None"));
