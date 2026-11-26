/**
 * The theme and the contrast as steps a control takes, and the choices a browser remembers. Pure: nothing here
 * touches the page, so the inline script in the head and the control's script share one set of rules.
 */

export type Theme = "dark" | "light" | "system";
export type Contrast = "more" | "standard";

export const THEME_KEY = "bruhs-theme";
export const CONTRAST_KEY = "bruhs-contrast";
export const FORMAT_KEY = "bruhs-format";
export const KEYS_KEY = "bruhs-single-keys";
export const ICON_SIZE_KEY = "bruhs-icon-size";

const THEMES: readonly Theme[] = ["dark", "light", "system"];

/** A stored theme. The site opens dark, so anything it doesn't know is dark. */
export function readTheme(stored: unknown): Theme {
  return THEMES.find((theme) => theme === stored) ?? "dark";
}

/** A stored contrast override, or null to follow the system. */
export function readContrast(stored: unknown): Contrast | null {
  return stored === "more" || stored === "standard" ? stored : null;
}

export function nextTheme(theme: Theme): Theme {
  return THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
}

/**
 * What the contrast toggle sets: the opposite of what is in effect. When that is what the system asks for anyway,
 * it returns null, so no override is left behind to disagree with the system later.
 */
export function nextContrast(attribute: Contrast | null, systemWantsMore: boolean): Contrast | null {
  const inEffect = attribute ? attribute === "more" : systemWantsMore;
  const wanted = !inEffect;
  return wanted === systemWantsMore ? null : wanted ? "more" : "standard";
}

/** What a browser remembered under a key. A private window may have no storage, or one that throws. */
export function remembered(storage: Pick<Storage, "getItem"> | undefined, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** Remembers a value, or forgets it when it is null. A storage that refuses is left alone. */
export function remember(storage: Pick<Storage, "setItem" | "removeItem"> | undefined, key: string, value: string | null): void {
  try {
    if (value === null) storage?.removeItem(key);
    else storage?.setItem(key, value);
  } catch {
    // The choice still holds for this page.
  }
}
