/**
 * A demo's code is read back from the demo. Whatever changes inside one, whether a control of the page's, a press,
 * or what the theme's script writes, the code under it is printed again from what is there, and the button beside it
 * copies that. So the code always says what is on the screen. With script off the code is what the build printed.
 */
import { onPage } from "@/scripts/page";
import { colorHtml } from "@/site/color-html";
import { readHtml } from "@/site/read-html";

const watched = new WeakSet<Element>();

function watch(preview: HTMLElement): void {
  const demo = preview.closest("[data-demo]");
  const box = demo?.querySelector<HTMLElement>("[data-demo-code]");
  // One that the page keeps moving keeps the code it was written with.
  if (!demo || !box || watched.has(preview) || preview.hasAttribute("data-demo-still")) return;
  watched.add(preview);
  let printed = readHtml(preview);
  new MutationObserver(() => {
    const code = readHtml(preview);
    if (code === printed) return;
    printed = code;
    // The function escapes every sign that could be read as markup, so what it returns holds only its own spans.
    box.innerHTML = colorHtml(code);
    const copy = demo.querySelector<HTMLElement>("[data-demo-copy]");
    if (copy) copy.dataset.copyText = code;
    const lines = demo.querySelector("[data-demo-lines]");
    if (lines) lines.textContent = String(code.split("\n").length);
  }).observe(preview, { subtree: true, childList: true, attributes: true, characterData: true });
}

onPage(() => {
  for (const preview of document.querySelectorAll<HTMLElement>("[data-demo-preview]")) watch(preview);
});
