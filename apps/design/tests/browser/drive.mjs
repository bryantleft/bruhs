/**
 * Drives a headless Chrome over the built site, for tests of what only a browser can show: focus, the clipboard,
 * history, what a filter leaves on the page. It talks to Chrome's own debugging port, so there is nothing to install.
 *
 *   const browser = await launch();            // null when no Chrome is found
 *   await browser.open("/colors", { width: 390, touch: true });
 *   assert.equal(await browser.run("location.hash"), "");
 *   await browser.close();
 *
 * A browser that has once emulated touch keeps a coarse pointer for good, so a test of the phone and a test of the
 * desktop each launch their own.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIST = fileURLToPath(new URL("../../dist/", import.meta.url));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".md": "text/markdown; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".woff": "font/woff", ".woff2": "font/woff2" };
const KEYS = { Enter: [13, "Enter", "\r"], Escape: [27, "Escape"], Tab: [9, "Tab"], ArrowDown: [40, "ArrowDown"], ArrowUp: [38, "ArrowUp"], ArrowLeft: [37, "ArrowLeft"], ArrowRight: [39, "ArrowRight"], Home: [36, "Home"], End: [35, "End"], Backspace: [8, "Backspace"], F8: [119, "F8"] };
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** Where Chrome is, or undefined. `CHROME_PATH` wins. */
export function findChrome() {
  const places = [process.env.CHROME_PATH, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Chromium.app/Contents/MacOS/Chromium", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"];
  return places.find((place) => place && existsSync(place));
}

/** Serves `dist` the way the host does: a page at its address with no slash, and the site's 404 page for anything else. */
function serve() {
  const server = createServer((request, response) => {
    const route = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
    let file = path.join(DIST, route);
    if (!file.startsWith(DIST)) return response.writeHead(403).end();
    if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!existsSync(file)) {
      const missing = path.join(DIST, "404.html");
      if (existsSync(missing)) return response.writeHead(404, { "content-type": TYPES[".html"] }).end(readFileSync(missing));
      return response.writeHead(404, { "content-type": "text/plain" }).end("Not found");
    }
    response.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
  });
  return new Promise((ready) => server.listen(0, "127.0.0.1", () => ready(server)));
}

/**
 * A headless Chrome on the built site, or null when this machine has no Chrome. `args` adds to Chrome's own command
 * line, for what only a flag turns on, such as `--force-high-contrast` for forced colors.
 */
export async function launch({ args = [] } = {}) {
  const chromePath = findChrome();
  if (!chromePath) return null;
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  const profile = mkdtempSync(path.join(tmpdir(), "bruhs-design-test-"));
  // A machine with no mouse, such as a Linux runner, makes headless Chrome report no pointer and no hover, so every
  // style for a mouse goes missing. The browser is told it has a mouse, as a desktop does; touch emulation still
  // turns it into a finger for a test of the phone.
  const mouse = "--blink-settings=primaryPointerType=4,availablePointerTypes=4,primaryHoverType=2,availableHoverTypes=2";
  const chrome = spawn(chromePath, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", mouse, ...args, "about:blank"], { stdio: "ignore" });

  // Chrome writes the port it chose into its profile once it is listening.
  let target;
  for (let tries = 0; tries < 150 && !target; tries++) {
    await sleep(200);
    try {
      const [port] = readFileSync(path.join(profile, "DevToolsActivePort"), "utf8").split("\n");
      target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((entry) => entry.type === "page");
    } catch {}
  }
  if (!target) {
    chrome.kill();
    server.close();
    throw new Error("Chrome started but never opened its debugging port.");
  }

  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((open) => socket.addEventListener("open", open, { once: true }));
  let lastId = 0;
  const pending = new Map();
  const waiting = new Map();
  const logs = [];
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message.result ?? { error: message.error });
      pending.delete(message.id);
      return;
    }
    if (message.method === "Runtime.exceptionThrown") logs.push(`exception: ${message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text}`);
    if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") logs.push(`error: ${message.params.args.map((arg) => arg.value ?? arg.description).join(" ")}`);
    const waiter = waiting.get(message.method);
    if (waiter) {
      waiting.delete(message.method);
      waiter(message.params);
    }
  });
  const send = (method, params = {}) =>
    new Promise((done) => {
      pending.set(++lastId, done);
      socket.send(JSON.stringify({ id: lastId, method, params }));
    });
  const once = (method) => new Promise((done) => waiting.set(method, done));
  for (const domain of ["Page", "Runtime", "Network", "DOM"]) await send(`${domain}.enable`);
  let scripts = [];

  const browser = {
    origin,
    /** Uncaught exceptions and console errors since the browser started. */
    logs,
    send,
    sleep,

    /**
     * Opens a path of the site and waits for it to load.
     * `width`, `height`; `touch` for a phone; `storage` to seed localStorage; `clipboard: "refuse"` for a browser
     * that won't copy; `script: false` to turn JavaScript off; `block` for URL patterns that fail to load; `boot` for
     * script that runs before the page's own, such as one that takes a feature away.
     */
    async open(route, { width = 1280, height = 900, touch = false, storage, clipboard = "allow", script = true, block = [], boot: before = "" } = {}) {
      for (const identifier of scripts) await send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
      scripts = [];
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: touch });
      if (touch) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
      await send("Emulation.setScriptExecutionDisabled", { value: !script });
      await send("Network.setBlockedURLs", { urls: block });
      const boot = [
        "window.__copied = [];",
        clipboard === "refuse"
          ? "Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('refused')), write: () => Promise.reject(new Error('refused')) } });"
          : "Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (text) => { window.__copied.push(text); return Promise.resolve(); }, write: async (items) => { for (const item of items) window.__copied.push(await (await item.getType('text/plain')).text()); } } });",
        before,
        storage ? `try { if (!sessionStorage.getItem('__seeded')) { ${Object.entries(storage).map(([key, value]) => `localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(value)});`).join(" ")} sessionStorage.setItem('__seeded', '1'); } } catch {}` : "",
      ].join("\n");
      scripts.push((await send("Page.addScriptToEvaluateOnNewDocument", { source: boot })).identifier);
      const loaded = once("Page.loadEventFired");
      await send("Page.navigate", { url: `${origin}${route}` });
      await loaded;
      await sleep(250);
    },

    /** The value of an expression in the page. A promise is awaited. */
    async run(expression) {
      const out = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (out.exceptionDetails) throw new Error(out.exceptionDetails.exception?.description ?? out.exceptionDetails.text);
      return out.result?.value;
    },

    /** Waits until an expression is truthy in the page, and fails with what it was waiting for. */
    async until(expression, { timeout = 8000 } = {}) {
      const deadline = Date.now() + timeout;
      for (;;) {
        const value = await browser.run(expression).catch(() => undefined);
        if (value) return value;
        if (Date.now() > deadline) throw new Error(`Still false after ${timeout}ms: ${expression}`);
        await sleep(60);
      }
    },

    /** Presses a key. `mods`: { meta, ctrl, shift, alt }. */
    async key(key, mods = {}) {
      const modifiers = (mods.alt ? 1 : 0) | (mods.ctrl ? 2 : 0) | (mods.meta ? 4 : 0) | (mods.shift ? 8 : 0);
      const known = KEYS[key];
      const text = known ? known[2] : modifiers & 6 ? undefined : key;
      const base = { key, code: known ? known[1] : /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : undefined, windowsVirtualKeyCode: known ? known[0] : key.toUpperCase().charCodeAt(0), modifiers };
      await send("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", ...base, ...(text ? { text } : {}) });
      await send("Input.dispatchKeyEvent", { type: "keyUp", ...base });
      await sleep(60);
    },

    async type(text) {
      for (const letter of text) await browser.key(letter);
    },

    /** Clicks the middle of the first element that matches, or taps it with `touch`. */
    async click(selector, { touch = false } = {}) {
      const at = await browser.run(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return null; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
      if (!at) throw new Error(`Nothing matches ${selector}`);
      if (touch) {
        await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [at] });
        await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      } else {
        await send("Input.dispatchMouseEvent", { type: "mousePressed", ...at, button: "left", clickCount: 1 });
        await send("Input.dispatchMouseEvent", { type: "mouseReleased", ...at, button: "left", clickCount: 1 });
      }
      await sleep(120);
    },

    /** How many listeners of a type an object in the page holds, such as `document`. */
    async listeners(expression, type) {
      const { result } = await send("Runtime.evaluate", { expression });
      const { listeners } = await send("DOMDebugger.getEventListeners", { objectId: result.objectId });
      return listeners.filter((listener) => listener.type === type).length;
    },

    async close() {
      socket.close();
      chrome.kill();
      server.close();
      // Chrome is still writing its profile for a moment after it is told to stop.
      for (let tries = 0; tries < 10; tries++) {
        await sleep(200);
        try {
          rmSync(profile, { recursive: true, force: true });
          break;
        } catch {}
      }
    },
  };
  return browser;
}
