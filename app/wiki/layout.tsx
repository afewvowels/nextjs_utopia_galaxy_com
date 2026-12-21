import Link from "next/link";
import { CATEGORIES, getAllPages, wikiHref } from "@/lib/wiki";

function PageList() {
  const pages = getAllPages();
  return (
    <nav aria-label="Wiki pages">
      {CATEGORIES.map((cat) => {
        const inCat = pages.filter((p) => p.category === cat);
        if (inCat.length === 0) return null;
        return (
          <div key={cat} className="nav-group">
            <h2>{cat}</h2>
            <ul>
              {inCat.map((p) => (
                <li key={p.slug}>
                  <Link href={wikiHref(p.slug)}>{p.title}</Link>
                  {p.status === "draft" && <span className="nav-draft">draft</span>}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

export default function WikiLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      <aside className="sidebar">
        <p className="sidebar-title">
          <Link href="/wiki">Wiki</Link>
        </p>
        <div className="sidebar-wide">
          <PageList />
        </div>
        <details className="sidebar-narrow">
          <summary>All pages</summary>
          <PageList />
        </details>
      </aside>
      <main className="content">
        {children}
        <p className="wiki-note">
          Pages and passages marked <span className="tag tag-draft">Draft</span> are not settled. Nothing here has aired
          yet, so no fact is <span className="tag tag-canon">Canon</span> so far.
        </p>
      </main>
    </div>
  );
}
