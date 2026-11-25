/**
 * What a demo needs to respond: a segmented control that flips its pressed item, and a checkbox shown half checked,
 * which only script can set. Nothing here is part of a recipe.
 */

document.addEventListener("click", (event) => {
  const item = event.target instanceof Element ? event.target.closest("[data-demo-preview] .segmented-item") : null;
  const group = item?.closest(".segmented");
  if (!item || !group) return;
  for (const other of group.querySelectorAll(".segmented-item")) other.setAttribute("aria-pressed", String(other === item));
});

document.addEventListener("astro:page-load", () => {
  for (const box of document.querySelectorAll<HTMLInputElement>('[data-demo-preview] input[type="checkbox"][data-indeterminate]')) box.indeterminate = true;
});

// This file is a module, so its names are its own.
export {};
