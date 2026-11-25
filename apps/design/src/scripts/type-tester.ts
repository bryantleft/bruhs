/**
 * Typography's tester: what is typed replaces the sample in every family and every step of the scale, and is kept
 * for the visit. Empty, the page's own sample comes back.
 */

const KEY = "bruhs-specimen";
const originals = new WeakMap<Element, string>();

function show(text: string): void {
  for (const specimen of document.querySelectorAll("[data-specimen]")) {
    if (!originals.has(specimen)) originals.set(specimen, specimen.textContent ?? "");
    specimen.textContent = text || (originals.get(specimen) ?? "");
  }
}

function kept(): string {
  try {
    return sessionStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

document.addEventListener("input", (event) => {
  const field = event.target instanceof HTMLInputElement && event.target.matches("[data-type-tester]") ? event.target : null;
  if (!field) return;
  show(field.value);
  try {
    sessionStorage.setItem(KEY, field.value);
  } catch {
    // The text still shows for this page.
  }
});

document.addEventListener("astro:page-load", () => {
  const field = document.querySelector<HTMLInputElement>("[data-type-tester]");
  if (!field) return;
  field.value = kept();
  if (field.value) show(field.value);
});

// This file is a module, so its names are its own.
export {};
