"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { CheckIcon, HeartIcon, SparkIcon, SwapIcon } from "@/components/Icons";
import { ProductArt } from "@/components/ProductArt";
import { formatPrice, getProduct, slotOf, type Product, type Slot } from "@/lib/catalog";
import { withBasePath } from "@/lib/client-api";
import { alternativesFor, buildOutfits, sanitizeOutfitIds } from "@/lib/outfits";
import { isOutfitSaved, useStore } from "@/lib/store";

const SLOT_ORDER: Slot[] = ["dress", "top", "bottom", "layer", "shoes", "bag", "accessory"];
const SLOT_LABEL: Record<Slot, string> = { top: "Top", bottom: "Bottom", dress: "Dress", layer: "Layer", shoes: "Shoes", bag: "Bag", accessory: "Accessory" };
const APPAREL = ["XS", "S", "M", "L", "XL"];
const SHOES = ["6", "7", "8", "9", "10"];

function initialItems(anchorId: string, itemsParam: string | null): string[] {
  // URL items are untrusted: dedupe, drop unknown/sold-out, one per slot, anchor wins conflicts.
  const fromUrl = sanitizeOutfitIds((itemsParam ?? "").split(",").slice(0, 12), anchorId);
  if (fromUrl.length > 1) return fromUrl;
  const built = buildOutfits({ anchorId }, 1)[0];
  return built ? built.items.map((i) => i.productId) : sanitizeOutfitIds([anchorId]);
}

export function OutfitBuilder({ anchorId }: { anchorId: string }) {
  const params = useSearchParams();
  const { addToBag, setBagOpen, saveOutfit, outfits } = useStore();
  const [ids, setIds] = useState<string[]>(() => initialItems(anchorId, params.get("items")));
  const [selected, setSelected] = useState<Set<string>>(() => new Set(ids));
  const [sizes, setSizes] = useState<Record<string, string>>({});
  const [replacing, setReplacing] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [missing, setMissing] = useState(false);
  const [addNotes, setAddNotes] = useState<string[]>([]);
  const anchor = getProduct(anchorId)!;

  const items = useMemo(
    () => ids.map(getProduct).filter((p): p is Product => !!p).sort((a, b) => SLOT_ORDER.indexOf(slotOf(a)) - SLOT_ORDER.indexOf(slotOf(b))),
    [ids],
  );
  const total = items.reduce((n, p) => n + p.priceCents, 0);
  const chosen = items.filter((p) => selected.has(p.id));
  const chosenTotal = chosen.reduce((n, p) => n + p.priceCents, 0);
  const saved = isOutfitSaved(outfits, ids);
  const usedSlots = new Set(items.map(slotOf));
  const addable = (["layer", "bag", "accessory"] as Slot[]).filter((s) => !usedSlots.has(s));
  const hasCore = usedSlots.has("dress") || (usedSlots.has("top") && usedSlots.has("bottom"));

  const replace = (oldId: string, newId: string) => {
    setIds((xs) => xs.map((x) => (x === oldId ? newId : x)));
    setSelected((s) => { const n = new Set(s); n.delete(oldId); n.add(newId); return n; });
    setReplacing(null);
  };
  const remove = (id: string) => { setIds((xs) => xs.filter((x) => x !== id)); setSelected((s) => { const n = new Set(s); n.delete(id); return n; }); };
  const addSlot = (slot: Slot) => {
    const alt = alternativesFor(ids, slot, {}, 1)[0];
    if (alt) { setIds((xs) => [...xs, alt.id]); setSelected((s) => new Set(s).add(alt.id)); }
  };

  const setAllSizes = (size: string, shoe: boolean) =>
    setSizes((cur) => {
      const next = { ...cur };
      for (const p of items) {
        const isShoe = slotOf(p) === "shoes";
        if (isShoe === shoe && (p.stock[size] ?? 0) > 0) next[p.id] = size;
      }
      return next;
    });

  const sizeFor = (p: Product) => sizes[p.id] ?? (Object.keys(p.stock).length === 1 ? Object.keys(p.stock)[0] : undefined);

  const addSelected = () => {
    const lacking = chosen.filter((p) => !sizeFor(p));
    if (lacking.length) { setMissing(true); return; }
    const notes = chosen.map((p) => addToBag(p.id, sizeFor(p)!).message).filter((m): m is string => !!m);
    setAddNotes(notes);
    if (notes.length < chosen.length) setBagOpen(true);
  };

  const share = async () => {
    const url = `${location.origin}${withBasePath(`/outfit/${anchorId}/`)}?items=${ids.join(",")}`;
    try {
      if (navigator.share) await navigator.share({ title: "An outfit I put together", url });
      else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch {}
  };

  const stylistQ = `Restyle this outfit: ${items.map((p) => p.title).join(", ")}`;

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 md:px-8 md:py-12">
      <nav className="text-xs text-muted" aria-label="Breadcrumb">
        <Link href="/shop" className="hover:text-ink">Shop</Link> <span className="mx-1.5">/</span>
        <Link href={`/product/${anchor.id}`} className="hover:text-ink">{anchor.title}</Link> <span className="mx-1.5">/</span>
        <span className="text-ink">Build an outfit</span>
      </nav>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl md:text-5xl">Build an <em>outfit</em></h1>
          <p className="mt-2 text-sm text-muted">Starting from the {anchor.title.toLowerCase()} in {anchor.colour.toLowerCase()}. Replace anything; only matching, in-stock pieces are shown.</p>
        </div>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        {/* ——— Items */}
        <div className="lg:col-span-7">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-y border-line py-3 text-xs">
            <span className="text-muted">Set your size for every piece:</span>
            <span className="flex gap-1">
              {APPAREL.map((s) => <button key={s} onClick={() => setAllSizes(s, false)} className="min-w-8 rounded-full border border-line px-2 py-1 hover:border-ink">{s}</button>)}
            </span>
            {usedSlots.has("shoes") ? (
              <span className="flex items-center gap-1">
                <span className="mr-1 text-muted">Shoes</span>
                {SHOES.map((s) => <button key={s} onClick={() => setAllSizes(s, true)} className="min-w-8 rounded-full border border-line px-2 py-1 hover:border-ink">{s}</button>)}
              </span>
            ) : null}
          </div>

          <ul className="divide-y divide-line">
            {items.map((p) => {
              const slot = slotOf(p);
              const alts = replacing === p.id ? alternativesFor(ids, slot, {}, 6) : [];
              const size = sizeFor(p);
              const on = selected.has(p.id);
              return (
                <li key={p.id} className="py-5">
                  <div className="flex gap-4">
                    <label className="flex shrink-0 items-start pt-1">
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => setSelected((s) => { const n = new Set(s); if (n.has(p.id)) n.delete(p.id); else n.add(p.id); return n; })}
                        className="h-4 w-4 accent-[var(--ink)]"
                        aria-label={`Include ${p.title} when adding to bag`}
                      />
                    </label>
                    <Link href={`/product/${p.id}`} className="w-24 shrink-0 md:w-28"><ProductArt product={p} size="sm" /></Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[10px] uppercase tracking-[0.16em] text-muted">{SLOT_LABEL[slot]}{p.id === anchorId ? " · Your starting piece" : ""}</p>
                          <Link href={`/product/${p.id}`} className="mt-0.5 block font-medium hover:underline">{p.title}</Link>
                          <p className="text-sm text-muted">{p.colour}</p>
                        </div>
                        <p className="shrink-0 tabular-nums">{formatPrice(p.priceCents)}</p>
                      </div>
                      <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                        {Object.keys(p.stock).length > 1 ? (
                          <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={`Size for ${p.title}`}>
                            {Object.entries(p.stock).map(([s, n]) => (
                              <button
                                key={s}
                                role="radio"
                                aria-checked={size === s}
                                disabled={n === 0}
                                onClick={() => { setSizes((c) => ({ ...c, [p.id]: s })); setMissing(false); }}
                                className={`min-w-8 rounded-full border px-2 py-1 text-xs transition-colors disabled:cursor-not-allowed disabled:text-muted/50 disabled:line-through ${size === s ? "border-ink bg-ink text-bg" : missing && on && !size ? "border-red-400" : "border-line hover:border-ink/40"}`}
                              >
                                {s}
                              </button>
                            ))}
                          </div>
                        ) : <span className="text-xs text-muted">One size</span>}
                        <span className="ml-auto flex gap-3 text-xs">
                          <button onClick={() => setReplacing(replacing === p.id ? null : p.id)} className="inline-flex items-center gap-1 underline-offset-4 hover:underline" aria-expanded={replacing === p.id}>
                            <SwapIcon width={13} height={13} /> Replace
                          </button>
                          {p.id !== anchorId && !(["top", "bottom", "dress"] as Slot[]).includes(slot) ? (
                            <button onClick={() => remove(p.id)} className="text-muted underline-offset-4 hover:text-ink hover:underline">Remove</button>
                          ) : null}
                        </span>
                      </div>
                    </div>
                  </div>
                  {replacing === p.id ? (
                    <div className="animate-rise mt-4 pl-8">
                      {alts.length ? (
                        <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
                          {alts.map((a) => (
                            <button key={a.id} onClick={() => replace(p.id, a.id)} className="w-28 shrink-0 text-left">
                              <ProductArt product={a} size="sm" className="border border-transparent hover:border-ink" />
                              <p className="mt-1.5 truncate text-xs">{a.title}</p>
                              <p className="text-xs text-muted">{a.colour} · {formatPrice(a.priceCents)}</p>
                            </button>
                          ))}
                        </div>
                      ) : <p className="text-sm text-muted">No other in-stock pieces match this outfit right now.</p>}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
          {addable.length && hasCore ? (
            <div className="flex flex-wrap gap-2 border-t border-line pt-5">
              {addable.map((s) => (
                <button key={s} onClick={() => addSlot(s)} className="rounded-full border border-dashed border-taupe px-4 py-2 text-xs hover:border-ink">
                  + Add {s === "accessory" ? "an accessory" : `a ${SLOT_LABEL[s].toLowerCase()}`}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* ——— Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 border border-line bg-surface p-6">
            <div className="grid grid-cols-3 gap-2 bg-sand p-3">
              {items.slice(0, 6).map((p, i) => (
                <ProductArt key={p.id} product={p} size="sm" className={`${i === 0 ? "col-span-2 row-span-2" : ""} bg-surface`} />
              ))}
            </div>
            <ul className="mt-5 space-y-1.5 text-sm">
              {items.map((p) => (
                <li key={p.id} className={`flex justify-between gap-3 ${selected.has(p.id) ? "" : "text-muted line-through"}`}>
                  <span className="truncate">{p.title}</span><span className="tabular-nums">{formatPrice(p.priceCents)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
              <span className="font-display font-semibold">Complete outfit</span>
              <span className="text-xl tabular-nums">{formatPrice(total)} <span className="text-xs text-muted">CAD</span></span>
            </div>
            {chosen.length !== items.length ? (
              <p className="mt-1 text-right text-xs text-muted">Selected: {formatPrice(chosenTotal)} ({chosen.length} of {items.length})</p>
            ) : null}
            {missing ? <p className="mt-3 text-xs text-red-700 dark:text-red-300">Choose a size for each selected piece first.</p> : null}
            {addNotes.map((n) => <p key={n} className="mt-2 text-xs text-muted">{n}</p>)}
            <button onClick={addSelected} disabled={!chosen.length} className="mt-5 w-full rounded-full bg-ink py-3.5 text-sm text-bg disabled:opacity-40">
              Add {chosen.length === items.length ? "outfit" : `${chosen.length} selected`} to bag
            </button>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={() => saveOutfit(`Outfit with ${anchor.title}`, ids)} disabled={saved} className="inline-flex items-center justify-center gap-1.5 rounded-full border border-line py-2.5 text-sm hover:border-ink/30 disabled:text-olive">
                {saved ? <><CheckIcon width={15} height={15} /> Saved</> : <><HeartIcon width={15} height={15} /> Save</>}
              </button>
              <button onClick={share} className="rounded-full border border-line py-2.5 text-sm hover:border-ink/30">{copied ? "Link copied" : "Share"}</button>
            </div>
            <Link href={`/stylist?q=${encodeURIComponent(stylistQ)}`} className="mt-4 flex items-center justify-center gap-1.5 text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
              <SparkIcon width={14} height={14} className="text-olive" /> Ask the stylist to change it
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
