import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllPages, getPage } from "@/lib/wiki";
import Article from "../article";

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPages()
    .filter((p) => p.slug !== "index")
    .map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = getPage(slug);
  return page ? { title: page.title, description: page.summary } : {};
}

export default async function WikiPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = getPage(slug);
  if (!page || slug === "index") notFound();
  return <Article page={page} />;
}
