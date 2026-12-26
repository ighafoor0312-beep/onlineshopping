import type { Metadata } from "next";
import Link from "next/link";
import { ProductArt } from "@/components/ProductArt";
import { COLLECTIONS, PRODUCTS, inStock } from "@/lib/catalog";

export const metadata: Metadata = { title: "Collections" };

export default function CollectionsPage() {
  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:px-8">
      <p className="text-xs uppercase tracking-[0.2em] text-olive">Collections</p>
      <h1 className="mt-2 font-serif text-5xl">Curated <em>collections</em></h1>
      <div className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {COLLECTIONS.map((c) => {
          const items = PRODUCTS.filter((p) => p.collection === c.id);
          const cover = items.filter(inStock).slice(0, 3);
          return (
            <Link key={c.id} href={`/shop?collection=${c.id}`} className="group">
              <div className={`grid grid-cols-3 gap-2 p-3 ${c.id === "afghan-heritage" ? "bg-heritage" : "bg-sand"}`}>
                {cover.map((p, i) => <ProductArt key={p.id} product={p} size="sm" view={i % 2} className={c.id === "afghan-heritage" ? "!bg-[#D9D0BE]" : ""} />)}
              </div>
              <p className="mt-4 font-display text-lg font-semibold group-hover:underline">{c.title}</p>
              <p className="mt-1 text-sm text-muted">{c.blurb}</p>
              <p className="mt-1 text-xs text-muted">{items.length} {items.length === 1 ? "piece" : "pieces"}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
