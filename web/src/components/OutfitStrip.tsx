import Link from "next/link";
import { formatPrice, getProduct, type Product } from "@/lib/catalog";
import { ProductArt } from "./ProductArt";

/** Flat-lay row of an outfit with its catalogue total. Server-safe. */
export function OutfitStrip({ name, ids, caption }: { name: string; ids: string[]; caption?: string }) {
  const items = ids.map(getProduct).filter((p): p is Product => !!p);
  const total = items.reduce((n, p) => n + p.priceCents, 0);
  return (
    <div className="border border-line bg-surface p-5 md:p-6">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <p className="font-display text-lg font-semibold">{name}</p>
          {caption ? <p className="text-sm text-muted">{caption}</p> : null}
        </div>
        <p className="text-sm tabular-nums">{formatPrice(total)}</p>
      </div>
      <div className="no-scrollbar mt-5 flex gap-3 overflow-x-auto">
        {items.map((p) => (
          <Link key={p.id} href={`/product/${p.id}`} className="w-24 shrink-0 md:w-28">
            <ProductArt product={p} size="sm" />
            <p className="mt-2 truncate text-xs">{p.title}</p>
            <p className="text-xs text-muted">{formatPrice(p.priceCents)}</p>
          </Link>
        ))}
      </div>
      <Link href={`/outfit/${items[0]?.id}?items=${ids.join(",")}`} className="mt-5 inline-block text-sm underline underline-offset-4">
        Open in Outfit Builder
      </Link>
    </div>
  );
}
