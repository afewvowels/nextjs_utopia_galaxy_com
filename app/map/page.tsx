import type { Metadata } from "next";
import GalaxyMap from "./galaxy-map";

export const metadata: Metadata = {
  title: "Galaxy map",
  description: "Zoom into the Utopia* galaxy: two thousand charted systems, the tides, and the worlds of the stories.",
};

export default function MapPage() {
  return (
    <main className="map-page">
      <header className="map-head">
        <h1>The galaxy</h1>
        <p>
          Every charted system, by sector. The grid squares are 5,000 light-years across: columns A–X west to east,
          rows 1–24 north to south.
        </p>
      </header>
      <GalaxyMap />
    </main>
  );
}
