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
    for (const name of ["drop", "pop"]) {
      assert.equal((await running(`animate-${name}-in`))?.[0], "bruhs-in", `animate-${name}-in`);
      assert.equal((await running(`animate-${name}-out`))?.[0], "bruhs-out", `animate-${name}-out`);
    }
    // A fade has keyframes of its own, which move nothing.
    assert.equal((await running("animate-fade-in"))?.[0], "bruhs-fade-in");
    assert.equal((await running("animate-fade-out"))?.[0], "bruhs-fade-out");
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
    // A fade writes no place and no size, not even the ones an element rests at.
    assert.deepEqual(await first("animate-fade-in"), ["0", "none", "none"]);
  });

  /**
   * An element 200px in and 300px down, entering with a class, with a child fixed to the window's corner. Where that
   * child is while the element enters and once it has, and how many animations the element is left with.
   */
  const fixedChild = (classes) =>
    desk
      .run(`(async () => {
        const box = document.createElement("div");
        box.className = ${JSON.stringify(classes)};
        box.style.cssText = "position:absolute;top:300px;left:200px;width:50px;height:50px";
        box.innerHTML = '<span style="position:fixed;top:0;left:0;width:10px;height:10px"></span>';
        document.body.append(box);
        const pin = box.firstElementChild;
        const place = () => [Math.round(pin.getBoundingClientRect().left), Math.round(pin.getBoundingClientRect().top)];
        const during = place();
        await Promise.all(box.getAnimations().map((animation) => animation.finished));
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const out = { during, after: place(), left: box.getAnimations().length, translate: getComputedStyle(box).translate, scale: getComputedStyle(box).scale };
        box.remove();
        return JSON.stringify(out);
      })()`)
      .then(JSON.parse);

  test("once an element has entered, nothing of the entrance is left on it", async () => {
    await desk.open("/motion");
    for (const name of ["fade", "rise", "drop", "pop"]) {
      const got = await fixedChild(`animate-${name}-in`);
      // What is fixed inside it is placed against the window again, not against the element.
      assert.deepEqual(got.after, [0, 0], `animate-${name}-in still holds what is fixed inside it`);
      assert.equal(got.left, 0, `animate-${name}-in is still in effect`);
      assert.deepEqual([got.translate, got.scale], ["none", "none"], `animate-${name}-in`);
    }
  });

  test("a fade never moves what is fixed inside the element, in or out", async () => {
    await desk.open("/motion");
    assert.deepEqual((await fixedChild("animate-fade-in")).during, [0, 0]);
    assert.deepEqual((await fixedChild("animate-fade-out")).during, [0, 0]);
    assert.deepEqual((await fixedChild("animate-fade-out")).after, [0, 0]);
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

describe("what loops, in a browser", { skip }, () => {
  /** @type {NonNullable<Awaited<ReturnType<typeof launch>>>} */
  let desk;
  before(async () => {
    desk = await launch();
  });
  after(() => desk?.close());

  const LOOPS = `JSON.stringify((() => {
    const host = document.createElement("div");
    host.innerHTML = '<div class="skeleton h-3 w-2/3"></div><progress class="progress" aria-label="no value"></progress><progress class="progress" value="40" max="100" aria-label="forty"></progress>';
    document.querySelector("[data-page-main]").append(host);
    const out = [...host.children].map((found) => found.getAnimations().map((animation) => animation.animationName));
    host.remove();
    return out;
  })())`;

  test("a skeleton breathes and a progress with no value has a part that crosses, and a bar with a value stands", async () => {
    await desk.open("/feedback");
    assert.deepEqual(JSON.parse(await desk.run(LOOPS)), [["bruhs-breathe"], ["bruhs-cross"], []]);
  });

  test("with reduced motion neither moves", async () => {
    await desk.send("Emulation.setEmulatedMedia", { media: "", features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    try {
      await desk.open("/feedback");
      assert.deepEqual(JSON.parse(await desk.run(LOOPS)), [[], [], []]);
    } finally {
      await desk.send("Emulation.setEmulatedMedia", { media: "", features: [] });
    }
  });
});
