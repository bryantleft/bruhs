import type { APIRoute } from "astro";
import { markdownOf } from "@/site/guide";
import { changelog, guide } from "@/site/load";
import { type PageEntry, pages } from "@/site/pages";
import { buildLogoCode, LOGO_CODE_PLACEHOLDERS } from "@/utils/logo-code";

export const prerender = true;

/** A page's plain text sits at its address plus `.md`. Overview, which has no name in its address, is `/index.md`. */
const fileOf = (page: PageEntry): string => (page.path === "/" ? "index" : page.path.slice(1));

export function getStaticPaths() {
  return pages.map((page) => ({ params: { page: fileOf(page) }, props: { page } }));
}

const listed = (): string => pages.map((page) => `- [${page.name}](/${fileOf(page)}.md): ${page.line}`).join("\n");

/** What a page with no part of the guide says instead. */
function extraFor(page: PageEntry): string {
  if (page.path === "/") return `${guide.opening.replace(/^# .*\n+/, "")}\n\n## Pages\n\n${listed()}`;
  if (page.path === "/changelog") return changelog.replace(/^# .*\n+/, "");
  if (page.path === "/bruhs") return `The face as a React component with no dependencies. Replace each placeholder with a color.\n\n\`\`\`tsx\n${buildLogoCode(LOGO_CODE_PLACEHOLDERS)}\n\`\`\``;
  if (page.path === "/agents") return `The whole guide is one file at /llms.txt. Each page also has its own plain text:\n\n${listed()}`;
  return "";
}

export const GET: APIRoute = ({ props }) => {
  const page = props.page as PageEntry;
  return new Response(markdownOf(page, guide, extraFor(page)), { headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "public, max-age=300, s-maxage=3600" } });
};
