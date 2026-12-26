"use client";

import Link from "next/link";
import { PRODUCTS, inStock } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { colourFamilies, isEmpty, summarise } from "@/lib/style-dna";
import { ProductCard } from "./ProductCard";

// Personalised picks from the Style DNA profile (deterministic scoring, real catalogue only).
export function ForYou() {
  const { profile, ready } = useStore();
  if (!ready) return <div className="h-40" />;

  if (isEmpty(profile)) {
    return (
      <div className="flex flex-col items-start justify-between gap-6 border border-line bg-surface p-8 md:flex-row md:items-center md:p-10">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-olive">Style DNA</p>
          <h3 className="mt-2 font-display text-2xl font-semibold">Picks that match your style</h3>
          <p className="mt-2 max-w-md text-sm text-muted">Answer up to five quick questions. Skip any you like; you can always change your answers later.</p>
        </div>
        <Link href="/style-dna" className="rounded-full bg-ink px-6 py-3 text-sm text-bg">Discover my style</Link>
      </div>
    );
  }

  const fam = colourFamilies(profile!);
  const scored = PRODUCTS.filter(inStock)
    .map((p) => {
      let s = 0;
      s += p.styles.filter((x) => profile!.styles.includes(x)).length * 2;
      if (fam.includes(p.family)) s += 1.5;
      if (profile!.fits.includes(p.fit)) s += 1;
      s += p.occasions.filter((o) => profile!.occasions.includes(o)).length;
      return { p, s };
    })
    .sort((a, b) => b.s - a.s)
    .slice(0, 4);
  const sum = summarise(profile!);

  return (
    <div>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-olive">For you</p>
          <h3 className="mt-2 font-display text-2xl font-semibold">Picked for your Style DNA</h3>
          <p className="mt-1 text-sm text-muted">{sum.style} · {sum.palette} palette · {sum.fit}</p>
        </div>
        <Link href="/style-dna" className="shrink-0 text-sm text-muted underline-offset-4 hover:text-ink hover:underline">Edit profile</Link>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
        {scored.map(({ p }) => <ProductCard key={p.id} product={p} />)}
      </div>
    </div>
  );
}
