/**
 * Makes the theme switch and the contrast toggle work, and keeps what was chosen. The inline script in the head has
 * already applied the stored choice before first paint; this keeps the controls and the page in step after that.
 * Listeners sit on `document`, so they survive the router swapping the page.
 */
import { onPage } from "@/scripts/page";
import { type Contrast, CONTRAST_KEY, nextContrast, nextTheme, readContrast, readTheme, remember, type Theme, THEME_KEY } from "@/site/appearance";

const root = document.documentElement;
const systemContrast = window.matchMedia("(prefers-contrast: more)");
const systemScheme = window.matchMedia("(prefers-color-scheme: dark)");

function storage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

const theme = (): Theme => readTheme(root.dataset.theme);
const contrast = (): Contrast | null => readContrast(root.dataset.contrast);
const increased = (): boolean => (contrast() ? contrast() === "more" : systemContrast.matches);

/** Brings every control, and anything listening, in line with the page. */
function sync(): void {
  for (const button of document.querySelectorAll<HTMLElement>("[data-set-theme]")) button.setAttribute("aria-pressed", String(button.dataset.setTheme === theme()));
  for (const button of document.querySelectorAll<HTMLElement>("[data-toggle-contrast]")) button.setAttribute("aria-pressed", String(increased()));
  document.dispatchEvent(new CustomEvent("bruhs:theme", { detail: { theme: theme(), increased: increased() } }));
}

/**
 * Holds every transition off while the page changes its colors, so the change lands in one frame. A card eases its
 * color and the canvas doesn't: left alone, a switch shows the page in one theme with its cards still leaving the other.
 */
function atOnce(change: () => void = () => {}): void {
  root.dataset.switching = "";
  change();
  // One frame for the page to draw with nothing easing, and one more before easing comes back.
  requestAnimationFrame(() => requestAnimationFrame(() => delete root.dataset.switching));
}

function setTheme(next: Theme): void {
  atOnce(() => {
    // Dark is the page with no attribute, as the package gives it to an app that asks for nothing.
    if (next === "dark") delete root.dataset.theme;
    else root.dataset.theme = next;
  });
  remember(storage(), THEME_KEY, next);
  sync();
}

function toggleContrast(): void {
  const next = nextContrast(contrast(), systemContrast.matches);
  atOnce(() => {
    if (next) root.dataset.contrast = next;
    else delete root.dataset.contrast;
  });
  remember(storage(), CONTRAST_KEY, next);
  sync();
}

document.addEventListener("click", (event) => {
  const target = event.target instanceof Element ? event.target : null;
  const pick = target?.closest<HTMLElement>("[data-set-theme]");
  if (pick) setTheme(readTheme(pick.dataset.setTheme));
  else if (target?.closest("[data-toggle-contrast]")) toggleContrast();
});

// The keyboard layer asks for the next theme without knowing how it is kept.
document.addEventListener("bruhs:next-theme", () => setTheme(nextTheme(theme())));
// The system can change the colors too, when the page follows it.
systemContrast.addEventListener("change", () => {
  atOnce();
  sync();
});
systemScheme.addEventListener("change", () => atOnce());
onPage(sync);
