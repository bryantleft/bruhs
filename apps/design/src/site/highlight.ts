/**
 * Code highlighted at build time. Colors are CSS variables that `highlight.css` sets from roles, so a block follows
 * the theme with no second pass and ships no highlighter to the browser.
 */
import { createCssVariablesTheme, createHighlighter, type Highlighter } from "shiki";

export type Language = "html" | "css" | "tsx" | "swift" | "bash" | "json" | "text";

const theme = createCssVariablesTheme({ name: "bruhs", variablePrefix: "--shiki-", variableDefaults: {}, fontStyle: true });
let ready: Promise<Highlighter> | undefined;

/**
 * The code as a `<pre class="shiki">` with a span per token. It takes no place in the Tab order: `scrollers.ts` gives
 * one to a block that overflows, so a page of short snippets doesn't add a stop for each.
 */
export async function highlight(code: string, lang: Language): Promise<string> {
  ready ??= createHighlighter({ themes: [theme], langs: ["html", "css", "tsx", "swift", "bash", "json"] });
  return (await ready).codeToHtml(code, { lang, theme: "bruhs", tabindex: false });
}
