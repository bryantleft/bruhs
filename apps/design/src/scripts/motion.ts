/**
 * Motion's rows: Play runs a token's own duration or curve, and an easing's slider moves through its curve by hand.
 * Nothing moves until it is asked to, so reduced motion needs no special case: pressing Play is the ask.
 */

interface Run {
  readonly animations: readonly Animation[];
  readonly duration: number;
}

const runs = new WeakMap<Element, Run>();

/** The row's animations, made on first use and left paused at their start. */
function runOf(row: HTMLElement): Run | null {
  const held = runs.get(row);
  if (held) return held;
  const duration = Number(row.dataset.duration);
  const easing = row.dataset.easing ?? "linear";
  if (!Number.isFinite(duration) || duration <= 0) return null;
  const made: Animation[] = [];
  const add = (selector: string, keyframes: Keyframe[], timing: string) => {
    const element = row.querySelector(selector);
    if (element) made.push(element.animate(keyframes, { duration, easing: timing, fill: "both" }));
  };
  add("[data-motion-dot]", [{ left: "0" }, { left: "calc(100% - 0.75rem)" }], easing);
  // The mark on a curve crosses at a steady pace while it rises along the easing.
  add("[data-motion-across]", [{ translate: "0 0" }, { translate: "48px 0" }], "linear");
  add("[data-motion-up]", [{ translate: "0 0" }, { translate: "0 -48px" }], easing);
  for (const animation of made) animation.pause();
  const run = { animations: made, duration };
  runs.set(row, run);
  return run;
}

document.addEventListener("click", (event) => {
  const button = event.target instanceof Element ? event.target.closest("[data-motion-play]") : null;
  const row = button?.closest<HTMLElement>("[data-motion]");
  const run = row && runOf(row);
  if (!row || !run) return;
  for (const animation of run.animations) {
    animation.currentTime = 0;
    animation.play();
  }
  const scrub = row.querySelector<HTMLInputElement>("[data-motion-scrub]");
  if (scrub) scrub.value = "100";
});

document.addEventListener("input", (event) => {
  const scrub = event.target instanceof HTMLInputElement && event.target.matches("[data-motion-scrub]") ? event.target : null;
  const row = scrub?.closest<HTMLElement>("[data-motion]");
  const run = row && runOf(row);
  if (!scrub || !run) return;
  for (const animation of run.animations) {
    animation.pause();
    animation.currentTime = (Number(scrub.value) / 100) * run.duration;
  }
});

// This file is a module, so its names are its own.
export {};
