"use client";

import Link from "next/link";
import { useState } from "react";
import { formatPrice, inStock, type Product } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { HeartIcon } from "./Icons";
import { ProductArt } from "./ProductArt";

export function ProductCard({ product, reason }: { product: Product; reason?: string }) {
  const { wishlist, toggleWish } = useStore();
  const wished = wishlist.includes(product.id);
  const [pop, setPop] = useState(0);
  const soldOut = !inStock(product);
  return (
    <div className="group relative">
      <Link href={`/product/${product.id}`} className="block">
        <div className="overflow-hidden">
          <ProductArt product={product} className="transition-transform duration-500 group-hover:scale-[1.02]" />
        </div>
        <div className="mt-3 flex items-start justify-between gap-3 text-sm">
          <div>
            <p className="font-medium">{product.title}</p>
            <p className="mt-0.5 text-muted">{product.colour}</p>
          </div>
          <p className="tabular-nums">{formatPrice(product.priceCents)}</p>
        </div>
        {reason ? <p className="mt-1.5 text-xs text-olive">{reason}</p> : null}
      </Link>
      {product.isNew && !soldOut ? <span className="absolute left-3 top-3 bg-surface/90 px-2 py-1 text-[10px] uppercase tracking-[0.16em]">New</span> : null}
      {soldOut ? <span className="absolute left-3 top-3 bg-ink px-2 py-1 text-[10px] uppercase tracking-[0.16em] text-bg">Sold out</span> : null}
      <button
        onClick={() => { toggleWish(product.id); setPop((n) => n + 1); }}
        aria-label={wished ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
        aria-pressed={wished}
        className="absolute right-2.5 top-2.5 rounded-full bg-surface/80 p-2 text-ink backdrop-blur"
      >
        <HeartIcon key={pop} filled={wished} width={16} height={16} className={pop ? "animate-pop" : ""} />
      </button>
    </div>
  );
}
