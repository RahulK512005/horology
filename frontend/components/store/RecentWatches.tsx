"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Item = { slug: string; name: string };
const storageKey = "horology:recent-watches:v1";

export default function RecentWatches({ current, available }: { current: Item; available: Item[] }) {
  const [recent, setRecent] = useState<Item[]>([]);
  useEffect(() => {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(storageKey) || "[]");
      const slugs = Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string" && item !== current.slug) : [];
      const lookup = new Map(available.map((item) => [item.slug, item]));
      setRecent(slugs.flatMap((slug) => lookup.get(slug) || []).slice(0, 4));
      localStorage.setItem(storageKey, JSON.stringify([current.slug, ...slugs].slice(0, 6)));
    } catch { setRecent([]); }
  }, [current.slug, available]);
  if (!recent.length) return null;
  return <section className="recent"><h2>Recently viewed</h2><div>{recent.map((item) => <Link key={item.slug} href={'/watches/' + item.slug} className="text-link">{item.name}</Link>)}</div></section>;
}
