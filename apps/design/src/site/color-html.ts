/**
 * A demo's HTML, colored. One pass over the text, with no parser and nothing imported, so the same function runs
 * when the site is built and in the browser, where a demo's code is read back from the demo and colored again. What
 * it writes is what the build's highlighter writes for the same text: the same block, the same variables from
 * `highlight.css`, so a page looks as it did.
 */

const NAME = "--shiki-token-string-expression";
const CONSTANT = "--shiki-token-constant";
const ATTRIBUTE = "--shiki-token-function";
const EQUALS = "--shiki-token-keyword";
const COMMENT = "--shiki-token-comment";
const PLAIN = "--shiki-foreground";

type Token = readonly [color: string, text: string];

/** The code as runs of one color each. A run may hold a line break. */
function tokensOf(code: string): Token[] {
  const out: Token[] = [];
  let at = 0;
  const take = (color: string, pattern: RegExp): boolean => {
    pattern.lastIndex = at;
    const found = pattern.exec(code);
    if (!found || !found[0]) return false;
    out.push([color, found[0]]);
    at += found[0].length;
    return true;
  };
  while (at < code.length) {
    if (take(COMMENT, /<!--[\s\S]*?(?:-->|$)/y)) continue;
    // A tag: its opening sign, its name, then names, signs and values until it closes.
    if (take(PLAIN, /<\/?(?=[A-Za-z])/y)) {
      take(NAME, /[A-Za-z][\w:-]*/y);
      let handler = false;
      while (at < code.length && !take(PLAIN, /\s*\/?>/y)) {
        if (take(EQUALS, /\s*=/y)) {
          // What an `on…` attribute holds is script: the thing it calls on, then the call, as the highlighter has it.
          if (handler && take(NAME, /\s*"/y)) {
            take(CONSTANT, /[A-Za-z_$][\w$]*/y);
            while (at < code.length && !take(NAME, /"/y)) if (!take(ATTRIBUTE, /\.[A-Za-z_$][\w$]*/y)) take(NAME, /[^".]+|\./y);
          } else take(NAME, /\s*(?:"[^"]*"?|'[^']*'?|[^\s"'<>=`]+)/y);
        } else if (take(ATTRIBUTE, /\s*[^\s"'<>/=]+/y)) handler = /^\s*on/i.test(out[out.length - 1][1]);
        else if (!take(PLAIN, /[\s\S]/y)) break;
      }
      continue;
    }
    // Words between tags, and a lone sign that opens no tag.
    if (!take(PLAIN, /[^<]+/y)) take(PLAIN, /</y);
  }
  return out;
}

const escaped = (text: string): string => text.replace(/&/g, "&#x26;").replace(/</g, "&#x3C;");

export function colorHtml(code: string): string {
  // One list of runs to a line, with neighbors of one color joined: a run never crosses a line break. Two names of
  // attributes side by side stay two runs, as the highlighter leaves them. A browser shapes each run by itself, and
  // Monaspace draws a letter by what stands beside it, so one run in place of two moved a letter's edge.
  const lines: Token[][] = [[]];
  for (const [color, text] of tokensOf(code)) {
    for (const [index, part] of text.split("\n").entries()) {
      if (index) lines.push([]);
      if (!part) continue;
      const line = lines[lines.length - 1];
      const last = line[line.length - 1];
      if (last && last[0] === color && color !== ATTRIBUTE) line[line.length - 1] = [color, last[1] + part];
      else line.push([color, part]);
    }
  }
  const drawn = lines.map((line) => `<span class="line">${line.map(([color, text]) => `<span style="color:var(${color})">${escaped(text)}</span>`).join("")}</span>`);
  return `<pre class="shiki bruhs" style="background-color:var(--shiki-background);color:var(--shiki-foreground)"><code>${drawn.join("\n")}</code></pre>`;
}
