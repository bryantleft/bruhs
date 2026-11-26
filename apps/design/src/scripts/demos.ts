/**
 * What a demo needs to respond: a segmented control that flips its pressed item, a checkbox shown half checked, which
 * only script can set, and a table that sorts and lets a row be chosen, which are an app's to do. Nothing here is
 * part of a class.
 */
import { onPage } from "@/scripts/page";

document.addEventListener("click", (event) => {
  const item = event.target instanceof Element ? event.target.closest("[data-demo-preview] .segmented-item") : null;
  const group = item?.closest(".segmented");
  if (!item || !group) return;
  for (const other of group.querySelectorAll(".segmented-item")) other.setAttribute("aria-pressed", String(other === item));
});

onPage(() => {
  for (const box of document.querySelectorAll<HTMLInputElement>('[data-demo-preview] input[type="checkbox"][data-indeterminate]')) box.indeterminate = true;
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
