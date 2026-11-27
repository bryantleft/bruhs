/**
 * The 404 page's one way on: the page a mistyped address most likely meant, found in `src/site/not-found.ts`. Runs on
 * each arrival, since the router can bring a person here from a link to a page that has gone.
 */
import { onPage } from "@/scripts/page";
import { nearestPage } from "@/site/not-found";

onPage(() => {
  const box = document.querySelector<HTMLElement>("[data-not-found]");
  if (!box) return;
  const where = box.querySelector("[data-not-found-where]");
  const next = box.querySelector("[data-not-found-next]");
  const action = box.querySelector<HTMLAnchorElement>("[data-not-found-action]");
  if (!where || !next || !action) return;
  const address = location.pathname;
  const code = document.createElement("code");
  code.className = "code-inline";
  code.textContent = address;
  where.replaceChildren("Nothing lives at ", code, ".");
  let list: [string, string][] = [];
  try {
    list = JSON.parse(box.dataset.pages ?? "[]");
  } catch {}
  const meant = nearestPage(address, list.map(([path, name]) => ({ path, name })));
  if (!meant) return;
  next.textContent = `${meant.name} has a similar address.`;
  action.href = meant.path;
  action.textContent = `Go to ${meant.name}`;
});
