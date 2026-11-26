/**
 * The Tailwind plugin that turns a class into an icon. The theme's stylesheet loads it, so an app that imports the theme
 * has icons with no line added, and its CSS holds only the icons its own source names.
 *
 *   icon-copy          16px, the bold cut
 *   icon-copy/20       20px, the regular cut
 *   icon-copy/24       24px, the regular cut
 *   icon-copy-fill     the fill cut, with or without a size
 *
 * An icon is a mask of its drawing over a background in the text's color. That needs no script and no file, works in
 * plain HTML, and can sit in a ::before.
 */
import { loadTables } from "./load.mjs";
import { dataUrl, drawingOf, fillNamesOf, namesOf, svgOf } from "./table.mjs";

/** Each size an icon comes in, as CSS writes it. */
const SIZES = { 16: "1rem", 20: "1.25rem", 24: "1.5rem" };

/**
 * The plugin for a set of tables.
 * @param {Pick<import("./table.mjs").Tables, "phosphor" | "bruhs">} tables
 */
export function iconPlugin(tables) {
  // Every name, and with -fill every name that has a fill cut. No name ends in -fill itself (tests/icons.test.ts holds that).
  const values = Object.fromEntries([...namesOf(tables), ...fillNamesOf(tables).map((name) => `${name}-fill`)].map((name) => [name, name]));
  return ({ matchUtilities }) => {
    matchUtilities(
      {
        icon: (value, { modifier }) => {
          const fill = value.endsWith("-fill");
          const size = modifier === null ? 16 : Number(modifier);
          // A size the set has no cut for, or a drawing Bruhs made at other sizes only: no class, as for any unknown name.
          // Nothing declared is how a plugin says so: Tailwind writes no rule for it, and fails on a null.
          const drawing = size in SIZES ? drawingOf(tables, fill ? value.slice(0, -5) : value, size, fill) : undefined;
          if (!drawing) return {};
          return {
            "background-color": "currentColor",
            mask: `${dataUrl(svgOf(drawing))} center / 100% 100% no-repeat`,
            // Forced colors repaint a background as the page, which would hide the icon. This keeps the color the system
            // forced on the text around it. And a background is left out of print unless the element asks.
            "forced-color-adjust": "preserve-parent-color",
            "print-color-adjust": "exact",
            // That color is handed down only while the icon's own is inherited. A color class on the icon itself, as in
            // icon-x text-fg-tertiary, would stay as written, so in forced colors the icon inherits whatever it was given.
            "@media (forced-colors: active)": { color: "inherit !important" },
            // Defaults, in a layer of their own. Written inside this rule, the layer lands inside the utilities' layer,
            // and a layer inside another gives way to all the outer one says itself: hidden, block, an alignment or
            // size-3.5 on the same element wins whatever order the two compile in. Unlike :where(), it also reaches an
            // icon in a ::before. A box of its own, on the middle of a line, that never shrinks in a row.
            "@layer icon-defaults": { display: "inline-block", "flex-shrink": "0", "vertical-align": "middle", width: SIZES[size], height: SIZES[size] },
          };
        },
      },
      { values, modifiers: { 20: "20", 24: "24" } },
    );
  };
}

export default iconPlugin(loadTables());
