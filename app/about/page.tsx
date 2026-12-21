import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About this project",
  description: "What Utopia* is, how it's made, and who's behind it.",
};

export default function About() {
  return (
    <main className="about-page">
      <article className="prose">
        <p className="kicker">Behind the scenes</p>
        <h1>About this project</h1>
        <p>
          Utopia* isn&apos;t real. It&apos;s an invented galaxy, the shared setting for a set of AI experiments: shows
          written and performed with AI models, starting with a bounty-of-the-week space western out in the lawless
          core. Nothing has aired yet.
        </p>
        <p>
          The <Link href="/wiki">wiki</Link> is the series bible: the worlds, the tides, the AIs and the people who
          live under their terms. The <Link href="/map">map</Link> is drawn by a program, which scatters the stars,
          names two thousand charted systems and locks them in place so the stories have somewhere fixed to happen.
        </p>
        <p>
          The worlds, people, factions and events here are made up. The ideas, notes and final say come from a human;
          much of the writing, naming and drawing is done with AI.
        </p>
        <p>
          Made by Keith. More of his work, including how these experiments are built, is at{" "}
          <a href="https://keithbsmith.com">keithbsmith.com</a>.
        </p>
      </article>
    </main>
  );
}
