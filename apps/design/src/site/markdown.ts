/** The guide's Markdown as HTML, with its code blocks highlighted at build time and each one given a button to copy it. */
import { Marked, type Tokens } from "marked";
import { highlight, type Language } from "./highlight.ts";

const KNOWN: Readonly<Record<string, Language>> = { html: "html", css: "css", tsx: "tsx", jsx: "tsx", ts: "tsx", js: "tsx", swift: "swift", bash: "bash", sh: "bash", json: "json" };
/** What a block of code is, as the small label over it says. */
const LABELS: Readonly<Record<Language, string>> = { html: "HTML", css: "CSS", tsx: "Script", swift: "Swift", bash: "Shell", json: "JSON", text: "Code" };
type Highlighted = Tokens.Code & { html?: string };
const languageOf = (token: { lang?: string }): Language => KNOWN[token.lang ?? ""] ?? "text";

const attribute = (value: string): string => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

/**
 * A code block as `Snippet.astro` draws one: what it is, a button that copies it as it is written, and the code. Its
 * frame is the theme's `code-block`, which long text leaves alone, so the code inside takes no second frame, and it
 * keeps the size long text sets code in. The code scrolls sideways in a box of its own, under the button.
 */
function snippet(html: string, code: string, lang: Language): string {
  return `<div data-snippet class="code-block overflow-hidden p-0">
<div class="flex items-center justify-between py-1 pr-2 pl-4">
<span class="text-eyebrow text-fg-tertiary">${LABELS[lang]}</span>
<button type="button" data-copy-text="${attribute(code)}" data-needs-script class="group/copy btn btn-ghost btn-sm">
<span class="icon-copy group-data-copied/copy:hidden"></span>
<span class="icon-check hidden group-data-copied/copy:block"></span>
<span class="group-data-copied/copy:hidden">Copy</span>
<span class="hidden group-data-copied/copy:inline">Copied</span>
</button>
</div>
<div data-scroll class="overflow-x-auto px-4 pb-4 text-(length:--prose-code) leading-[1.6]">${html}</div>
</div>
`;
}

const marked = new Marked({
  gfm: true,
  async: true,
  async walkTokens(token) {
    if (token.type !== "code") return;
    const code = token as Highlighted;
    code.html = await highlight(code.text, languageOf(code));
  },
  renderer: {
    code(token) {
      return snippet((token as Highlighted).html ?? "", token.text, languageOf(token));
    },
  },
});

/**
 * A table sits in a box that scrolls sideways, so a wide one doesn't widen the page. The table stays a table: one
 * made to scroll by itself is no longer a table to some browsers. The box's name is what `scrollers.ts` gives it
 * when it overflows and takes focus. Code in the Markdown is escaped by then, so only real tables match.
 */
const boxed = (html: string): string => html.replaceAll("<table>", '<div data-scroll="Table"><table>').replaceAll("</table>", "</table></div>");

export async function renderMarkdown(markdown: string): Promise<string> {
  return boxed((await marked.parse(markdown)) as string);
}
