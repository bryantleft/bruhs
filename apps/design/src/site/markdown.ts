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

export async function renderMarkdown(markdown: string): Promise<string> {
  return marked.parse(markdown) as Promise<string>;
}
