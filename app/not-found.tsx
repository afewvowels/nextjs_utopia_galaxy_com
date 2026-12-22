import Link from "next/link";

export default function NotFound() {
  return (
    <main className="not-found">
      <article className="article">
        <p className="kicker">Signal lost</p>
        <h1>No such page</h1>
        <p className="summary">LAST CONTACT: unknown. This page may be past the tides, or it was never written.</p>
        <p>
          <Link href="/">Return to the front page</Link> · <Link href="/wiki">Go to the wiki</Link>
        </p>
      </article>
    </main>
  );
}
