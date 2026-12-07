"use client";

import Link from "next/link";
import { useState } from "react";
import { Search } from "lucide-react";

type Suggestion = { name: string; slug: string; terms: string };

export default function SearchBox({ suggestions, initial }: { suggestions: Suggestion[]; initial: string }) {
  const [query, setQuery] = useState(initial);
  const [focused, setFocused] = useState(false);
  const matches = query.trim() ? suggestions.filter((item) => item.terms.includes(query.trim().toLowerCase())).slice(0, 5) : [];
  return <form className="watch-search" action="/search" onBlur={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
  }}>
    <label className="sr-only" htmlFor="catalog-search">Search watches</label>
    <Search className="search-icon" size={21} aria-hidden="true" /><input id="catalog-search" name="q" type="search" placeholder="Search by name, movement or colour" value={query} autoComplete="off" onFocus={() => setFocused(true)} onKeyDown={(e) => { if (e.key === "Escape") setFocused(false); }} onChange={(e) => { setQuery(e.target.value); setFocused(true); }} />
    <button type="submit">Search <span aria-hidden="true">↗</span></button>
    {focused && matches.length > 0 && <ul className="suggestions" aria-label="Suggested watches">{matches.map((item) => <li key={item.slug}><Link href={'/watches/' + item.slug}>{item.name}</Link></li>)}</ul>}
  </form>;
}
