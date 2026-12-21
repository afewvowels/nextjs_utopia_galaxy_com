// The wiki's content layer: every page is a Markdown file in content/, named by its slug.
// Frontmatter holds the structured data; the body is Markdown with two extras:
//   [[Page title]] or [[slug|link text]]  -> a link to another wiki page (a red link if it doesn't exist yet)
//   {{draft}} {{canon}} {{rumor}} {{retconned}} {{setting}} -> an inline tag badge
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";

const CONTENT_DIR = path.join(process.cwd(), "content", "wiki");

export type Status = "setting" | "draft" | "canon";

export type PageMeta = {
  slug: string;
  title: string;
  category: string;
  status: Status;
  summary: string;
  aliases: string[];
  order: number;
  firstAppearance: string | null;
  updated: string | null;
};

export type Page = PageMeta & { body: string };

// Sidebar order of the categories.
export const CATEGORIES = [
  "Start here",
  "The galaxy",
  "The AIs",
  "Beings",
  "The frontier",
  "Reference",
  "Shows",
];

function toStatus(value: unknown): Status {
  return value === "draft" || value === "canon" ? value : "setting";
}

function readPage(file: string): Page {
  const slug = file.replace(/\.md$/, "");
  const raw = fs.readFileSync(path.join(CONTENT_DIR, file), "utf8");
  const { data, content } = matter(raw);
  return {
    slug,
    title: String(data.title ?? slug),
    category: String(data.category ?? "Reference"),
    status: toStatus(data.status),
    summary: String(data.summary ?? ""),
    aliases: Array.isArray(data.aliases) ? data.aliases.map(String) : [],
    order: typeof data.order === "number" ? data.order : 100,
    firstAppearance: data.first_appearance ? String(data.first_appearance) : null,
    updated: data.updated ? String(data.updated) : null,
    body: content,
  };
}

let cache: Page[] | null = null;

export function getAllPages(): Page[] {
  if (cache) return cache;
  cache = fs
    .readdirSync(CONTENT_DIR)
    .filter((f) => f.endsWith(".md"))
    .map(readPage)
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
  return cache;
}

export function getPage(slug: string): Page | undefined {
  return getAllPages().find((p) => p.slug === slug);
}

// Lowercased titles, aliases and slugs -> slug, for resolving [[links]].
function linkIndex(): Map<string, string> {
  const index = new Map<string, string>();
  for (const p of getAllPages()) {
    index.set(p.slug.toLowerCase(), p.slug);
    index.set(p.title.toLowerCase(), p.slug);
    for (const a of p.aliases) index.set(a.toLowerCase(), p.slug);
  }
  return index;
}

// Where a wiki page lives on the site: the wiki is a section at /wiki.
export function wikiHref(slug: string): string {
  return slug === "index" ? "/wiki" : `/wiki/${slug}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}

export const TAGS: Record<string, string> = {
  setting: "Setting",
  draft: "Draft",
  canon: "Canon",
  rumor: "Rumor",
  retconned: "Retconned",
};

// Turns wiki syntax into HTML before Markdown runs. Code spans are left alone.
function preprocess(body: string, missing: Set<string>): string {
  const index = linkIndex();
  return body
    .split(/(`[^`]*`)/)
    .map((chunk) => {
      if (chunk.startsWith("`")) return chunk;
      return chunk
        .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_m, target: string, label?: string) => {
          const text = escapeHtml((label ?? target).trim());
          const slug = index.get(target.trim().toLowerCase());
          if (slug) return `<a class="wikilink" href="${wikiHref(slug)}">${text}</a>`;
          missing.add(target.trim());
          return `<span class="wikilink missing" title="No page yet">${text}</span>`;
        })
        .replace(/\{\{(\w+)\}\}/g, (m, tag: string) => {
          const label = TAGS[tag.toLowerCase()];
          return label ? `<span class="tag tag-${tag.toLowerCase()}">${label}</span>` : m;
        });
    })
    .join("");
}

export type Rendered = { html: string; headings: { id: string; text: string }[]; missing: string[] };

export function renderPage(page: Page): Rendered {
  const missing = new Set<string>();
  const headings: { id: string; text: string }[] = [];
  const renderer = new marked.Renderer();
  renderer.heading = function ({ tokens, depth }) {
    const inner = this.parser.parseInline(tokens);
    const plain = inner.replace(/<[^>]+>/g, "");
    const id = slugify(plain);
    if (depth === 2) headings.push({ id, text: plain });
    return `<h${depth} id="${id}">${inner}</h${depth}>\n`;
  };
  renderer.table = function (token) {
    // Wrap tables so wide ones scroll on small screens.
    const html = marked.Renderer.prototype.table.call(this, token);
    return `<div class="table-wrap">${html}</div>`;
  };
  const html = marked.parse(preprocess(page.body, missing), { renderer, gfm: true, async: false }) as string;
  return { html, headings, missing: [...missing] };
}

// Pages that link to this one (for "What links here").
export function backlinks(slug: string): PageMeta[] {
  const index = linkIndex();
  return getAllPages().filter((p) => {
    if (p.slug === slug) return false;
    for (const m of p.body.matchAll(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g)) {
      if (index.get(m[1].trim().toLowerCase()) === slug) return true;
    }
    return false;
  });
}
