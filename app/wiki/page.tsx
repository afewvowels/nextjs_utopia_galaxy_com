import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPage } from "@/lib/wiki";
import Article from "./article";

export const metadata: Metadata = { title: "Wiki" };

export default function WikiHome() {
  const page = getPage("index");
  if (!page) notFound();
  return <Article page={page} />;
}
