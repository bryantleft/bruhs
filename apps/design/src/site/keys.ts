/**
 * The keyboard layer's decisions, apart from the page: which action a key means, and which item an arrow reaches.
 * Pure, so both are tested without a browser.
 */

export type Action = "search" | "filter" | "format-next" | "format-previous" | "theme" | "previous-page" | "next-page" | "keys";

/**
 * A key whose cap is a sign, and the name a screen reader is given for it. What a screen reader makes of a sign by
 * itself depends on the reader and on how much punctuation it is set to say: an arrow's long name, or nothing. A cap
 * that is already the key's name, such as Home or F8, is read as it stands.
 */
export const KEY_WORDS: Readonly<Record<string, string>> = {
  "←": "Left",
  "→": "Right",
  "↓": "Down",
  "↑": "Up",
  "⌘": "Command",
  Ctrl: "Control",
  Esc: "Escape",
  "/": "Slash",
  "[": "Left bracket",
  "]": "Right bracket",
  "?": "Question mark",
};

export interface KeyInput {
  readonly key: string;
  readonly meta: boolean;
  readonly ctrl: boolean;
  readonly alt: boolean;
  readonly shift: boolean;
  /** Where the key was pressed: a text field, a live demo, or anywhere else. */
  readonly target: "text" | "demo" | "other";
  /** False when the person has turned single-key shortcuts off. */
  readonly singleKeys: boolean;
  /** Whether this page has a filter for `/` to reach. */
  readonly hasFilter: boolean;
}

/** The action a key means, or null to leave the key to the browser. */
export function actionFor(input: KeyInput): Action | null {
  const key = input.key.length === 1 ? input.key.toLowerCase() : input.key;
  // Command K is not here: the search is a palette, and the theme's script opens a palette on the key it asks for.
  // A single key belongs to whatever is being typed into, to a demo's own controls, and to the browser's shortcuts.
  if (!input.singleKeys || input.target !== "other" || input.meta || input.ctrl || input.alt) return null;
  switch (key) {
    case "/":
      return input.hasFilter ? "filter" : "search";
    case "f":
      return input.shift ? "format-previous" : "format-next";
    case "t":
      return "theme";
    case "[":
      return "previous-page";
    case "]":
      return "next-page";
    case "?":
      return "keys";
    default:
      return null;
  }
}

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const middle = (box: Box): { x: number; y: number } => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
const onOneLine = (a: Box, b: Box): boolean => Math.abs(middle(a).y - middle(b).y) < Math.min(a.height, b.height) / 2;

/**
 * The item an arrow, Home or End reaches from one item of a group, by where the items sit on screen. Left and right
 * stop at the end of a line. Up and down go to the nearest line and, on it, to the item most nearly above or below.
 * So a band of eleven, the same band folded into six and five, and a list of rows all move as they look.
 */
export function neighbour(key: string, index: number, boxes: readonly Box[]): number {
  const here = boxes[index];
  if (!here) return index;
  if (key === "Home") return 0;
  if (key === "End") return boxes.length - 1;
  if (key === "ArrowLeft" || key === "ArrowRight") {
    const next = index + (key === "ArrowRight" ? 1 : -1);
    return boxes[next] && onOneLine(here, boxes[next]) ? next : index;
  }
  if (key !== "ArrowDown" && key !== "ArrowUp") return index;
  const from = middle(here);
  const beyond = boxes
    .map((box, at) => ({ at, to: middle(box), box }))
    .filter(({ to, box }) => !onOneLine(here, box) && (key === "ArrowDown" ? to.y > from.y : to.y < from.y));
  if (!beyond.length) return index;
  const nearest = Math.min(...beyond.map(({ to }) => Math.abs(to.y - from.y)));
  return beyond.filter(({ to }) => Math.abs(Math.abs(to.y - from.y) - nearest) < 1).reduce((best, item) => (Math.abs(item.to.x - from.x) < Math.abs(best.to.x - from.x) ? item : best)).at;
}
