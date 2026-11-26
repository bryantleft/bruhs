#!/usr/bin/env node
/**
 * check-live.mjs: presses everything on live.html in headless Chrome and says what happened, so the page's words about
 * itself are checked and not only read.
 *
 *   node docs/superpowers/specs/2026-11-26-motion-and-components/check-live.mjs
 */
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const { launch } = await import(path.resolve(HERE, "../../../../apps/design/tests/browser/drive.mjs"));
const browser = await launch();
const said = [];
try {
  await browser.send("Emulation.setDeviceMetricsOverride", { width: 728, height: 2200, deviceScaleFactor: 1, mobile: false });
  await browser.send("Page.navigate", { url: pathToFileURL(path.join(HERE, "live.html")).href });
  await browser.sleep(1500);

  // A named animation runs for its token's length, and takes a duration utility as a transition does.
  await browser.run(`document.querySelector('[data-motion-box="rise"]').classList.add("animate-rise-in")`);
  const rise = JSON.parse(await browser.run(`JSON.stringify((() => { const a = document.querySelector('[data-motion-box="rise"]').getAnimations()[0]; return a ? [a.animationName, a.effect.getTiming().duration, getComputedStyle(a.effect.target).animationTimingFunction] : null; })())`));
  assert.deepEqual(rise, ["bruhs-in", 250, "cubic-bezier(0, 0, 0, 1)"]);
  await browser.run(`document.querySelector('[data-motion-box="rise"]').classList.add("duration-bloom")`);
  await browser.sleep(50);
  const longer = await browser.run(`document.querySelector('[data-motion-box="rise"]').getAnimations()[0]?.effect.getTiming().duration`);
  assert.equal(longer, 600);
  said.push(`rise-in: ${rise.join(", ")}; with duration-bloom beside it: ${longer}ms`);
  await browser.run(`document.querySelector('[data-motion-box="rise"]').classList.remove("animate-rise-in", "duration-bloom")`);

  // Play runs in and then out.
  await browser.click('[data-motion-play="pop"]');
  assert.equal(await browser.run(`document.querySelector('[data-motion-box="pop"]').classList.contains("animate-pop-in")`), true);
  await browser.until(`document.querySelector('[data-motion-box="pop"]').classList.contains("animate-pop-out")`);
  const out = JSON.parse(await browser.run(`JSON.stringify((() => { const a = document.querySelector('[data-motion-box="pop"]').getAnimations()[0]; return a ? [a.animationName, a.effect.getTiming().duration] : null; })())`));
  assert.deepEqual(out, ["bruhs-out", 150]);
  await browser.until(`!document.querySelector('[data-motion-play="pop"]').disabled`);
  said.push(`pop: in, then out as ${out.join(", ")}ms`);

  // Toasts: five asked for, three shown, the rest wait their turn.
  for (let i = 0; i < 5; i += 1) await browser.click('[data-toast="plain"]');
  assert.equal(await browser.run(`document.querySelector("[data-toaster]").childElementCount`), 3);
  await browser.until(`document.querySelector("[data-toaster]").childElementCount === 0`, { timeout: 15000 });
  await browser.click('[data-toast="undo"]');
  await browser.click("[data-toaster] .toast button");
  assert.equal(await browser.run(`document.querySelector("[data-undo-note]").textContent`), "The message is back.");
  await browser.until(`document.querySelector("[data-toaster]").childElementCount === 0`);
  said.push("toasts: three of five shown, the queue drained, Undo ran and dismissed its toast");

  // Tabs: a press, then the arrow keys.
  await browser.click("#live-tab-3");
  assert.equal(await browser.run(`document.getElementById("live-panel-3").hidden`), false);
  await browser.key("ArrowRight");
  assert.equal(await browser.run(`document.activeElement.id + " " + document.getElementById("live-tab-4").getAttribute("aria-selected") + " " + document.getElementById("live-panel-3").hidden`), "live-tab-4 true true");
  await browser.key("Home");
  assert.equal(await browser.run(`document.activeElement.id`), "live-tab-1");
  const sliding = await browser.run(`getComputedStyle(document.querySelector(".tabs"), "::after").left`);
  await browser.sleep(450);
  // The mark under the chosen tab is drawn on the list and sits under that tab.
  const markAt = JSON.parse(await browser.run(`JSON.stringify((() => { const list = document.querySelector(".tabs"); const mark = getComputedStyle(list, "::after"); const tab = document.getElementById("live-tab-1").getBoundingClientRect(); const box = list.getBoundingClientRect(); return { content: mark.content, left: mark.left, tabLeft: Math.round(tab.left - box.left) + "px", width: mark.width, tabWidth: Math.round(tab.width) + "px" }; })())`));
  assert.equal(markAt.left, markAt.tabLeft);
  assert.equal(Math.round(Number.parseFloat(markAt.width)) + "px", markAt.tabWidth);
  said.push(`tabs: press and arrows work; the mark was at ${sliding} on its way and came to rest at ${markAt.left}, ${markAt.width} wide, under the tab`);

  // The menu: it opens under its button, focus lands on the chosen row, arrows move, a choice closes it.
  await browser.click('[popovertarget="live-menu"]');
  const placed = JSON.parse(await browser.run(`JSON.stringify((() => { const menu = document.getElementById("live-menu").getBoundingClientRect(); const button = document.querySelector('[popovertarget="live-menu"]').getBoundingClientRect(); return { open: document.getElementById("live-menu").matches(":popover-open"), below: Math.round(menu.top - button.bottom), left: Math.round(menu.left - button.left), focus: document.activeElement.textContent }; })())`));
  assert.equal(placed.open, true);
  assert.equal(placed.focus, "Size");
  await browser.key("ArrowDown");
  await browser.key("Enter");
  assert.equal(await browser.run(`document.querySelector("[data-menu-label]").textContent + " / " + document.getElementById("live-menu").matches(":popover-open")`), "Sort by name / false");
  said.push(`menu: opened ${placed.below}px under its button and ${placed.left}px from its left edge; down then Enter chose Name and closed it`);

  // The palette: open with the key, filter, move, run.
  await browser.key("k", { meta: true });
  assert.equal(await browser.run(`document.querySelector("[data-palette]").open`), true);
  await browser.type("co");
  const shown = await browser.run(`[...document.querySelectorAll('[data-palette] [role="option"]')].filter((row) => !row.hidden).map((row) => row.querySelector(".truncate").textContent).join(" | ")`);
  await browser.key("ArrowDown");
  const active = await browser.run(`document.querySelector('[data-palette] [aria-selected="true"] .truncate').textContent`);
  await browser.key("Enter");
  assert.equal(await browser.run(`document.querySelector("[data-palette]").open`), false);
  const ran = await browser.run(`document.querySelector("[data-palette-note]").textContent`);
  await browser.key("k", { meta: true });
  await browser.type("zzz");
  const none = await browser.run(`document.querySelector(".palette-status").textContent`);
  await browser.key("Escape");
  assert.equal(await browser.run(`document.querySelector("[data-palette]").open`), false);
  said.push(`palette: "co" shows ${shown}; down then Enter: ${active} / ${ran}; "zzz": ${none}`);

  // Light, and the preview of reduced motion.
  await browser.click('[data-set-theme="light"]');
  assert.equal(await browser.run(`document.documentElement.dataset.theme`), "light");
  await browser.click("[data-reduce]");
  await browser.run(`document.querySelector('[data-motion-box="fade"]').classList.add("animate-fade-in")`);
  const still = await browser.run(`document.querySelector('[data-motion-box="fade"]').getAnimations().length`);
  assert.equal(still, 0);
  said.push("light applies; with reduced motion previewed a named animation does not run");

  assert.deepEqual(browser.logs, []);
  console.log(said.join("\n"));
  console.log("No errors in the page.");
} finally {
  await browser.close();
}
