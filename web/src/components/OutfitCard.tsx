"use client";

import Link from "next/link";
import { useState } from "react";
import { formatPrice, getProduct, type Slot } from "@/lib/catalog";
import { alternativesFor } from "@/lib/outfits";
import { isOutfitSaved, useStore } from "@/lib/store";
import type { StylistOutfit } from "@/lib/stylist";
import { CheckIcon, CloseIcon, HeartIcon, SwapIcon } from "./Icons";
import { ProductArt } from "./ProductArt";

const SLOT_LABEL: Record<Slot, string> = { top: "Top", bottom: "Bottom", dress: "Dress", layer: "Layer", shoes: "Shoes", bag: "Bag", accessory: "Accessory" };

export function OutfitCard({ outfit, onChange, index }: { outfit: StylistOutfit; onChange: (o: StylistOutfit) => void; index: number }) {
  const { outfits: saved, saveOutfit } = useStore();
  const [swapping, setSwapping] = useState<string | null>(null);
  const ids = outfit.items.map((i) => i.productId);
  const isSaved = isOutfitSaved(saved, ids);

  const replace = (oldId: string, newId: string) => {
    const p = getProduct(newId)!;
    const items = outfit.items.map((it) =>
      it.productId === oldId ? { productId: p.id, title: p.title, colour: p.colour, priceCents: p.priceCents, slot: it.slot, reason: "Your pick: works with the rest of the outfit" } : it,
    );
    // Total always recomputed from catalogue prices.
    onChange({ ...outfit, items, totalCents: items.reduce((n, it) => n + getProduct(it.productId)!.priceCents, 0) });
    setSwapping(null);
  };

  const swapItem = outfit.items.find((i) => i.productId === swapping);
  const alts = swapItem ? alternativesFor(ids, swapItem.slot, {}, 5) : [];

  return (
    <article className="animate-rise border border-line bg-surface" style={{ animationDelay: `${index * 80}ms` }}>
      <header className="flex items-baseline justify-between gap-4 px-5 pt-5">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">Outfit {index + 1}</p>
          <h3 className="mt-0.5 font-display text-lg font-semibold">{outfit.name}</h3>
        </div>
        <div className="text-right">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">Complete outfit</p>
          <p className="mt-0.5 text-lg tabular-nums">{formatPrice(outfit.totalCents)} <span className="text-xs text-muted">CAD</span></p>
        </div>
      </header>

      <ul className="no-scrollbar mt-4 flex gap-3 overflow-x-auto px-5 pb-1 md:grid md:grid-cols-5 md:overflow-visible">
        {outfit.owned ? (
          <li className="w-36 shrink-0 md:w-auto">
            <div className="grid aspect-[4/5] place-items-center border border-dashed border-taupe bg-bg p-3 text-center">
              <span>
                <span className="block text-[10px] uppercase tracking-[0.16em] text-olive">From your wardrobe</span>
                <span className="mt-2 block text-sm">{outfit.owned.label}</span>
              </span>
            </div>
            <p className="mt-2 text-xs text-muted">Already yours</p>
          </li>
        ) : null}
        {outfit.items.map((it) => {
          const p = getProduct(it.productId)!;
          return (
            <li key={it.productId} className="group relative w-36 shrink-0 md:w-auto">
              <Link href={`/product/${p.id}`} className="block">
                <ProductArt product={p} size="sm" />
              </Link>
              <button
                onClick={() => setSwapping(swapping === it.productId ? null : it.productId)}
                aria-label={`Replace ${p.title}`}
                aria-expanded={swapping === it.productId}
                className={`absolute right-2 top-2 rounded-full p-1.5 backdrop-blur transition-colors ${swapping === it.productId ? "bg-ink text-bg" : "bg-surface/85 text-ink hover:bg-surface"}`}
              >
                <SwapIcon width={14} height={14} />
              </button>
              <p className="mt-2 text-[10px] uppercase tracking-[0.14em] text-muted">{SLOT_LABEL[it.slot]}</p>
              <Link href={`/product/${p.id}`} className="block truncate text-sm hover:underline">{p.title}</Link>
              <p className="text-xs text-muted">{p.colour} · {formatPrice(p.priceCents)}</p>
              <p className="mt-1.5 text-xs leading-snug text-olive">{it.reason}</p>
            </li>
          );
        })}
      </ul>

      {swapItem ? (
        <div className="animate-rise mx-5 mt-4 border-t border-line pt-4">
          <div className="flex items-center justify-between">
            <p className="text-sm">Replace the <span className="font-medium">{swapItem.title}</span></p>
            <button onClick={() => setSwapping(null)} aria-label="Close" className="text-muted hover:text-ink"><CloseIcon width={16} height={16} /></button>
          </div>
          {alts.length ? (
            <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto pb-1">
              {alts.map((a) => (
                <button key={a.id} onClick={() => replace(swapItem.productId, a.id)} className="w-28 shrink-0 text-left">
                  <ProductArt product={a} size="sm" className="border border-transparent transition-colors hover:border-ink" />
                  <p className="mt-1.5 truncate text-xs">{a.title}</p>
                  <p className="text-xs text-muted">{formatPrice(a.priceCents)} <span className={a.priceCents < swapItem.priceCents ? "text-olive" : ""}>({a.priceCents >= swapItem.priceCents ? "+" : "−"}{formatPrice(Math.abs(a.priceCents - swapItem.priceCents))})</span></p>
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted">No other in-stock pieces match this outfit right now.</p>
          )}
        </div>
      ) : null}

      <footer className="mt-5 flex flex-wrap items-center gap-2 border-t border-line px-5 py-4">
        <Link href={`/outfit/${ids[0]}?items=${ids.join(",")}`} className="rounded-full bg-ink px-5 py-2.5 text-sm text-bg">Choose sizes &amp; add to bag</Link>
        <button
          onClick={() => saveOutfit(outfit.name, ids)}
          disabled={isSaved}
          className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2.5 text-sm transition-colors hover:border-ink/30 disabled:text-olive"
        >
          {isSaved ? <><CheckIcon width={15} height={15} /> Saved</> : <><HeartIcon width={15} height={15} /> Save outfit</>}
        </button>
      </footer>
    </article>
  );
}
