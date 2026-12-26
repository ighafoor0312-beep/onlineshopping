"use client";

import { useState } from "react";
import { HeartIcon } from "@/components/Icons";
import { ProductArt } from "@/components/ProductArt";
import { inStock, type Product } from "@/lib/catalog";
import { useStore } from "@/lib/store";

const VIEWS = ["Front", "Flat lay", "Detail"];

export function Gallery({ product }: { product: Product }) {
  const [view, setView] = useState(0);
  return (
    <div className="grid gap-3 md:grid-cols-[72px_1fr]">
      <div className="order-2 flex gap-3 md:order-1 md:flex-col" role="tablist" aria-label="Product views">
        {VIEWS.map((v, i) => (
          <button
            key={v}
            role="tab"
            aria-selected={view === i}
            aria-label={v}
            onClick={() => setView(i)}
            className={`w-16 border transition-colors md:w-full ${view === i ? "border-ink" : "border-transparent opacity-70 hover:opacity-100"}`}
          >
            <ProductArt product={product} view={i} size="sm" />
          </button>
        ))}
      </div>
      <div className="order-1 md:order-2">
        <ProductArt key={view} product={product} view={view} size="lg" className="animate-rise" />
        <p className="mt-2 text-xs text-muted">Illustration placeholder: product photography goes here.</p>
      </div>
    </div>
  );
}

export function BuyBox({ product }: { product: Product }) {
  const { addToBag, setBagOpen, wishlist, toggleWish, bag } = useStore();
  const sizes = Object.entries(product.stock);
  const single = sizes.length === 1;
  const [size, setSize] = useState<string | null>(single ? sizes[0][0] : null);
  const [warn, setWarn] = useState(false);
  const [pop, setPop] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const wished = wishlist.includes(product.id);
  const available = inStock(product);
  const stockLeft = size ? product.stock[size] - (bag.find((l) => l.productId === product.id && l.size === size)?.qty ?? 0) : 0;

  const add = () => {
    if (!size) { setWarn(true); return; }
    const { added, message } = addToBag(product.id, size);
    setNote(message ?? null);
    if (added) setBagOpen(true);
  };

  return (
    <div className="mt-7">
      <div className="flex items-center gap-3 text-sm">
        <span className="h-5 w-5 rounded-full border border-black/10" style={{ background: product.hex }} />
        <span>{product.colour}</span>
      </div>

      {!single ? (
        <fieldset className="mt-6">
          <div className="flex items-baseline justify-between">
            <legend className="text-sm">Size</legend>
            {size && product.stock[size] <= 3 && product.stock[size] > 0 ? <span className="text-xs text-olive">Only {product.stock[size]} left</span> : null}
          </div>
          <div className="mt-3 grid grid-cols-5 gap-2" role="radiogroup">
            {sizes.map(([s, n]) => (
              <button
                key={s}
                role="radio"
                aria-checked={size === s}
                disabled={n === 0}
                onClick={() => { setSize(s); setWarn(false); }}
                className={`border py-2.5 text-sm transition-colors disabled:cursor-not-allowed disabled:text-muted/50 disabled:line-through ${size === s ? "border-ink bg-ink text-bg" : warn ? "border-red-400" : "border-line hover:border-ink/40"}`}
              >
                {s}
              </button>
            ))}
          </div>
          {warn ? <p className="mt-2 text-xs text-red-700 dark:text-red-300">Please choose a size.</p> : null}
        </fieldset>
      ) : null}

      <div className="mt-6 flex gap-2">
        <button
          onClick={add}
          disabled={!available || (!!size && stockLeft <= 0)}
          className="flex-1 rounded-full bg-ink py-3.5 text-sm text-bg transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          {!available ? "Sold out" : size && stockLeft <= 0 ? "All available units are in your bag" : "Add to bag"}
        </button>
        <button
          onClick={() => { toggleWish(product.id); setPop((n) => n + 1); }}
          aria-pressed={wished}
          aria-label={wished ? "Remove from wishlist" : "Save to wishlist"}
          className="grid w-12 place-items-center rounded-full border border-line hover:border-ink/40"
        >
          <HeartIcon key={pop} filled={wished} className={pop ? "animate-pop" : ""} />
        </button>
      </div>
      {note ? <p className="mt-3 text-xs text-muted" role="status">{note}</p> : null}
      {!available ? <p className="mt-3 text-xs text-muted">Save it to your wishlist. We&rsquo;ll show it here again when it&rsquo;s back in stock.</p> : null}
    </div>
  );
}
