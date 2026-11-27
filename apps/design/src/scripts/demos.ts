/**
 * What a demo needs to respond, each of which is an app's to do: a segmented control that flips its pressed item, a
 * menu whose pressed row becomes the choice made, a table that sorts and lets a row be chosen, and the calls that
 * make a toast. Nothing here is part of a class, and nothing here is what the theme's script does.
 */
import { toast } from "@bruhs/theme/script";

/** What an app would do when a toast's action is pressed. The page has no message to put back and no scan to save. */
const restore = () => {};
const save = () => {};

/** The toasts of the Feedback page, each made as its line of the page's printed script says. */
const TOASTS: Record<string, () => unknown> = {
  plain: () => toast("Link copied"),
  undo: () => toast("Message deleted", { icon: "icon-trash", action: { label: "Undo", run: restore } }),
  failed: () => toast("Couldn't save the scan", { tone: "tone-critical", icon: "icon-warning-circle", action: { label: "Try again", run: save } }),
  stays: () => toast("Moved 3 files to the Trash", { tone: "tone-normal", icon: "icon-check", duration: 0 }),
};

document.addEventListener("click", (event) => {
  const button = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-demo-preview] [data-toast]") : null;
  if (button) TOASTS[button.dataset.toast ?? ""]?.();
});

/** A command that is run says so, since the page has nothing to scan. In an app the row does its own work. */
document.addEventListener("click", (event) => {
  const row = event.target instanceof Element ? event.target.closest('[data-demo-preview] .palette [role="option"]') : null;
  const words = [...(row?.childNodes ?? [])].find((node) => node.nodeType === Node.TEXT_NODE)?.textContent?.trim();
  if (row && words) toast(`You chose ${words}`, { icon: row.querySelector("span")?.className });
});

document.addEventListener("click", (event) => {
  const item = event.target instanceof Element ? event.target.closest("[data-demo-preview] .segmented-item") : null;
  const group = item?.closest(".segmented");
  if (!item || !group) return;
  for (const other of group.querySelectorAll(".segmented-item")) other.setAttribute("aria-pressed", String(other === item));
});

/** A menu of choices: the pressed row is checked and the others are not. The row closes the menu itself. */
document.addEventListener("click", (event) => {
  const row = event.target instanceof Element ? event.target.closest('[data-demo-preview] [role="menuitemradio"]') : null;
  const menu = row?.closest('[role="menu"]');
  if (!row || !menu) return;
  for (const other of menu.querySelectorAll('[role="menuitemradio"]')) other.setAttribute("aria-checked", String(other === row));
});

/** A heading that sorts. The page reorders the rows and says which way, as an app would: the class only draws the arrow. */
document.addEventListener("click", (event) => {
  const heading = event.target instanceof Element ? event.target.closest<HTMLTableCellElement>("[data-demo-preview] table.table th[aria-sort]") : null;
  const table = heading?.closest("table");
  const body = table?.tBodies[0];
  if (!heading || !table || !body || !(event.target as Element).closest("button")) return;
  const way = heading.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
  for (const other of table.querySelectorAll("th[aria-sort]")) other.setAttribute("aria-sort", other === heading ? way : "none");
  /** A cell that starts with a number sorts by it: every size here is in one unit. */
  const key = (row: HTMLTableRowElement): number | string => {
    const text = row.cells[heading.cellIndex]?.textContent?.trim() ?? "";
    const number = Number.parseFloat(text.replace(/,/g, ""));
    return Number.isNaN(number) ? text : number;
  };
  const rows = [...body.rows].sort((a, b) => {
    const [first, second] = [key(a), key(b)];
    const order = typeof first === "number" && typeof second === "number" ? first - second : String(first).localeCompare(String(second));
    return way === "ascending" ? order : -order;
  });
  body.append(...rows);
});

/** A box that chooses its row. */
document.addEventListener("change", (event) => {
  const box = event.target instanceof HTMLInputElement && event.target.type === "checkbox" ? event.target : null;
  box?.closest("[data-demo-preview] table.table tbody tr")?.setAttribute("aria-selected", String(box.checked));
});
