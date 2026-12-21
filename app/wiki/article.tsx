import Link from "next/link";
import { backlinks, renderPage, TAGS, wikiHref, type Page } from "@/lib/wiki";

export default function Article({ page }: { page: Page }) {
  const { html, headings } = renderPage(page);
  const links = backlinks(page.slug);
  return (
    <article className="article">
      <p className="kicker">
        {page.category}
        <span className={`tag tag-${page.status}`}>{TAGS[page.status]}</span>
      </p>
      <h1>
        {page.title.endsWith("*") ? (
          <>
            {page.title.slice(0, -1)}
            <span className="asterisk">*</span>
          </>
        ) : (
          page.title
        )}
      </h1>
      {page.summary && <p className="summary">{page.summary}</p>}

      {headings.length >= 3 && (
        <nav className="toc" aria-label="On this page">
          <h2>On this page</h2>
          <ol>
            {headings.map((h) => (
              <li key={h.id}>
                <a href={`#${h.id}`}>{h.text}</a>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />

      <footer className="article-footer">
        <dl>
          <dt>First appearance</dt>
          <dd>{page.firstAppearance ?? "Not yet on screen"}</dd>
          {page.updated && (
            <>
              <dt>Last updated</dt>
              <dd>{page.updated}</dd>
            </>
          )}
        </dl>
        {links.length > 0 && (
          <div className="backlinks">
            <h2>What links here</h2>
            <ul>
              {links.map((p) => (
                <li key={p.slug}>
                  <Link href={wikiHref(p.slug)}>{p.title}</Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </footer>
    </article>
  );
}
