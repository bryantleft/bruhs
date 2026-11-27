/**
 * The markup inside an element, written as the site writes a demo's: what a demo holds, read back so that the code
 * under it can say what is on the screen. Nothing is imported, so a page can load this file by itself.
 *
 * A void element is closed with ` />`. An attribute with nothing in it is written bare. The three signs HTML would
 * read as markup are escaped, and a space that does not break is written as the entity. Text is as it is in the page,
 * white space and all.
 */

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);

const words = (text: string): string => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/ /g, "&nbsp;");
const quoted = (value: string): string => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/ /g, "&nbsp;");

export function readHtml(root: Element | DocumentFragment): string {
  let out = "";
  for (const node of root.childNodes) {
    if (node.nodeType === 3) out += words(node.nodeValue ?? "");
    else if (node.nodeType === 8) out += `<!--${node.nodeValue ?? ""}-->`;
    else if (node.nodeType === 1) {
      const element = node as Element;
      const name = element.localName;
      let attributes = "";
      for (const attribute of element.attributes) attributes += attribute.value === "" ? ` ${attribute.name}` : ` ${attribute.name}="${quoted(attribute.value)}"`;
      // A template keeps what it holds apart from the page.
      const inside = name === "template" ? (element as HTMLTemplateElement).content : element;
      out += VOID.has(name) ? `<${name}${attributes} />` : `<${name}${attributes}>${readHtml(inside)}</${name}>`;
    }
  }
  return out;
}
