"use client";

import Link from "next/link";
import { ProductArt } from "@/components/ProductArt";
import { ProductCard } from "@/components/ProductCard";
import { formatPrice, getProduct, type Product } from "@/lib/catalog";
import { useStore } from "@/lib/store";

export function SavedView() {
  const { outfits, wishlist, removeOutfit, ready } = useStore();
  if (!ready) return <div className="min-h-[60vh]" />;
  const wished = wishlist.map(getProduct).filter((p): p is Product => !!p);

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:px-8">
      <p className="text-xs uppercase tracking-[0.2em] text-olive">Your saved items</p>
      <h1 className="mt-2 font-serif text-5xl">Saved</h1>
      <p className="mt-2 max-w-lg text-sm text-muted">Outfits and pieces you&rsquo;ve saved. A digital wardrobe for clothes you already own is planned; for now, tell the stylist what you own in the chat.</p>

      <section className="mt-12">
        <h2 className="font-display text-xl font-semibold">Outfits <span className="text-muted">({outfits.length})</span></h2>
        {outfits.length ? (
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {outfits.map((o) => {
              const items = o.productIds.map(getProduct).filter((p): p is Product => !!p);
              return (
                <div key={o.id} className="border border-line bg-surface p-5">
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="font-display font-semibold">{o.name}</p>
                    <p className="text-sm tabular-nums">{formatPrice(items.reduce((n, p) => n + p.priceCents, 0))}</p>
                  </div>
                  <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">
                    {items.map((p) => <Link key={p.id} href={`/product/${p.id}`} className="w-20 shrink-0"><ProductArt product={p} size="sm" /></Link>)}
                  </div>
                  <div className="mt-4 flex gap-4 text-sm">
                    <Link href={`/outfit/${o.productIds[0]}?items=${o.productIds.join(",")}`} className="underline underline-offset-4">Open in Outfit Builder</Link>
                    <button onClick={() => removeOutfit(o.id)} className="text-muted hover:text-ink">Remove</button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted">No saved outfits yet. <Link href="/stylist" className="underline underline-offset-4">Ask the stylist</Link> for some.</p>
        )}
      </section>

      <section className="mt-16">
        <h2 className="font-display text-xl font-semibold">Wishlist <span className="text-muted">({wished.length})</span></h2>
        {wished.length ? (
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
            {wished.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted">Tap the heart on any piece to save it here.</p>
        )}
      </section>
    </div>
  );
}
