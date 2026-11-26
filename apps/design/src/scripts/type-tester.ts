/**
 * Typography's tester: what is typed replaces the sample in every family and every step of the scale, and is kept
 * for the visit. Empty, the page's own sample comes back. A switch beside a set of joined symbols shows that set in
 * the same samples, for as long as the page is open.
 */
import { onPage } from "@/scripts/page";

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

document.addEventListener("click", (event) => {
  const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>("[data-type-set]") : null;
  if (!button) return;
  const on = button.getAttribute("aria-pressed") !== "true";
  button.setAttribute("aria-pressed", String(on));
  // The theme's set classes add up, so one class on what holds the samples reaches every one of them.
  document.querySelector("[data-type-sets]")?.classList.toggle(`font-${button.dataset.typeSet}`, on);
});

onPage(() => {
  const field = document.querySelector<HTMLInputElement>("[data-type-tester]");
  if (!field) return;
  field.value = kept();
  if (field.value) show(field.value);
});
