import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { contrast, parseColorTokens } from "@bruhs/theme/oklch";
import { CATEGORY_TOKEN, CATEGORY_VAR } from "../src/lib/format.ts";
import {
  inkFor,
  LABEL_INKS,
  mapAppearance,
  parseOklch,
  roleTokens,
} from "../src/lib/map-colors.ts";

const tokens = parseColorTokens(
  readFileSync(
    new URL(import.meta.resolve("@bruhs/theme/styles/index.css")),
    "utf8",
  ),
);

function token(name: string) {
  const color = tokens.get(name);
  assert.ok(color, `--color-${name} exists`);
  return color;
}

describe("roleTokens", () => {
  test("follows the semantic roles for each appearance", () => {
    assert.deepEqual(roleTokens("dark", false).text, "rambutan-100");
    assert.deepEqual(roleTokens("light", false).text, "longan-950");
    assert.deepEqual(roleTokens("light", false).hairline, {
      token: "longan-950",
      alpha: 0.1,
    });
  });

  test("uses the increased-contrast variant where a role has one", () => {
    assert.equal(roleTokens("dark", true).textSecondary, "rambutan-300");
    assert.equal(roleTokens("light", true).textTertiary, "longan-800");
    assert.equal(roleTokens("light", true).accent, "persimmon-800");
    // Roles without one keep their usual token.
    assert.equal(
      roleTokens("light", true).well,
      roleTokens("light", false).well,
    );
  });
});

describe("parseOklch", () => {
  test("reads the theme's oklch() values", () => {
    assert.deepEqual(parseOklch("oklch(0.686 0.152 257.12)"), {
      l: 0.686,
      c: 0.152,
      h: 257.12,
    });
  });

  test("reads the minified form production CSS ships", () => {
    assert.deepEqual(parseOklch("oklch(95.1% .012 65.23)"), {
      l: 0.951,
      c: 0.012,
      h: 65.23,
    });
    assert.deepEqual(parseOklch("oklch(18% .01 65deg)"), {
      l: 0.18,
      c: 0.01,
      h: 65,
    });
  });

  test("refuses anything else rather than guessing", () => {
    assert.throws(() => parseOklch(""), /OKLCH/);
    assert.throws(() => parseOklch("var(--color-blueberry-500)"), /OKLCH/);
  });
});

describe("label inks", () => {
  test("every kind's colour gets an ink that reads at 11 px (4.5:1)", () => {
    const inks = {
      dark: token(LABEL_INKS.dark),
      light: token(LABEL_INKS.light),
    };
    for (const [kind, colours] of Object.entries(CATEGORY_TOKEN)) {
      for (const [appearance, variable] of Object.entries(colours)) {
        const fill = token(variable.replace("--color-", ""));
        const ink = inkFor(fill, inks);
        const ratio = contrast(fill, inks[ink]);
        assert.ok(
          ratio >= 4.5,
          `${kind} labels in ${appearance} are ${ratio.toFixed(2)}:1`,
        );
      }
    }
  });

  test("kinds that change with the appearance are defined for each", () => {
    const app = readFileSync(
      new URL("../src/styles.css", import.meta.url),
      "utf8",
    );
    const native = readFileSync(
      new URL("../native-web/styles.css", import.meta.url),
      "utf8",
    );
    for (const [kind, { dark, light }] of Object.entries(CATEGORY_TOKEN)) {
      if (dark === light) {
        assert.equal(CATEGORY_VAR[kind as keyof typeof CATEGORY_VAR], dark);
        continue;
      }
      assert.ok(
        app.includes(`--kind-${kind}: var(${dark});`),
        `${kind} in src/styles.css`,
      );
      assert.ok(
        native.includes(`--kind-${kind}: var(${light});`),
        `${kind} in native-web light`,
      );
    }
  });

  test("picks the lighter ink on dark fills and the darker on light ones", () => {
    const inks = {
      dark: token(LABEL_INKS.dark),
      light: token(LABEL_INKS.light),
    };
    assert.equal(inkFor(token("lychee-600"), inks), "light");
    assert.equal(inkFor(token("durian-500"), inks), "dark");
  });
});

describe("the disk map page", () => {
  test("follows the system appearance", () => {
    // Its roles come from the theme now. Without this attribute the page would stay dark inside a light window.
    const page = readFileSync(
      new URL("../native-web/index.html", import.meta.url),
      "utf8",
    );
    assert.match(page, /<html[^>]*\sdata-theme="system"/);
  });
});

describe("mapAppearance", () => {
  const system = (light: boolean, more: boolean) => ({ light, more });

  test("is light only where the host follows the system", () => {
    assert.equal(mapAppearance(true, system(true, false)).appearance, "light");
    assert.equal(mapAppearance(true, system(false, false)).appearance, "dark");
    // The browser storage app is dark, whatever the system says.
    assert.equal(mapAppearance(false, system(true, false)).appearance, "dark");
  });

  test("increases contrast with the system in every host", () => {
    // The page around the map takes bruhs's roles, which follow the setting in every app. The map must match it.
    assert.equal(
      mapAppearance(false, system(false, true)).increasedContrast,
      true,
    );
    assert.equal(
      mapAppearance(true, system(true, true)).increasedContrast,
      true,
    );
    assert.equal(
      mapAppearance(false, system(false, false)).increasedContrast,
      false,
    );
  });
});
