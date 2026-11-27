import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";

const read = (name: string): string => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
const guide = read("AGENTS.md");

/** What a recipe says while its colours are tuned for dark alone. The docs site shows such a recipe in a dark island. */
const DARK_ONLY = "This recipe is dark-only until it becomes a class.";
const RAW_NEUTRAL = /(?:longan|rambutan)-\d{2,3}|(?<![\w-])white(?:\/\d+)?(?![\w-])/;

/** The guide's `###` sections, or its `##` sections where one has no `###`: the unit a recipe's note covers. */
function sections(markdown: string): { title: string; body: string }[] {
  const out: { title: string; body: string }[] = [];
  for (const line of markdown.split("\n")) {
    if (/^#{2,3} /.test(line)) out.push({ title: line.replace(/^#+ /, ""), body: "" });
    else if (out.length) out[out.length - 1].body += `${line}\n`;
  }
  return out;
}

const fenced = (body: string): string[] => [...body.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].flatMap((match) => match[1].split("\n"));

test("no snippet in the guide holds a raw neutral", () => {
  // Every recipe that was tuned for dark is a class now, so nothing in the guide is excused.
  const found: string[] = [];
  for (const { title, body } of sections(guide)) {
    for (const line of fenced(body)) if (RAW_NEUTRAL.test(line)) found.push(`${title}: ${line.trim().slice(0, 90)}`);
  }
  assert.deepEqual(found, []);
});

test("the guide's words name a raw neutral utility only where the palette is the subject", () => {
  // Advice such as "text-rambutan-200 is fine on inline code" sends a reader to a class the linter then flags.
  const utility = /`[^`]*\b(?:bg|text|border|ring|inset-ring|outline|fill|stroke|divide|decoration|accent|caret)-(?:(?:longan|rambutan)-\d{2,3}|white)(?:\/\d+)?[^`]*`/;
  const found: string[] = [];
  for (const { title, body } of sections(guide)) {
    if (title === "Utilities") continue;
    for (const line of body.replace(/```[^\n]*\n[\s\S]*?```/g, "").split("\n")) if (utility.test(line)) found.push(`${title}: ${line.trim().slice(0, 90)}`);
  }
  assert.deepEqual(found, []);
});

test("the guide, the readme and the changelog spell color one way", () => {
  for (const [name, text] of [["AGENTS.md", guide], ["README.md", read("README.md")], ["CHANGELOG.md", read("CHANGELOG.md")]] as const) {
    const lines = text.split("\n").flatMap((line, index) => (/colour|\bgrey/i.test(line) ? [`${name}:${index + 1}`] : []));
    assert.deepEqual(lines, []);
  }
});

test("the guide names every type class the theme has, and none it lacks", () => {
  const section = guide.slice(guide.indexOf("## 5. Typography"), guide.indexOf("## 6. Elevation"));
  for (const heading of ["### Characters", "### Italics", "### Joined symbols", "### Long text", "### Before the font loads"]) assert.ok(section.includes(`\n${heading}\n`), `section 5 has no ${heading}`);
  for (const name of ["font-ss01", "font-ss02", "font-ss03", "font-ss04", "font-ss05", "font-ss06", "font-ss07", "font-ss08", "font-ss09", "font-ligatures", "font-ligatures-none", "prose", "prose-sm", "italic", "not-italic"]) {
    assert.ok(section.includes(`\`${name}\``), `section 5 doesn't name ${name}`);
  }
  for (const named of section.match(/`font-ss\d\d`/g) ?? []) assert.match(named, /^`font-ss0[1-9]`$/, `${named} is not a set the font has`);
  // A stack an app writes for itself ends in the stand-ins, as the theme's do.
  assert.equal(guide.match(/ui-monospace, Menlo, monospace/g), null);
  assert.ok(section.includes("var(--font-fallback)"));
});

/** One part of section 5, from its heading to the next. */
function typePart(heading: string): string {
  const section = guide.slice(guide.indexOf("## 5. Typography"), guide.indexOf("## 6. Elevation"));
  const from = section.indexOf(`\n### ${heading}\n`);
  assert.ok(from >= 0, `section 5 has no ${heading}`);
  const to = section.indexOf("\n### ", from + 5);
  return section.slice(from, to < 0 ? undefined : to);
}

test("the guide says what an extended file costs and which signs never fetch one", () => {
  const characters = typePart("Characters");
  // The weights are the files' own, so the guide can't fall behind them.
  const sizes = ["Argon", "Krypton", "Neon", "Radon", "Xenon"].map((family) => Math.round(statSync(new URL(`../fonts/extended/Monaspace${family}Variable.woff2`, import.meta.url)).size / 1000));
  assert.ok(characters.includes(`${Math.min(...sizes)} to ${Math.max(...sizes)} KB`), `Characters doesn't say an extended file weighs ${Math.min(...sizes)} to ${Math.max(...sizes)} KB`);
  // Everyday marks are in the extended files, and an author should know before one goes into a label.
  assert.match(characters, /check mark/);
  // A sign that can be written as an emoji stays with the system, selector or not.
  assert.match(characters, /warning sign/);
  assert.match(characters, /selector/);
});

test("the guide says which italics take the slant and which stand upright", () => {
  const italics = typePart("Italics");
  // An inline style gets it, since that is how a highlighter asks. A rule in a stylesheet has to ask with the class.
  assert.match(italics, /inline style/);
  assert.match(italics, /`font-style: italic`/);
  assert.match(italics, /stays upright/);
});

test("the guide says what long text leaves alone and what it fixes", () => {
  const text = typePart("Long text");
  // A component inside keeps its look: a link or a list with a class, and a pre in a code block.
  assert.match(text, /a class of its own/);
  assert.match(text, /`code-block`/);
  // A code block's ground is the theme's whatever a highlighter or a utility says.
  assert.match(text, /highlighter/);
  // A box that scrolls has to be reachable by the keyboard, and a screen reader has to be able to name it.
  assert.match(text, /`tabindex="0"`/);
  assert.match(text, /`aria-label`/);
});

test("the guide says what has the stand-in and where it is not fitted", () => {
  const before = typePart("Before the font loads");
  // A family class ends in the stand-ins as a role does, so an author need not write the stack out.
  assert.match(before, /`font-krypton`/);
  // Safari fits the width from 17 on, and never the height.
  assert.match(before, /Safari before 17/);
});

test("the readme says whose the fonts are and where their license is", () => {
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  const license = readme.slice(readme.indexOf("## License"));
  // The package is MIT. The fonts in it are not: they are GitHub Next's, under the SIL Open Font License.
  assert.match(license, /SIL Open Font License/);
  assert.match(license, /`fonts\/OFL\.txt`/);
});

test("the guide and the readme say the extended fonts need serving too", () => {
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  const adoption = guide.slice(guide.indexOf("## 1. Adoption"), guide.indexOf("## 2. Core philosophy"));
  assert.ok((adoption.match(/extended/g)?.length ?? 0) >= 2, "section 1 doesn't name the extended folder for both ways of hosting");
  assert.ok(readme.includes("extended"), "the readme doesn't name the extended folder");
});

const core: Record<string, string> = JSON.parse(readFileSync(new URL("../src/lib/icons/core.json", import.meta.url), "utf8"));
const own: Record<string, Record<string, string[]>> = JSON.parse(readFileSync(new URL("../src/lib/icons/bruhs.json", import.meta.url), "utf8"));
/** The icons that are Bruhs' alone: the faces and the fruits. */
const alone = Object.keys(own).filter((name) => !(name in core));
/** An icon the compiled bundle holds, with or without a fill cut named: a core icon, a face or a fruit. */
const carried = (name: string): boolean => name in core || alone.includes(name) || name.replace(/-fill$/, "") in core;

test("the guide's icons section describes the classes, and no other set", () => {
  const section = guide.slice(guide.indexOf("## 11. Icons"), guide.indexOf("## 12. "));
  for (const text of ['<span class="icon-copy"></span>', "`icon-<name>`", "`icon-<name>/20`", "`icon-<name>/24`", "`icon-lock-fill`", "Phosphor Icons", "2.1.1", "1,512", "`btn btn-icon`", "`aria-label`", "`@bruhs/theme/icons`", "icon(lock, { fill: true })", "`dist/bruhs.css`", "`bruhs-theme-lint`"]) {
    assert.ok(section.includes(text), `section 11 doesn't have ${text}`);
  }
  // The set it described before, and the markup that went with it.
  assert.doesNotMatch(section, /Heroicons|viewBox|<svg/);
  // A reader copies these, and the compiled bundle's build reads the guide for class names: each is an icon the bundle has.
  const shown = [...section.matchAll(/(?<![\w/.<-])icon-([a-z0-9]+(?:-[a-z0-9]+)*)(?![\w-])/g)].map((match) => match[1]);
  assert.ok(shown.length >= 8, `section 11 shows only ${shown.length} icon classes`);
  for (const name of shown) assert.ok(carried(name), `section 11 shows icon-${name}, which the compiled bundle does not hold`);
  // The subsections a page of the site is built from.
  for (const heading of ["### Whose drawing", "### Sizes", "### Fill", "### Faces and fruits", "### Color and alignment", "### Naming", "### Buttons with only an icon", "### Rules", "### On a canvas", "### Compiled CSS"]) assert.ok(section.includes(`\n${heading}\n`), `section 11 has no ${heading}`);
});

test("the guide lists each core icon with its SF Symbol", () => {
  const section = guide.slice(guide.indexOf("## 18. Native apps"), guide.indexOf("## 19. "));
  assert.ok(section.includes("\n### Symbols\n"), "section 18 has no Symbols part");
  assert.ok(section.includes("`BruhsSymbol`") && section.includes("Image(systemName: BruhsSymbol.magnifyingGlass)"));
  const rows = [...section.matchAll(/^\| `icon-([a-z0-9-]+)` \| `([a-z0-9.]+)` \|$/gm)].map((match) => [match[1], match[2]]);
  assert.deepEqual(rows, Object.entries(core));
});

test("section 18 gives a Mac app the Swift package and the native lint, and a React Native app its tokens", () => {
  const section = guide.slice(guide.indexOf("## 18. Native apps"), guide.indexOf("## 19. "));
  for (const heading of ["### The Swift package", "### Tokens", "### Rules", "### Symbols", "### React Native"]) assert.ok(section.includes(`\n${heading}\n`), `section 18 has no ${heading}`);
  const swift = readFileSync(new URL("../../swift/Package.swift", import.meta.url), "utf8");
  const product = swift.match(/\.library\(name: "(\w+)"/)?.[1];
  assert.equal(product, "BruhsTheme");
  for (const text of ["`packages/swift`", '.product(name: "BruhsTheme", package: "swift")', "@_exported import BruhsTheme", "BruhsFonts.register(folder:", "BruhsType.scale", "`BruhsSidePanel`", "`BruhsScroller`", "`BruhsSkeleton`", "`BruhsBadge`", "bruhs-theme-lint-native", "@bruhs/theme/lint-native"]) assert.ok(section.includes(text), `section 18 lacks ${text}`);
  // Every public piece the guide names is one the package declares.
  const sources = readdirSync(new URL("../../swift/Sources/BruhsTheme/", import.meta.url)).map((file) => readFileSync(new URL(`../../swift/Sources/BruhsTheme/${file}`, import.meta.url), "utf8")).join("\n");
  for (const name of ["BruhsFonts", "BruhsType", "BruhsBadge", "BruhsSidePanel", "BruhsScroller", "BruhsSkeleton", "bruhsWell", "bruhsScrollers", "bruhsSoft"]) assert.match(sources, new RegExp(`public (?:enum|struct|final class|func|static var) ${name}\\b`), name);
  const native = section.slice(section.indexOf("### React Native"), section.indexOf("### Symbols") > section.indexOf("### React Native") ? section.indexOf("### Symbols") : undefined);
  for (const text of ["bruhs-theme-tokens react-native", "--check", "`palette`", "`roles`", "`radius`", "`motion`", "`fonts`", "`darkContrast`", "palette-ts"]) assert.ok(native.includes(text), `the React Native part lacks ${text}`);
  // The package ships web fonts, which a native app can't load: the part says where the files come from instead.
  assert.match(native, /OTF or TTF/);
  assert.doesNotMatch(native, /Monaspace file for each family/);
});

test("the 0.10.0 entry tells an app on 0.9.0 to write its brand files once more, and what the brand fixes are", () => {
  const changelog = readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8");
  const entry = changelog.slice(changelog.indexOf("## 0.10.0"), changelog.indexOf("## 0.9.0"));
  const changed = entry.slice(entry.indexOf("### Changed"), entry.indexOf("### Fixed"));
  assert.match(changed, /bruhs-theme-brand --check/);
  assert.match(changed, /once/);
  const fixed = entry.slice(entry.indexOf("### Fixed"));
  assert.match(fixed, /cut.short/);
  assert.match(fixed, /flag/);
});

test("the readme and the changelog say what icons the package brings", () => {
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  assert.match(readme, /- \*\*Icons:\*\* /);
  assert.ok(readme.includes("`icon-copy`") && readme.includes("Phosphor"));
  // Phosphor is MIT, and its notice travels with the table.
  assert.ok(readme.slice(readme.indexOf("## License")).includes("`src/lib/icons/LICENSE-phosphor.txt`"));
  const changelog = readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8");
  const entry = changelog.slice(changelog.indexOf("## 0.7.0"), changelog.indexOf("## 0.6.0"));
  for (const text of ["`icon-<name>`", "`@bruhs/theme/icons`", "`BruhsSymbol`", "`icon-unknown`", "`icon-set`", "Phosphor"]) assert.ok(entry.includes(text), `the 0.7.0 entry doesn't have ${text}`);
});

test("the 0.7.0 entry tells an app that took the old guide's icon set what changes for it", () => {
  const changelog = read("CHANGELOG.md");
  const entry = changelog.slice(changelog.indexOf("## 0.7.0"), changelog.indexOf("## 0.6.0"));
  // 0.6.0's guide said to use Heroicons. An app that did fails `bruhs-theme-lint` on 0.7.0, so that is a change, and
  // the entry may not say icons change nothing.
  const changed = entry.slice(entry.indexOf("### Changed"));
  assert.match(changed, /The guide names one icon set/);
  assert.ok(changed.includes("Heroicons") && changed.includes("`icon-set`"), "the changes don't say what happens to an app on Heroicons");
  assert.doesNotMatch(entry, /change nothing until an app writes one/);
});

test("every example in the guide writes an icon as a class, and names a core icon", () => {
  // A placeholder for an inline SVG says to paste a drawing in, which is what the Icons section says not to do.
  assert.deepEqual(guide.match(/<svg\b[^>]*>\s*<!-- icon -->\s*<\/svg>/g) ?? [], []);
  // The compiled bundle's build reads this file for class names, and the bundle carries the core icons only.
  // A file name such as icon-192.png, which the brand assets write, is not a class.
  const shown = [...guide.matchAll(/(?<![\w/.<-])icon-([a-z0-9]+(?:-[a-z0-9]+)*)(?![\w-]|\.png)/g)].map((match) => match[1]).filter((name) => !["only", "set", "unknown"].includes(name));
  assert.ok(shown.length >= 60, `the guide shows only ${shown.length} icon classes`);
  for (const name of shown) assert.ok(carried(name), `the guide shows icon-${name}, which the compiled bundle does not hold`);
  // The patterns that show an icon show one that is there.
  const patterns = guide.slice(guide.indexOf("## 10. Component patterns"), guide.indexOf("## 11. Icons"));
  for (const written of ['<span class="icon-magnifying-glass"></span>', '<span class="icon-x"></span>', '<span class="icon-link-simple"></span>', '<span class="icon-pulse size-3.5"></span>']) assert.ok(patterns.includes(written), `section 10 has no ${written}`);
});

test("the guide says of icons only what the classes do", () => {
  const icons = guide.slice(guide.indexOf("## 11. Icons"), guide.indexOf("## 12."));
  // In forced colors an icon gives its color up for the one the system gives the text. "Keeps its color" was untrue.
  assert.doesNotMatch(icons, /keeps its color in forced colors/);
  assert.match(icons, /In forced colors an icon takes the color the system gives the text around it/);
  // A class of the app's own named like an icon would draw one, so the prefix is the theme's and the guide says so.
  assert.match(icons, /`icon-` is the theme's prefix/);
  // An icon in a pseudo-element is a use the design names, and the class supports.
  assert.match(icons, /`before:icon-check`/);
  // The compiled stylesheet has the three sizes of each core icon and not the fill cut.
  assert.match(icons.slice(icons.indexOf("### Compiled CSS")), /without the fill cut/);
  // Sizes between the three are written all over the apps, so the rule elsewhere in the guide can't forbid them.
  assert.doesNotMatch(guide, /Keep icons at their native sizes/);
});

test("the readme says what the compiled stylesheet holds of icons, and what the linter checks of them", () => {
  const readme = read("README.md");
  assert.match(readme, /`bruhs\.css` holds the 47 core icons, the seven faces and the nine fruits/);
  assert.match(readme, /Bruhs' own drawings/);
  const lint = readme.slice(readme.indexOf("### Lint"), readme.indexOf("### Mascot geometry"));
  assert.ok(lint.includes("Lucide") && lint.includes("Heroicons") && /names no icon/.test(lint), "the lint paragraph leaves the icon rules out");
});

test("the 0.7.0 entry warns that a class named for an icon now draws one", () => {
  const changelog = read("CHANGELOG.md");
  const entry = changelog.slice(changelog.indexOf("## 0.7.0"), changelog.indexOf("## 0.6.0"));
  assert.match(entry.slice(entry.indexOf("### Changed")), /`icon-` is the theme's prefix/);
  // The sixteen names of Bruhs' own are new names too: an app's class called icon-bruh or icon-lychee now draws one.
  const prefix = entry.slice(entry.indexOf("**`icon-` is the theme's prefix.**"));
  const line = prefix.slice(0, prefix.indexOf("\n"));
  assert.ok(line.includes("`icon-bruh`") && line.includes("`icon-lychee`"), "the entry doesn't warn of the faces' and the fruits' names");
  assert.doesNotMatch(entry, /keeps its color in forced colors/);
});

test("the guide says whose drawing an icon is, and by what rules Bruhs draws its own", () => {
  const section = guide.slice(guide.indexOf("## 11. Icons"), guide.indexOf("## 12. "));
  const whose = section.slice(section.indexOf("### Whose drawing"), section.indexOf("### Sizes"));
  // As the tables stand: every core icon is Bruhs' own at 16, 20 and 24. If one goes back to Phosphor, the guide says which.
  const ours = Object.keys(core).filter((name) => ["16", "20", "24"].every((size) => own[name]?.[size]));
  assert.equal(ours.length, Object.keys(core).length, "a core icon is Phosphor's at some size, and the guide must name it");
  assert.match(whose, /The 47 core icons are Bruhs' own drawings/);
  // The rules a reader can see in them: one weight at every size, edges on the pixel grid, flat ends.
  for (const text of ["1.5px", "16, 20 and 24", "pixel grid", "flat"]) assert.ok(whose.includes(text), `Whose drawing doesn't have ${text}`);
  // Phosphor draws every other icon, and its size picks its cut.
  assert.match(whose, /Phosphor draws every other icon/);
  const sizes = section.slice(section.indexOf("### Sizes"), section.indexOf("### Fill"));
  assert.ok(sizes.includes("Bold") && sizes.includes("Regular"), "Sizes doesn't say which cut of Phosphor's each size draws");
  assert.match(sizes, /A drawing of Bruhs' own/);
  // A fill cut is Phosphor's, apart from the one Bruhs drew.
  const fill = section.slice(section.indexOf("### Fill"), section.indexOf("### Faces and fruits"));
  assert.match(fill, /The lock's fill cut is Bruhs' own/);
});

test("the guide names the faces and the fruits, and says what they lack", () => {
  const section = guide.slice(guide.indexOf("## 11. Icons"), guide.indexOf("## 12. "));
  const part = section.slice(section.indexOf("### Faces and fruits"), section.indexOf("### Color and alignment"));
  assert.equal(alone.length, 16);
  for (const name of alone) assert.ok(part.includes(`\`icon-${name}\``), `Faces and fruits doesn't name icon-${name}`);
  // Neither has a fill cut or an SF Symbol, and the canvas module does not carry them.
  assert.match(part, /no fill cut/);
  assert.match(part, /no SF Symbol/);
  // A face holds at any size: the guide shows one at 40px.
  assert.ok(part.includes('<span class="icon-bruh-asleep/24 size-10 text-fg-tertiary"></span>'), "the guide doesn't show a face at 40px");
  // The compiled stylesheet holds them beside the core icons.
  assert.match(section.slice(section.indexOf("### Compiled CSS")), /the core icons, the faces and the fruits at 16, 20 and 24, without the fill cut/);
  // A name of an app's own that is one of these now draws an icon.
  assert.match(section.slice(section.indexOf("### Rules"), section.indexOf("### On a canvas")), /`icon-bruh`/);
});

test("the 0.7.0 entry says which icons are Bruhs' own drawings", () => {
  const changelog = read("CHANGELOG.md");
  const entry = changelog.slice(changelog.indexOf("## 0.7.0"), changelog.indexOf("## 0.6.0"));
  const added = entry.slice(entry.indexOf("### Added"), entry.indexOf("### Changed"));
  assert.match(added, /\*\*Bruhs' own drawings\.\*\*/);
  assert.match(added, /\*\*The Bruh's faces and the nine fruits\.\*\*/);
  for (const name of alone) assert.ok(added.includes(`\`icon-${name}\``), `the entry doesn't name icon-${name}`);
  assert.ok(added.includes("1.5px") && added.includes("no fill cut"));
});

test("the guide names the four pairs, how each takes a duration, and that they stand still with reduced motion", () => {
  const motion = guide.slice(guide.indexOf("## 7. Motion"), guide.indexOf("## 8. Spacing"));
  assert.match(motion, /^### Enter and leave$/m);
  for (const name of ["fade", "rise", "drop", "pop"]) for (const way of ["in", "out"]) assert.ok(motion.includes("`animate-" + name + "-" + way + "`"), `animate-${name}-${way}`);
  assert.ok(motion.includes("`animate-fade-in duration-bloom`"), "no example of a duration beside an animation");
  assert.ok(motion.includes("`data-leaving:animate-fade-out`"), "no word on something an app removes");
  assert.match(motion, /With reduced motion,? no named animation runs/);
  // The old rule told an author to wrap motion by hand. A named animation needs no wrapping.
  assert.doesNotMatch(motion, /Wrap decorative motion in `motion-safe:` variants\.$/m);
});

test("the guide names the tones, their four variables, and where the ink may be used", () => {
  const start = guide.indexOf("### Tones");
  assert.ok(start > guide.indexOf("### Roles") && start < guide.indexOf("### Appearance"), "Tones sits after Roles and before Appearance");
  const tonesText = guide.slice(start, guide.indexOf("### Appearance"));
  for (const name of ["lychee", "persimmon", "durian", "pandan", "blueberry", "mangosteen", "dragonfruit", "accent", "normal", "warning", "critical"]) assert.ok(tonesText.includes("`tone-" + name + "`"), `tone-${name}`);
  for (const variable of ["--tone-soft", "--tone-soft-text", "--tone-ink", "--tone-ring"]) assert.ok(tonesText.includes("`" + variable + "`"), variable);
  // Each meaning says which fruit it is, as the token file does.
  for (const [meaning, fruit] of [["accent", "persimmon"], ["normal", "pandan"], ["warning", "durian"], ["critical", "lychee"]]) assert.match(tonesText, new RegExp("\\| `tone-" + meaning + "` \\| `tone-" + fruit + "` \\|"));
  assert.match(tonesText, /Put words on a soft fill in the soft text\./);
  assert.ok(tonesText.includes("bg-(--tone-soft)") && tonesText.includes("text-(--tone-soft-text)"), "no example of an app's own surface");
  // What is inside a toned element takes its tone, and tone-none takes it away again.
  assert.ok(tonesText.includes("`tone-none`"), "the guide does not name tone-none");
  assert.match(tonesText, /inside/, "the guide does not say a tone reaches what is inside it");
  // A tone follows the island it is drawn in, wherever its class sits, and reads no role.
  assert.match(tonesText, /island/);
  assert.match(tonesText, /does not move a tone|not a role/);
});

test("badge and link are classes in the guide, with no badge recipe left", () => {
  assert.match(guide, /^### 10\.11 Badge$/m);
  assert.match(guide, /^### 10\.12 Link$/m);
  for (const old of ["Soft badge", "Outline badge", "Badge with icon"]) assert.doesNotMatch(guide, new RegExp(`^### 10\\.\\d+ ${old}$`, "m"), old);
  const badge = sections(guide).find((section) => section.title === "10.11 Badge")?.body ?? "";
  assert.equal(badge.includes(DARK_ONLY), false);
  for (const text of ['class="badge"', 'class="badge tone-pandan"', "badge-outline", "size-3.5", "`pl-1`", "`pr-1`"]) assert.ok(badge.includes(text), `10.11 lacks ${text}`);
  const link = sections(guide).find((section) => section.title === "10.12 Link")?.body ?? "";
  for (const text of ['class="link"', "link-quiet", "tone-"]) assert.ok(link.includes(text), `10.12 lacks ${text}`);
  // The tones' own section now says which components take one.
  const tonesText = guide.slice(guide.indexOf("### Tones"), guide.indexOf("### Appearance"));
  assert.ok(tonesText.includes("`badge`") && tonesText.includes("`link`"));
});

test("the form controls are classes in the guide, and no recipe is left that only works in dark", () => {
  for (const title of ["10.13 Field", "10.14 Select", "10.15 Checkbox", "10.16 Radio", "10.17 Toggle"]) assert.match(guide, new RegExp(`^### ${title.replace(".", "\\.")}$`, "m"), title);
  assert.equal(guide.includes(DARK_ONLY), false, "a recipe still says it is dark-only");
  const body = (title: string): string => sections(guide).find((section) => section.title === title)?.body ?? "";
  for (const text of ['class="field"', "field-help", "field-error", "aria-describedby"]) assert.ok(body("10.13 Field").includes(text), `10.13 lacks ${text}`);
  assert.ok(body("10.14 Select").includes('<span class="select">') && body("10.14 Select").includes("select-sm"));
  for (const text of ['class="checkbox"', 'class="choice"', "data-indeterminate"]) assert.ok(body("10.15 Checkbox").includes(text), `10.15 lacks ${text}`);
  assert.ok(body("10.16 Radio").includes('class="radio"'));
  assert.ok(body("10.17 Toggle").includes('role="switch"') && body("10.17 Toggle").includes('class="toggle"'));
  assert.ok(body("10.2 Text input and textarea").includes("input-sm"));
});

test("the guide says what the theme does under a finger, and no longer sizes a control by the window's width", () => {
  assert.equal(guide.includes("size-5 sm:size-4"), false, "the guide still sizes a choice control by the window");
  assert.equal(guide.includes("w-11 sm:w-9"), false, "the guide still sizes a toggle by the window");
  const body = sections(guide).find((section) => section.title === "Under a finger")?.body ?? "";
  assert.ok(body, "the guide has no section on sizes under a finger");
  // Each kind the theme sizes, and what it does to it.
  for (const text of ["`btn`", "`btn-icon`", "`menu-item`", "`segmented-item`", "`choice`", "`input`", "`select`", "`input-sm`", "`checkbox`", "`radio`", "`toggle`", "44px", "48px", "20px", "44 by 24"]) assert.ok(body.includes(text), `the section lacks ${text}`);
  // A control of an app's own still needs its size written, and by the pointer.
  assert.ok(body.includes("pointer-coarse:min-h-11"));
  // Stacked buttons: how far a small one's room reaches.
  assert.match(body, /8px/);
});

test("the guide tells the row that is the choice made from the one the pointer or the keys are on", () => {
  const body = sections(guide).find((section) => section.title === "10.5 Menu, listbox and command palette")?.body ?? "";
  for (const text of ["`aria-selected`", "`aria-pressed`", "`aria-checked`", "`aria-current`", "`data-selected`", "`data-highlighted`", "selection tint", 'aria-checked="true"']) assert.ok(body.includes(text), `10.5 lacks ${text}`);
  assert.match(body, /"false"/, "10.5 does not say an attribute that says false marks nothing");
  assert.match(body, /`disabled`/, "10.5 does not say a disabled button is a disabled row");
});

test("the readme names the classes, the tones and the animations the package brings", () => {
  const readme = read("README.md");
  const classes = readme.match(/^- \*\*Component classes:\*\* (.*)$/m)?.[1] ?? "";
  for (const name of ["btn", "input", "field", "select", "checkbox", "radio", "toggle", "choice", "badge", "link", "menu-item"]) assert.ok(classes.includes(`\`${name}\``), `the readme's classes lack ${name}`);
  assert.match(classes, /finger|touch/, "the readme doesn't say the classes size themselves on a touch screen");
  const tones = readme.match(/^- \*\*Tones:\*\* (.*)$/m)?.[1] ?? "";
  assert.ok(tones.includes("`tone-pandan`") && tones.includes("`tone-critical`"), "the readme has no line on tones");
  const animations = readme.match(/^- \*\*Animations:\*\* (.*)$/m)?.[1] ?? "";
  assert.ok(animations.includes("`animate-fade-in`") && /reduced motion|less motion/.test(animations), "the readme has no line on the named animations");
  const lint = readme.slice(readme.indexOf("### Lint"));
  assert.match(lint, /recipe/, "the readme doesn't say the linter names the class for an old recipe");
  assert.match(lint, /animation/, "the readme doesn't say the linter reports an animation");
});

test("the 0.8.0 entry reads as one entry: what was added, what changed, and what an app does about each", () => {
  const changelog = read("CHANGELOG.md");
  const entry = changelog.slice(changelog.indexOf("## 0.8.0"), changelog.indexOf("## 0.7.0"));
  const [added, changed] = [entry.slice(entry.indexOf("### Added"), entry.indexOf("### Changed")), entry.slice(entry.indexOf("### Changed"))];
  const lines = (part: string) => part.split("\n").filter((line) => line.startsWith("- **"));
  const at = (part: string, text: string) => lines(part).findIndex((line) => line.includes(text));
  // Added: the stylesheet without the components, the animations, the tones, the classes, then the linter's rules.
  const order = ["`styles/base.css`", "`animate-fade-in`", "`tone-lychee`", "`badge`", "`link`", "`field`", "`select`", "`checkbox`", "`choice`", "`input-sm`", "`recipe`", "`animation`"].map((text) => at(added, `**${text}`) >= 0 ? at(added, `**${text}`) : at(added, text));
  assert.ok(order.every((index) => index >= 0), `a part is missing from Added: ${order.join(", ")}`);
  assert.deepEqual(order, order.toSorted((a, b) => a - b), "Added is out of order");
  // Every class, tone and animation is named where it was added.
  for (const name of ["badge", "badge-outline", "link", "link-quiet", "field", "field-help", "field-error", "input-sm", "select", "select-sm", "checkbox", "radio", "toggle", "choice"]) assert.ok(added.includes(`\`${name}\``), `Added lacks ${name}`);
  for (const name of ["lychee", "persimmon", "durian", "pandan", "blueberry", "mangosteen", "dragonfruit", "accent", "normal", "warning", "critical"]) assert.ok(added.includes(`\`tone-${name}\``), `Added lacks tone-${name}`);
  for (const name of ["fade", "rise", "drop", "pop"]) assert.ok(added.includes(`\`animate-${name}-in\``), `Added lacks animate-${name}-in`);
  // Changed: where the tokens are, chosen rows, disabled rows, sizes under a finger, the recipes, the names.
  const moved = ["The tokens are in `styles/base.css`", "chosen row", "disabled button", "Under a finger", "recipes", "names are the theme's", "`animate-fade-in` and the other seven"].map((text) => at(changed, text));
  assert.ok(moved.every((index) => index >= 0), `a part is missing from Changed: ${moved.join(", ")}`);
  assert.deepEqual(moved, moved.toSorted((a, b) => a - b), "Changed is out of order");
  // What an app that changes nothing gets: the same look, and a larger stylesheet. It says by how much.
  const lead = entry.slice(0, entry.indexOf("### Added"));
  assert.match(lead, /renders as it did on 0\.7\.0/);
  assert.match(lead, /\d+ KB/, "the entry doesn't say how much larger a stylesheet is");
});

test("the guide's sizes and promises are the ones the stylesheet keeps", () => {
  const body = (title: string): string => sections(guide).find((section) => section.title === title)?.body ?? "";
  // A button is 37px and a small one 30px: 14px and 12px type at 1.5, with 8px and 6px above and below.
  assert.match(body("10.1 Buttons"), /about 37px tall\. `btn-sm` is about 30px\./);
  // With a mouse a choice ends at its words. Under a finger it is the whole row.
  assert.doesNotMatch(body("10.15 Checkbox"), /A press anywhere on the row/);
  assert.match(body("10.15 Checkbox"), /Under a finger/);
  // The theme's script shows a marked box partly chosen. Without it, a script of the app's own does.
  assert.doesNotMatch(body("10.15 Checkbox"), /so the script can find it/);
  assert.match(body("10.15 Checkbox"), /theme's script/);
  // A radio is wrong as a group, and the group is where the mark goes.
  assert.ok(body("10.16 Radio").includes('role="radiogroup"') && body("10.16 Radio").includes('aria-invalid="true"'));
  // An icon in a link takes its own margin.
  assert.ok(body("10.12 Link").includes("`ml-1`") && body("10.12 Link").includes("`mr-1`"));
  // A badge in a row that can be highlighted or chosen.
  assert.match(body("10.11 Badge"), /row/);
  // A choice control has no room of its own under a finger.
  assert.doesNotMatch(body("Under a finger"), /takes room around it as a button does/);
  assert.match(body("Under a finger"), /`choice`/);
  // What an entrance leaves behind, and what moves with an element that moves.
  assert.match(body("Enter and leave"), /fixed/);
});

const bodyOf = (title: string): string => sections(guide).find((section) => section.title === title)?.body ?? "";
const titled = (title: string): RegExp => new RegExp(`^### ${title.replace(".", "\\.")}$`, "m");
const readme = read("README.md");
const entry080 = ((changelog: string) => changelog.slice(changelog.indexOf("## 0.8.0"), changelog.indexOf("## 0.7.0")))(read("CHANGELOG.md"));
const added080 = entry080.slice(entry080.indexOf("### Added"), entry080.indexOf("### Changed"));
const changed080 = entry080.slice(entry080.indexOf("### Changed"));
const readmeClasses = readme.match(/^- \*\*Component classes:\*\* (.*)$/m)?.[1] ?? "";

test("the divided grid closes the component patterns, and what points at it carries its number", () => {
  const titles = [...guide.matchAll(/^### (10\.\d+) (.+)$/gm)].map((match) => [match[1], match[2]]);
  assert.deepEqual(titles.map(([number]) => number), titles.map((_, index) => `10.${index + 1}`), "section 10's numbers skip or repeat");
  const [number, title] = titles.at(-1) ?? [];
  // It is a pattern with no class of its own, so the classes come before it.
  assert.equal(title, "Divided grid");
  assert.ok(guide.includes(`See section ${number}.`), `nothing points at section ${number}`);
});

test("tabs, breadcrumb and disclosure are classes in the guide, after the form controls", () => {
  for (const title of ["10.18 Tabs", "10.19 Breadcrumb", "10.20 Disclosure"]) assert.match(guide, titled(title), title);
  for (const text of ['class="tabs"', 'role="tablist"', 'class="tab"', 'role="tab"', "aria-controls", 'aria-selected="true"', 'tabindex="-1"', 'role="tabpanel"', "hidden", 'aria-current="page"', "`segmented`"]) assert.ok(bodyOf("10.18 Tabs").includes(text), `10.18 lacks ${text}`);
  for (const text of ['class="breadcrumb"', 'aria-label="Breadcrumb"', 'role="list"', 'aria-current="page"', "15rem"]) assert.ok(bodyOf("10.19 Breadcrumb").includes(text), `10.19 lacks ${text}`);
  for (const text of ['class="disclosure"', 'class="disclosure-group"', 'name="', "<details", "<summary>"]) assert.ok(bodyOf("10.20 Disclosure").includes(text), `10.20 lacks ${text}`);
});

test("the guide says what a tab, a disclosure and a breadcrumb do under a finger", () => {
  for (const text of ["`tab`", "`disclosure`", "`breadcrumb`"]) assert.ok(bodyOf("Under a finger").includes(text), `the section lacks ${text}`);
});

test("the readme and the changelog name tabs, breadcrumb and disclosure", () => {
  for (const name of ["tabs", "tab", "breadcrumb", "disclosure"]) assert.ok(readmeClasses.includes(`\`${name}\``), `the readme's classes lack ${name}`);
  const lines = added080.split("\n").filter((line) => line.startsWith("- **"));
  const at = (text: string): number => lines.findIndex((line) => line.startsWith(`- **${text}`));
  // After the form classes and before the linter's rules, in the order they were built.
  const order = ["`input-sm`", "`tabs` and `tab`", "`breadcrumb`", "`disclosure` and `disclosure-group`", "`recipe`"].map(at);
  assert.ok(order.every((index) => index >= 0), `a part is missing from Added: ${order.join(", ")}`);
  assert.deepEqual(order, order.toSorted((a, b) => a - b), "Added is out of order");
  // Each name is the theme's now, which an app with a class of its own by that name must hear.
  const names = changed080.split("\n").find((line) => line.includes("names are the theme's")) ?? "";
  for (const name of ["tabs", "tab", "breadcrumb", "disclosure", "disclosure-group"]) assert.ok(names.includes(`\`${name}\``), `Changed does not say ${name} is the theme's`);
});

test("the table is a class in the guide, and sorting stays the app's", () => {
  assert.match(guide, titled("10.21 Table"));
  const body = bodyOf("10.21 Table");
  for (const text of ['class="table table-hover"', "`table-compact`", '<th scope="col"', 'aria-sort="none"', 'aria-sort="descending"', '<button type="button">', 'aria-selected="true"', "text-right tabular-nums", 'class="overflow-x-auto" role="region"', 'tabindex="0"', "`prose`"]) assert.ok(body.includes(text), `10.21 lacks ${text}`);
  assert.match(body, /Sorting the rows is the app's/);
  // A number stays with its unit, and a box that scrolls needs a tab stop only when nothing in it takes one.
  assert.ok(body.includes("`whitespace-nowrap`"), "10.21 does not say how a number keeps its unit");
  assert.match(body, /needs no `tabindex`/);
  // A div with the name is Tailwind's utility, and draws nothing of the class's.
  assert.match(body, /native `table`/);
});

test("the readme and the changelog name the table", () => {
  assert.ok(readmeClasses.includes("`table`"), "the readme's classes lack table");
  const lines = added080.split("\n").filter((line) => line.startsWith("- **"));
  const at = (text: string): number => lines.findIndex((line) => line.startsWith(`- **${text}`));
  const order = ["`disclosure` and `disclosure-group`", "`table`, `table-hover` and `table-compact`", "`recipe`"].map(at);
  assert.ok(order.every((index) => index >= 0), `a part is missing from Added: ${order.join(", ")}`);
  assert.deepEqual(order, order.toSorted((a, b) => a - b), "Added is out of order");
  const names = changed080.split("\n").find((line) => line.includes("names are the theme's")) ?? "";
  for (const name of ["table", "table-hover", "table-compact"]) assert.ok(names.includes(`\`${name}\``), `Changed does not say ${name} is the theme's`);
  // Tailwind's own `table` utility is the one name an app may already write.
  assert.match(names, /Tailwind/);
});

test("alert, progress and meter, and skeleton are classes in the guide", () => {
  for (const title of ["10.22 Alert", "10.23 Progress and meter", "10.24 Skeleton"]) assert.match(guide, titled(title), title);
  for (const text of ['class="alert tone-critical" role="alert"', 'class="alert-title"', "icon-warning-circle", 'role="status"', "`tone-none`", "`link`"]) assert.ok(bodyOf("10.22 Alert").includes(text), `10.22 lacks ${text}`);
  // An alert says what it is with a word and an icon as well as a color.
  assert.match(bodyOf("10.22 Alert"), /color alone/);
  for (const text of ['<progress id="scan" class="progress" value="40" max="100">', '<label for="scan">', '<meter class="meter"', 'low="700" high="900" optimum="0"', "6px", "`tone-"]) assert.ok(bodyOf("10.23 Progress and meter").includes(text), `10.23 lacks ${text}`);
  // What a meter's color says, its words say too.
  assert.match(bodyOf("10.23 Progress and meter"), /words beside it/);
  for (const text of ['class="skeleton h-3 w-2/3" aria-hidden="true"', 'aria-busy="true"', "Loading"]) assert.ok(bodyOf("10.24 Skeleton").includes(text), `10.24 lacks ${text}`);
  // Motion's own section says what loops, and that it holds still for reduced motion.
  const motion = guide.slice(guide.indexOf("## 7. Motion"), guide.indexOf("## 8. Spacing"));
  assert.ok(motion.includes("`skeleton`") && motion.includes("`progress`"), "section 7 does not name the two loops");
});

test("the readme and the changelog name alert, progress, meter and skeleton", () => {
  for (const name of ["alert", "progress", "meter", "skeleton"]) assert.ok(readmeClasses.includes(`\`${name}\``), `the readme's classes lack ${name}`);
  const lines = added080.split("\n").filter((line) => line.startsWith("- **"));
  const at = (text: string): number => lines.findIndex((line) => line.startsWith(`- **${text}`));
  const order = ["`table`, `table-hover` and `table-compact`", "`alert` and `alert-title`", "`progress` and `meter`", "`skeleton`", "`recipe`"].map(at);
  assert.ok(order.every((index) => index >= 0), `a part is missing from Added: ${order.join(", ")}`);
  assert.deepEqual(order, order.toSorted((a, b) => a - b), "Added is out of order");
  const names = changed080.split("\n").find((line) => line.includes("names are the theme's")) ?? "";
  for (const name of ["alert", "alert-title", "progress", "meter", "skeleton"]) assert.ok(names.includes(`\`${name}\``), `Changed does not say ${name} is the theme's`);
});

test("the sheet is a class in the guide, and the guide says what newer browsers add", () => {
  assert.match(guide, titled("10.25 Sheet"));
  const body = bodyOf("10.25 Sheet");
  for (const text of ['class="sheet"', "<dialog", "showModal()", 'method="dialog"', "`dialog`", "sm:mx-auto sm:max-w-md"]) assert.ok(body.includes(text), `10.25 lacks ${text}`);
  assert.match(body, /never taller than the window/);
  // Where a menu on a native popover opens.
  const menu = bodyOf("10.5 Menu, listbox and command palette");
  for (const text of ["popovertarget=", " popover ", "under the button"]) assert.ok(menu.includes(text), `10.5 lacks ${text}`);
  // The three things that only add polish, each where its class is described.
  assert.match(bodyOf("10.18 Tabs"), /slides/);
  assert.match(bodyOf("10.7 Segmented control"), /slides/);
  assert.match(bodyOf("10.20 Disclosure"), /eases/);
});

test("the readme and the changelog name the sheet and the polish", () => {
  assert.ok(readmeClasses.includes("`sheet`"), "the readme's classes lack sheet");
  const lines = added080.split("\n").filter((line) => line.startsWith("- **"));
  const at = (text: string): number => lines.findIndex((line) => line.startsWith(`- **${text}`));
  const order = ["`skeleton`", "`sheet`", "Marks that slide", "`recipe`"].map(at);
  assert.ok(order.every((index) => index >= 0), `a part is missing from Added: ${order.join(", ")}`);
  assert.deepEqual(order, order.toSorted((a, b) => a - b), "Added is out of order");
  const names = changed080.split("\n").find((line) => line.includes("names are the theme's")) ?? "";
  assert.ok(names.includes("`sheet`"), "Changed does not say sheet is the theme's");
});

test("toast and the command palette are classes in the guide", () => {
  for (const title of ["10.26 Toast", "10.27 Command palette"]) assert.match(guide, titled(title), title);
  const toast = bodyOf("10.26 Toast");
  for (const text of ['class="toaster"', 'aria-label="Notifications"', 'class="toast"', 'class="toast tone-critical" role="alert"', 'role="status"', "`data-leaving`", "floating"]) assert.ok(toast.includes(text), `10.26 lacks ${text}`);
  // What a toast is not for.
  assert.match(toast, /alert/);
  const palette = bodyOf("10.27 Command palette");
  for (const text of ['class="dialog palette"', 'class="palette-field"', 'class="palette-list"', 'class="palette-heading"', 'class="palette-status"', 'class="palette-keys"', 'role="combobox"', 'role="listbox"', 'role="option"', 'aria-selected="true"', 'tabindex="-1"', "`menu-item`"]) assert.ok(palette.includes(text), `10.27 lacks ${text}`);
  // The menu's own section points at it.
  assert.match(bodyOf("10.5 Menu, listbox and command palette"), /section 10\.27/);
});

test("the guide says what the script does for a toast and for a palette", () => {
  const toast = bodyOf("10.26 Toast");
  for (const text of ['import { toast } from "@bruhs/theme/script";', 'toast("Link copied");', 'tone: "tone-critical"', 'icon: "icon-trash"', "`duration: 0`", "`data-dismiss`", "`dismiss()`", "5 seconds", "Three show at once", "inside the dialog"]) assert.ok(toast.includes(text), `10.26 lacks ${text}`);
  // A tone is the class, written whole: the bare name would write no rule.
  assert.doesNotMatch(toast, /tone: "(?!tone-)/);
  const palette = bodyOf("10.27 Command palette");
  for (const text of ["`data-filter`", "`data-keywords`", "`data-keep-open`", '`data-hotkey="k"`', "`bruhs:select`", "Nothing matches"]) assert.ok(palette.includes(text), `10.27 lacks ${text}`);
});

test("the readme and the changelog name the toast and the palette", () => {
  for (const name of ["toast", "palette"]) assert.ok(readmeClasses.includes(`\`${name}\``), `the readme's classes lack ${name}`);
  const lines = added080.split("\n").filter((line) => line.startsWith("- **"));
  const at = (text: string): number => lines.findIndex((line) => line.startsWith(`- **${text}`));
  const order = ["Marks that slide", "`toast` and `toaster`", "`palette`", "`recipe`"].map(at);
  assert.ok(order.every((index) => index >= 0), `a part is missing from Added: ${order.join(", ")}`);
  assert.deepEqual(order, order.toSorted((a, b) => a - b), "Added is out of order");
  const names = changed080.split("\n").find((line) => line.includes("names are the theme's")) ?? "";
  for (const name of ["toast", "toaster", "palette", "palette-field", "palette-list", "palette-heading", "palette-status", "palette-keys"]) assert.ok(names.includes(`\`${name}\``), `Changed does not say ${name} is the theme's`);
});

test("the guide says what the theme's script does to tabs, a menu, a dialog and a marked box, and what is left without it", () => {
  // Each sentence sits with the component it is about. The script has a section of its own as well.
  const tabs = bodyOf("10.18 Tabs");
  for (const text of ["`@bruhs/theme/script`", "Left, Right, Home and End", "`bruhs:select`", "`preventDefault()`"]) assert.ok(tabs.includes(text), `10.18 lacks ${text}`);
  assert.match(tabs, /Without the script, leave `hidden` off/);
  assert.doesNotMatch(tabs, /Choosing a tab takes script\./);
  const menu = bodyOf("10.5 Menu, listbox and command palette");
  for (const text of ["Up, Down, Home and End", "a letter", 'popovertargetaction="hide"', "theme's script"]) assert.ok(menu.includes(text), `10.5 lacks ${text}`);
  // Without it the rows are still reached, and the menu still opens somewhere.
  assert.match(menu, /Without the script, Tab moves through its rows/);
  assert.match(menu, /middle of the window/);
  const dialog = bodyOf("10.4 Dialog");
  assert.ok(dialog.includes('closedby="any"'), "10.4 does not say how a dialog closes on a press outside");
  assert.match(dialog, /theme's script/);
});

/** The rows of the first table under a heading of the guide, without its header: each row's cells, trimmed. */
function tableOf(title: string): string[][] {
  const lines = bodyOf(title).split("\n").filter((line) => line.startsWith("|"));
  return lines.slice(2).map((line) => line.slice(1, -1).split(" | ").map((cell) => cell.trim()));
}

test("the script has a section of its own after the brand assets, and When in doubt still closes the guide", () => {
  const tops = [...guide.matchAll(/^## (\d+)\. (.+)$/gm)].map((match) => `${match[1]}. ${match[2]}`);
  assert.deepEqual(tops.slice(-4), ["19. Dither", "20. Brand assets", "21. The script", "22. When in doubt"]);
  // Its four parts, which are the sections of the site's page.
  const section = guide.slice(guide.indexOf("## 21. The script"), guide.indexOf("## 22. "));
  assert.deepEqual([...section.matchAll(/^### (.+)$/gm)].map((match) => match[1]), ["21.1 What it does", "21.2 How to load it", "21.3 The keys", "21.4 Without it"]);
  // Nothing in the guide or the readme still points at an old number.
  assert.doesNotMatch(guide + readme, /section 2[01]\b(?!\.)/);
});

test("the script's section names everything the script reads and offers, both ways to load it, and its size", () => {
  const section = guide.slice(guide.indexOf("## 21. The script"), guide.indexOf("## 22. "));
  for (const text of ["`leave()`", "`toast()`", "`bruhs:select`", '`data-hotkey="k"`', "[data-filter]", "`data-keywords`", "`data-keep-open`", '[closedby="any"]', "[data-indeterminate]", 'import "@bruhs/theme/script";', '<script type="module" src=', "dist/bruhs.js", "6 KB"]) {
    assert.ok(section.includes(text), `the section lacks ${text}`);
  }
  // What it does, as the design has it: ten rows, each with what it is for.
  const does = tableOf("21.1 What it does");
  assert.equal(does.length, 10, `${does.length} rows`);
  for (const row of does) assert.equal(row.length, 2, row.join(" | "));
  assert.deepEqual(does.map((row) => row[1].match(/`[^`]+`/)?.[0]), ['`[role="tablist"]`', '`[role="menu"]`', "`[popover]`", "`dialog.palette[data-filter]`", "`dialog.palette`", '`dialog.palette[data-hotkey="k"]`', '`dialog[closedby="any"]`', "`input[data-indeterminate]`", "`toast()`", "`leave()`"]);
  // The keys, by what they work in.
  const keys = tableOf("21.3 The keys");
  assert.deepEqual(keys.map((row) => row[0]), ["Tabs", "A menu or a list", "A command palette", "Toasts"]);
  assert.ok(keys[3][1] === "F8", `the toasts' key is written ${keys[3][1]}`);
  for (const text of ["Left", "Right", "Home", "End", "Down", "Up", "a letter", "Enter", "Command K", "Control K"]) assert.ok(keys.flat().join(" ").includes(text), `the keys lack ${text}`);
  // What each piece does without it.
  const without = tableOf("21.4 Without it");
  assert.deepEqual(without.map((row) => row[0]), ["Every class that is not below", "A partly chosen checkbox", "Tabs", "A menu on `[popover]`", "A dialog with `closedby=\"any\"`", "Toast", "Command palette"]);
  // It is honest about a palette: without the script its rows are out of the keyboard's reach as they are written.
  assert.match(without.at(-1)?.[1] ?? "", /tabindex="-1"/);
});

test("the script's section says what it keeps, what it never does, and how it sits beside a framework", () => {
  const section = guide.slice(guide.indexOf("## 21. The script"), guide.indexOf("## 22. "));
  // The two functions, with a tone as its class.
  assert.ok(section.includes('import { leave, toast } from "@bruhs/theme/script";'));
  assert.ok(section.includes('tone: "tone-critical"'));
  assert.doesNotMatch(section, /tone: "(?!tone-)/);
  for (const text of ["on a server", "twice", "framework", "`preventDefault()`", "never"]) assert.ok(section.includes(text), `the section lacks ${text}`);
});

test("the readme and the changelog name the script, and the entry says what a stylesheet now weighs", () => {
  const line = readme.match(/^- \*\*Script:\*\* (.*)$/m)?.[1] ?? "";
  for (const text of ["`@bruhs/theme/script`", "`dist/bruhs.js`", "`toast()`", "`leave()`", "optional"]) assert.ok(line.includes(text), `the readme's line on the script lacks ${text}`);
  // A page on the compiled stylesheet is shown how to load it.
  assert.match(readme, /<script type="module" src="https:\/\/cdn\.jsdelivr\.net\/npm\/@bruhs\/theme\/dist\/bruhs\.js"><\/script>/);
  // Added, in the order it was built: the classes, the script, then the linter's rules.
  const lines = added080.split("\n").filter((entry) => entry.startsWith("- **"));
  const at = (text: string): number => lines.findIndex((entry) => entry.startsWith(`- **${text}`));
  const order = ["`tabs` and `tab`", "`breadcrumb`", "`disclosure`", "`table`", "`alert`", "`progress` and `meter`", "`skeleton`", "`sheet`", "Marks that slide", "`toast` and `toaster`", "`palette`", "`@bruhs/theme/script`", "`recipe`"].map(at);
  assert.ok(order.every((index) => index >= 0), `a part is missing from Added: ${order.join(", ")}`);
  assert.deepEqual(order, order.toSorted((a, b) => a - b), "Added is out of order");
  const script = lines[at("`@bruhs/theme/script`")];
  for (const text of ["`toast()`", "`leave()`", "`bruhs:select`", "`dist/bruhs.js`", "6 KB", "optional"]) assert.ok(script.includes(text), `the script's line lacks ${text}`);
  // What an app that changes nothing gets, measured on Pith's stylesheet: 99,759 bytes before, 134,796 now.
  const lead = entry080.slice(0, entry080.indexOf("### Added"));
  assert.match(lead, /about 35 KB larger, under 5 KB compressed/);
});

test("the guide and the changelog say what a popover that carries the class now does by itself, and the way out", () => {
  // It is a change to what already shipped, so it stands under Changed, with what to write to keep the old way.
  const lines = changed080.split("\n").filter((line) => line.startsWith("- **"));
  const placed = lines.find((line) => line.includes("`[popover]`") && line.includes("opens under"));
  assert.ok(placed, "Changed does not say a popover now opens under its button");
  for (const text of ["`position-area: none`", "corner", "shown by a script"]) assert.ok(placed.includes(text), `the line on popovers lacks ${text}`);
  assert.ok(lines.some((line) => line.includes("slide") && line.includes("`segmented`") && line.includes("`tab`")), "Changed does not say the marks now slide");
  const menu = bodyOf("10.5 Menu, listbox and command palette");
  for (const text of ["`position-area: none`", "shown by a script", "corner of the window"]) assert.ok(menu.includes(text), `10.5 lacks ${text}`);
});

test("the guide says what the script acts on, how to keep it off, what it writes, and how a page with no build calls it", () => {
  const section = guide.slice(guide.indexOf("## 21. The script"), guide.indexOf("## 22. "));
  // It acts on any tab list, menu or list by its role, whoever wrote it. The guide no longer says otherwise.
  assert.doesNotMatch(section, /acts only on markup that asks for it/);
  for (const text of ['`data-bruhs="off"`', "by its role", "another library"]) assert.ok(section.includes(text), `the section lacks ${text}`);
  // Everything it writes into the page.
  for (const text of ["an `id`", "a popover", "inline styles"]) assert.ok(section.includes(text), `the section does not say the script writes ${text}`);
  // There is no global: a page with no build imports the same file.
  assert.ok(section.includes('import { toast } from "https://cdn.jsdelivr.net/npm/@bruhs/theme/dist/bruhs.js";'), "a page with no build is not shown how to call toast()");
});

test("the guide says where a toast goes while a dialog is open, and the key that reaches a toast", () => {
  const toast = bodyOf("10.26 Toast");
  assert.doesNotMatch(toast, /read but not pressed/);
  for (const text of ["inside the dialog", "F8", "comes back"]) assert.ok(toast.includes(text), `10.26 lacks ${text}`);
});

