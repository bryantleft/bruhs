// What only a browser can show of the named animations: that a class runs for its token's length, that a duration
// beside it is taken, and that none of them runs with reduced motion. Run with: pnpm run build && pnpm run test:browser
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { findChrome, launch } from "./drive.mjs";

const skip = findChrome() ? false : "no Chrome on this machine: set CHROME_PATH to run the browser tests";

describe("enter and leave, in a browser", { skip }, () => {
  /** @type {NonNullable<Awaited<ReturnType<typeof launch>>>} */
  let desk;
  before(async () => {
    desk = await launch();
  });
  after(() => desk?.close());

  /** What an element with these classes is animating: the keyframes' name, the length in ms and the curve. Null for nothing. */
  const running = (classes) =>
    desk.run(`(() => {
      const box = document.createElement("div");
      box.className = ${JSON.stringify(classes)};
      box.textContent = "probe";
      document.body.append(box);
      const [animation] = box.getAnimations();
      const out = animation ? [animation.animationName, animation.effect.getTiming().duration, getComputedStyle(box).animationTimingFunction] : null;
      box.remove();
      return JSON.stringify(out);
    })()`).then(JSON.parse);

  test("an entrance runs for the standard duration on the entrance curve, and a leaving for the fast one on the exit curve", async () => {
    await desk.open("/motion");
    assert.deepEqual(await running("animate-rise-in"), ["bruhs-in", 250, "cubic-bezier(0, 0, 0, 1)"]);
    assert.deepEqual(await running("animate-rise-out"), ["bruhs-out", 150, "cubic-bezier(0.23, 1, 0.32, 1)"]);
    for (const name of ["fade", "drop", "pop"]) {
      assert.equal((await running(`animate-${name}-in`))?.[0], "bruhs-in", `animate-${name}-in`);
      assert.equal((await running(`animate-${name}-out`))?.[0], "bruhs-out", `animate-${name}-out`);
    }
  });

  test("a duration beside a named animation is taken, as a transition takes one", async () => {
    await desk.open("/motion");
    assert.equal((await running("animate-fade-in duration-bloom"))?.[1], 600);
  });

  test("a rise starts below where it ends, a drop above, and a pop smaller", async () => {
    await desk.open("/motion");
    /** Opacity, place and size at the first frame of an element's animation. */
    const first = (classes) =>
      desk
        .run(`(() => {
          const box = document.createElement("div");
          box.className = ${JSON.stringify(classes)};
          box.textContent = "probe";
          document.body.append(box);
          const [animation] = box.getAnimations();
          animation.pause();
          animation.currentTime = 0;
          const style = getComputedStyle(box);
          const out = [style.opacity, style.translate, style.scale];
          box.remove();
          return JSON.stringify(out);
        })()`)
        .then(JSON.parse);
    assert.deepEqual(await first("animate-rise-in"), ["0", "0px 8px", "1"]);
    assert.deepEqual(await first("animate-drop-in"), ["0", "0px -8px", "1"]);
    assert.deepEqual(await first("animate-pop-in"), ["0", "0px", "0.96"]);
    assert.deepEqual(await first("animate-fade-in"), ["0", "0px", "1"]);
  });

  test("with reduced motion, none of them runs", async () => {
    await desk.send("Emulation.setEmulatedMedia", { media: "", features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    try {
      await desk.open("/motion");
      for (const name of ["fade", "rise", "drop", "pop"]) for (const way of ["in", "out"]) assert.equal(await running(`animate-${name}-${way}`), null, `animate-${name}-${way}`);
    } finally {
      await desk.send("Emulation.setEmulatedMedia", { media: "", features: [] });
    }
  });

  test("Play shows a sample entering and then leaving, and puts it back", async () => {
    await desk.open("/motion");
    const state = () => desk.run(`document.querySelector('[data-enter="animate-pop-in"] [data-enter-sample]').className.split(" ").filter((name) => name.startsWith("animate-")).join(" ")`);
    assert.equal(await state(), "");
    await desk.click('[data-enter="animate-pop-in"] [data-enter-play]');
    assert.equal(await state(), "animate-pop-in");
    await desk.until(`document.querySelector('[data-enter="animate-pop-in"] [data-enter-sample]').classList.contains("animate-pop-out")`);
    await desk.until(`!document.querySelector('[data-enter="animate-pop-in"] [data-enter-sample]').className.includes("animate-")`);
    assert.equal(await desk.run(`document.querySelector('[data-enter="animate-pop-in"] [data-enter-play]').disabled`), false);
  });
});
