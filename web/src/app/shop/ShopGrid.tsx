"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { SearchIcon, SparkIcon } from "@/components/Icons";
import { ProductCard } from "@/components/ProductCard";
import { CATEGORY_LABEL, COLLECTIONS, PRODUCTS, inStock, type Category, type ColourFamily, type Style } from "@/lib/catalog";
import { STYLE_OPTIONS } from "@/lib/style-dna";

const FAMILIES: { id: ColourFamily; label: string; swatch: string }[] = [
  { id: "neutral", label: "Neutrals", swatch: "#CDBB9F" },
  { id: "earthy", label: "Earthy", swatch: "#6F735A" },
  { id: "pastel", label: "Pastels", swatch: "#B9C2A8" },
  { id: "deep", label: "Deep", swatch: "#6B2A31" },
];
const PRICES = [{ id: 5000, label: "Under $50" }, { id: 10000, label: "Under $100" }, { id: 20000, label: "Under $200" }];
const SIZES = ["XS", "S", "M", "L", "XL"];

export function ShopGrid() {
  const params = useSearchParams();
  const router = useRouter();
  const category = params.get("category") as Category | null;
  const collection = params.get("collection");
  const [q, setQ] = useState("");
  const [family, setFamily] = useState<ColourFamily | null>(null);
  const [style, setStyle] = useState<Style | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState<"featured" | "low" | "high">("featured");

  const setParam = (k: string, v: string | null) => {
    const n = new URLSearchParams(params.toString());
    if (v) n.set(k, v); else n.delete(k);
    router.replace(`/shop${n.size ? `?${n}` : ""}`, { scroll: false });
  };

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    const r = PRODUCTS.filter((p) =>
      (!category || p.category === category) &&
      (!collection || p.collection === collection) &&
      (!family || p.family === family) &&
      (!style || p.styles.includes(style)) &&
      (!size || (p.stock[size] ?? 0) > 0) &&
      (!maxPrice || p.priceCents <= maxPrice) &&
      (!inStockOnly || inStock(p)) &&
      (!term || `${p.title} ${p.colour} ${p.material} ${p.category}`.toLowerCase().includes(term)),
    );
    if (sort === "low") r.sort((a, b) => a.priceCents - b.priceCents);
    if (sort === "high") r.sort((a, b) => b.priceCents - a.priceCents);
    return r;
  }, [category, collection, family, style, size, maxPrice, inStockOnly, q, sort]);

  const col = COLLECTIONS.find((c) => c.id === collection);
  const chip = (active: boolean) => `shrink-0 rounded-full border px-3.5 py-1.5 text-xs transition-colors ${active ? "border-ink bg-ink text-bg" : "border-line hover:border-ink/30"}`;
  const clearAll = () => { setFamily(null); setStyle(null); setSize(null); setMaxPrice(null); setInStockOnly(false); setQ(""); router.replace("/shop", { scroll: false }); };

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-olive">{col ? "Collection" : "Shop"}</p>
          <h1 className="mt-2 font-serif text-5xl">{col ? col.title : category ? CATEGORY_LABEL[category] : "All clothing"}</h1>
          {col ? <p className="mt-2 max-w-md text-sm text-muted">{col.blurb}</p> : null}
        </div>
        <label className="flex w-full items-center gap-2 border-b border-line pb-2 md:w-72">
          <SearchIcon width={16} height={16} className="text-muted" />
          <span className="sr-only">Search products</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search linen, trousers, black…" className="w-full bg-transparent text-sm outline-none placeholder:text-muted" />
        </label>
      </div>

      <div className="mt-8 space-y-3">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          <button onClick={() => setParam("category", null)} className={chip(!category)}>All</button>
          {(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => (
            <button key={c} onClick={() => setParam("category", category === c ? null : c)} className={chip(category === c)}>{CATEGORY_LABEL[c]}</button>
          ))}
        </div>
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
          <select value={collection ?? ""} onChange={(e) => setParam("collection", e.target.value || null)} aria-label="Collection" className="shrink-0 rounded-full border border-line bg-transparent px-3 py-1.5 text-xs">
            <option value="">All collections</option>
            {COLLECTIONS.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
          <select value={style ?? ""} onChange={(e) => setStyle((e.target.value || null) as Style | null)} aria-label="Style" className="shrink-0 rounded-full border border-line bg-transparent px-3 py-1.5 text-xs">
            <option value="">Any style</option>
            {STYLE_OPTIONS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
          <span className="mx-1 h-4 w-px shrink-0 bg-line" />
          {FAMILIES.map((f) => (
            <button key={f.id} onClick={() => setFamily(family === f.id ? null : f.id)} className={`${chip(family === f.id)} flex items-center gap-1.5`}>
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: f.swatch }} />{f.label}
            </button>
          ))}
          <span className="mx-1 h-4 w-px shrink-0 bg-line" />
          {SIZES.map((s) => <button key={s} onClick={() => setSize(size === s ? null : s)} className={chip(size === s)}>{s}</button>)}
          <span className="mx-1 h-4 w-px shrink-0 bg-line" />
          {PRICES.map((p) => <button key={p.id} onClick={() => setMaxPrice(maxPrice === p.id ? null : p.id)} className={chip(maxPrice === p.id)}>{p.label}</button>)}
          <button onClick={() => setInStockOnly(!inStockOnly)} className={chip(inStockOnly)}>In stock</button>
        </div>
      </div>

      <div className="mt-8 flex items-center justify-between border-t border-line pt-4 text-xs text-muted">
        <span>{list.length} {list.length === 1 ? "piece" : "pieces"}</span>
        <label className="flex items-center gap-2">Sort
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="bg-transparent text-ink outline-none">
            <option value="featured">Featured</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
        </label>
      </div>

      {list.length ? (
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
          {list.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      ) : (
        <div className="py-24 text-center">
          <p className="font-serif text-3xl italic">Nothing matches those filters.</p>
          <button onClick={clearAll} className="mt-4 text-sm underline underline-offset-4">Clear all filters</button>
        </div>
      )}

      <Link href="/stylist" className="mt-16 flex items-center justify-between gap-4 border border-line bg-surface px-6 py-5 hover:border-ink/30">
        <span className="flex items-center gap-3 text-sm"><SparkIcon width={18} height={18} className="text-olive" /> Not sure what goes together? Let the stylist build the outfit for you.</span>
        <span aria-hidden>→</span>
      </Link>
    </div>
  );
}
