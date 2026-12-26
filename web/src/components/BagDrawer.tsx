"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { describeIssue } from "@/lib/cart";
import { formatPrice, getProduct } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { CloseIcon, MinusIcon, PlusIcon } from "./Icons";
import { ProductArt } from "./ProductArt";

export function BagDrawer() {
  const { bag, bagOpen, setBagOpen, setQty, bagNotices, replaceBag } = useStore();
  const bagRef = useRef(bag);
  useEffect(() => { bagRef.current = bag; }, [bag]);

  // Each time the bag opens, the server re-checks it against the catalogue (stock, sizes, prices).
  useEffect(() => {
    if (!bagOpen || !bagRef.current.length) return;
    const sent = bagRef.current;
    const ctrl = new AbortController();
    fetch("/api/cart/validate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lines: sent }), signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (!res || bagRef.current !== sent) return; // bag changed meanwhile; next open re-checks
        replaceBag(
          res.lines.map((l: { productId: string; size: string; qty: number }) => ({ productId: l.productId, size: l.size, qty: l.qty })),
          res.issues.map(describeIssue),
        );
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [bagOpen, replaceBag]);
  const lines = bag.flatMap((l) => {
    const p = getProduct(l.productId);
    return p ? [{ ...l, p }] : [];
  });
  const subtotal = lines.reduce((n, l) => n + l.p.priceCents * l.qty, 0);

  useEffect(() => {
    if (!bagOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setBagOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [bagOpen, setBagOpen]);

  return (
    <div className={`fixed inset-0 z-50 ${bagOpen ? "" : "pointer-events-none"}`} aria-hidden={!bagOpen}>
      <div onClick={() => setBagOpen(false)} className={`absolute inset-0 bg-black/30 transition-opacity duration-300 ${bagOpen ? "opacity-100" : "opacity-0"}`} />
      <aside
        role="dialog"
        aria-label="Shopping bag"
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-bg shadow-xl transition-transform duration-300 ${bagOpen ? "translate-x-0" : "translate-x-full"}`}
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <h2 className="font-display text-base font-semibold">Your bag</h2>
          <button onClick={() => setBagOpen(false)} aria-label="Close bag" className="p-1 text-muted hover:text-ink"><CloseIcon /></button>
        </div>
        {bagNotices.length ? (
          <ul className="space-y-1 border-b border-line bg-soft px-6 py-3 text-xs text-muted" role="status">
            {bagNotices.map((n) => <li key={n}>{n}</li>)}
          </ul>
        ) : null}
        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <p className="font-serif text-2xl italic">Your bag is empty.</p>
            <p className="text-sm text-muted">Not sure where to start? Ask the stylist to put an outfit together.</p>
            <Link href="/stylist" onClick={() => setBagOpen(false)} className="mt-2 rounded-full bg-ink px-6 py-3 text-sm text-bg">Ask the stylist</Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-6">
              {lines.map((l) => (
                <li key={`${l.productId}-${l.size}`} className="flex gap-4 py-5">
                  <Link href={`/product/${l.p.id}`} onClick={() => setBagOpen(false)} className="w-20 shrink-0"><ProductArt product={l.p} size="sm" /></Link>
                  <div className="flex flex-1 flex-col">
                    <div className="flex justify-between gap-3 text-sm">
                      <p className="font-medium">{l.p.title}</p>
                      <p>{formatPrice(l.p.priceCents * l.qty)}</p>
                    </div>
                    <p className="mt-1 text-xs text-muted">{l.p.colour} · {l.size}</p>
                    <div className="mt-auto flex items-center gap-3">
                      <div className="flex items-center rounded-full border border-line">
                        <button aria-label="Decrease quantity" onClick={() => setQty(l.productId, l.size, l.qty - 1)} className="p-2 text-muted hover:text-ink"><MinusIcon width={14} height={14} /></button>
                        <span className="w-5 text-center text-sm tabular-nums">{l.qty}</span>
                        <button aria-label="Increase quantity" disabled={l.qty >= (l.p.stock[l.size] ?? 0)} onClick={() => setQty(l.productId, l.size, l.qty + 1)} className="p-2 text-muted hover:text-ink disabled:opacity-30"><PlusIcon width={14} height={14} /></button>
                      </div>
                      <button onClick={() => setQty(l.productId, l.size, 0)} className="text-xs text-muted underline-offset-4 hover:underline">Remove</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-line px-6 py-6">
              <div className="flex justify-between text-sm"><span>Subtotal</span><span className="font-medium">{formatPrice(subtotal)}</span></div>
              <p className="mt-1 text-xs text-muted">Shipping and taxes are calculated at checkout.</p>
              <button disabled title="Checkout connects to the payment provider in the next phase" className="mt-5 w-full rounded-full bg-ink py-3.5 text-sm text-bg disabled:opacity-60">
                Checkout (coming next phase)
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
