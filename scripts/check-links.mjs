// Lists [[links]] that point at pages that don't exist yet, and pages nothing links to.
// Run with: npm run check
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const dir = path.join(process.cwd(), "content", "wiki");
const pages = fs.readdirSync(dir).filter((f) => f.endsWith(".md")).map((f) => {
  const { data, content } = matter(fs.readFileSync(path.join(dir, f), "utf8"));
  return { slug: f.slice(0, -3), title: String(data.title ?? ""), aliases: data.aliases ?? [], body: content };
});

const index = new Map();
for (const p of pages) for (const k of [p.slug, p.title, ...p.aliases]) index.set(String(k).toLowerCase(), p.slug);

const missing = new Map();
const linkedTo = new Set(["index"]);
for (const p of pages) {
  for (const m of p.body.matchAll(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g)) {
    const target = m[1].trim();
    const slug = index.get(target.toLowerCase());
    if (slug) linkedTo.add(slug);
    else missing.set(target, [...(missing.get(target) ?? []), p.slug]);
  }
}

console.log(`${pages.length} pages.`);
if (missing.size) {
  console.log("\nLinks to pages that don't exist yet:");
  for (const [t, from] of missing) console.log(`  [[${t}]]  from: ${[...new Set(from)].join(", ")}`);
}
const orphans = pages.filter((p) => !linkedTo.has(p.slug)).map((p) => p.slug);
if (orphans.length) console.log(`\nPages nothing links to: ${orphans.join(", ")}`);
