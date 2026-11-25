/** The guide's Markdown as HTML, with its code blocks highlighted at build time. */
import { Marked, type Tokens } from "marked";
import { highlight, type Language } from "./highlight.ts";

const KNOWN: Readonly<Record<string, Language>> = { html: "html", css: "css", tsx: "tsx", jsx: "tsx", ts: "tsx", js: "tsx", swift: "swift", bash: "bash", sh: "bash", json: "json" };
type Highlighted = Tokens.Code & { html?: string };

const marked = new Marked({
  gfm: true,
  async: true,
  async walkTokens(token) {
    if (token.type === "code") (token as Highlighted).html = await highlight(token.text, KNOWN[token.lang ?? ""] ?? "text");
  },
  renderer: {
    code(token) {
      return `${(token as Highlighted).html ?? ""}\n`;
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
