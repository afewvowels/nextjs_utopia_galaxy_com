import Image from "next/image";
import Link from "next/link";
import galaxy from "@/public/galaxy.jpg";

export default function Home() {
  return (
    <main className="home">
      <section className="hero">
        <div className="hero-text">
          <h1>
            Utopia<span className="asterisk">*</span>
          </h1>
          <p className="hero-tagline">*Terms and conditions apply.</p>
          <p className="hero-lede">
            The galaxy is ancient, and its outer edge is paradise: crowded, calm, and run by vast, patient minds that
            offer every being a perfect life, on the AIs' terms. Its middle is wild. Near the black hole, the tides break
            warp travel, the minds lose their reach, and people, robots and rogue AIs still live, scrap, cheat and die the old way.
          </p>
          <p className="hero-lede">Most stay rimward. Some go coreward. A few get paid to bring them back.</p>
          <p className="hero-links">
            <Link href="/wiki" className="button">
              Read the wiki
            </Link>{" "}
            <Link href="/map" className="button button-quiet">
              See the map
            </Link>
          </p>
        </div>
        <figure className="hero-galaxy">
          <Image src={galaxy} alt="The Utopia* galaxy: a bright central disc ringed by four broad spiral arms" priority placeholder="blur" />
          <figcaption>
            <Link href="/map">Explore the map →</Link>
          </figcaption>
        </figure>
      </section>
    </main>
  );
}
