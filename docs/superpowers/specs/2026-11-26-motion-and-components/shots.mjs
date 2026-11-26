#!/usr/bin/env node
/**
 * shots.mjs: pictures of a mockup page, one for each of its sections, at true pixels.
 *
 *   node shots.mjs <page.html> <out-dir> [--width 728] [--touch] [--whole] [--scale 1] [--join a+b,c+d]
 *
 * It drives headless Chrome through the design site's own test driver. `--touch` makes the pointer coarse, which is
 * how the page is seen on a phone. `--whole` takes the page as one picture instead of one a section. `--join` takes
 * sections that follow one another as one picture: `badges+links` runs from the top of the first to the foot of the last.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const { launch } = await import(path.resolve(HERE, "../../../../apps/design/tests/browser/drive.mjs"));

const args = process.argv.slice(2);
const flag = (name, fallback) => (args.includes(name) ? (args[args.indexOf(name) + 1] ?? true) : fallback);
const [file, out] = args.filter((arg, at) => !arg.startsWith("--") && !(args[at - 1] ?? "").match(/^--(width|scale|join)$/));
const join = String(flag("--join", "")).split(",").filter(Boolean).map((group) => group.split("+"));
const width = Number(flag("--width", 728));
const scale = Number(flag("--scale", 1));
const touch = args.includes("--touch");
const whole = args.includes("--whole");
mkdirSync(out, { recursive: true });

const browser = await launch();
try {
  await browser.send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: scale, mobile: touch });
  if (touch) await browser.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await browser.send("Page.navigate", { url: pathToFileURL(path.resolve(file)).href });
  await browser.sleep(1200);
  await browser.run("document.fonts.ready.then(() => true)");
  await browser.sleep(900);
  const name = path.basename(file, ".html");
  const boxes = JSON.parse(
    await browser.run(
      whole
        ? "JSON.stringify([['whole', 0, 0, document.documentElement.scrollWidth, document.documentElement.scrollHeight]])"
        : "JSON.stringify([...document.querySelectorAll('section[id]')].map((part) => { const box = part.getBoundingClientRect(); return [part.id, 0, Math.round(box.top + scrollY), document.documentElement.clientWidth, Math.round(box.height) + 8]; }))",
    ),
  );
  for (const group of join) {
    const parts = group.map((id) => boxes.find((box) => box[0] === id) ?? (() => { throw new Error(`No section ${id}`); })());
    const top = Math.min(...parts.map((box) => box[2]));
    const foot = Math.max(...parts.map((box) => box[2] + box[4]));
    boxes.push([group.join("+"), 0, top, parts[0][3], foot - top]);
  }
  for (const [id, x, y, w, h] of join.length ? boxes.filter((box) => box[0].includes("+")) : boxes) {
    const { data } = await browser.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x, y, width: w, height: h, scale: 1 } });
    const to = path.join(out, `${name}-${id}.png`);
    writeFileSync(to, Buffer.from(data, "base64"));
    console.log(`${to} ${w}x${h}`);
  }
  console.log("fonts", await browser.run("document.fonts.check('16px MonaspaceNeonVariable') + ' ' + document.fonts.check('500 14px MonaspaceArgonVariable')"), "coarse", await browser.run("matchMedia('(pointer: coarse)').matches"), "anchors", await browser.run("CSS.supports('anchor-scope: --a')"));
} finally {
  await browser.close();
}
