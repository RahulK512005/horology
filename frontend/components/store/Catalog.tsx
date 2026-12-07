import Link from "next/link";
import { ChevronDown, ChevronRight, House, SlidersHorizontal } from "lucide-react";
import { listProducts } from "@/lib/backend";
import { collections, field, filterWatches, inCollection, type CollectionSlug, type Query } from "@/lib/storefront";
import ProductCard from "./ProductCard";
import SearchBox from "./SearchBox";

type Option = { value: string; label: string };
const simpleOptions = (values: string[]) => [...new Set(values)].sort().map((value) => ({value, label: value}));

function SelectField({ name, label, options, query, defaultLabel = "All" }: {
  name: string; label: string; options: Option[]; query: Query; defaultLabel?: string;
}) {
  return <label>{label}<select name={name} defaultValue={field(query, name)}><option value="">{defaultLabel}</option>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>;
}

export default async function Catalog({ slug, query, search = false }: { slug?: CollectionSlug; query: Query; search?: boolean }) {
  const all = await listProducts();
  const available = slug ? all.filter((watch) => inCollection(watch, slug)) : all;
  const filtered = filterWatches(available, query);
  const term = field(query, "q");
  const title = slug ? collections[slug].title : search ? "Search the collection." : "All watches.";
  const action = slug ? '/collections/' + slug : search ? "/search" : "/shop";
  const categories = [...new Map(available.map((watch) => [watch.category.slug, {value: watch.category.slug, label: watch.category.name}])).values()];
  return <div className={`catalog-page page-width${search ? " search-page" : ""}`}>
    <nav className="shop-crumbs" aria-label="Breadcrumb">
      <Link href="/"><House size={15} aria-hidden />Home</Link><ChevronRight size={14} aria-hidden />
      <span aria-current="page">{slug ? collections[slug].title : search ? "Search" : "Shop"}</span>
    </nav>
    <header className="catalog-heading"><p className="eyebrow"><span /> The watch collection</p><h1>{title}</h1><p>{slug ? collections[slug].description : search ? "Find your watch by name, movement, strap or dial colour." : "Explore the full assortment, from quietly proportioned dress watches to bold mechanical pieces."}</p></header>
    {search && <SearchBox key={term} initial={term} suggestions={all.map((w) => ({name: w.name, slug: w.slug, terms: [w.name, w.brand, w.movement, w.dialColor, w.strapMaterial].join(" ").toLowerCase()}))} />}
    <div className="listing-tools">
      <details className="filter-panel"><summary><span className="filter-trigger"><SlidersHorizontal size={17} aria-hidden />Filter &amp; sort<ChevronDown size={15} className="filter-chevron" aria-hidden /></span>
        <span className="result-count">{filtered.length} {filtered.length === 1 ? "watch" : "watches"}{term && <> matching “{term}”</>}</span>
      </summary>
        <form action={action} key={JSON.stringify(query)} className="filters-form">
          {term && <input type="hidden" name="q" value={term} />}
          <SelectField name="category" label="Category" query={query} options={categories} />
          <SelectField name="brand" label="Brand" query={query} options={simpleOptions(available.map(w => w.brand))} />
          <SelectField name="movement" label="Movement" query={query} options={simpleOptions(available.map(w => w.movement))} />
          <SelectField name="strap" label="Strap material" query={query} options={simpleOptions(available.map(w => w.strapMaterial))} />
          <SelectField name="dial" label="Dial colour" query={query} options={simpleOptions(available.map(w => w.dialColor))} />
          <SelectField name="stock" label="Availability" query={query} options={[{value: "available", label: "In stock"}]} />
          <label>Minimum price (₹)<input type="number" name="min" min="0" defaultValue={field(query, "min")} /></label><label>Maximum price (₹)<input type="number" name="max" min="0" defaultValue={field(query, "max")} /></label>
          <SelectField name="sort" label="Sort by" query={query} defaultLabel="Featured" options={[{value:"price-asc",label:"Price: low to high"},{value:"price-desc",label:"Price: high to low"},{value:"newest",label:"Newest"},{value:"popular",label:"Most reviewed"},{value:"rating",label:"Highest rated"}]} />
          <div className="filter-actions"><button className="button">Apply filters</button><Link className="text-link" href={action}>Reset</Link></div>
        </form>
      </details>
    </div>
    {filtered.length ? <div className="product-grid">{filtered.map((watch) => <ProductCard watch={watch} key={watch.id} />)}</div> : <div className="empty-state"><h2>No watches found.</h2><p>Try a different search or clear the selected filters.</p><Link className="button" href="/shop">View all watches</Link></div>}
  </div>;
}
