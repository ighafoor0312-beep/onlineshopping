"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { describeIssue, validateCart, validateLine } from "./cart";
import { getProduct } from "./catalog";
import type { StyleProfile } from "./style-dna";

// Client-side state for the prototype. In production: Carts/CartItems,
// Outfits/OutfitItems, StyleProfiles tables behind the API, per customer.

export interface BagLine { productId: string; size: string; qty: number }
export interface SavedOutfit { id: string; name: string; productIds: string[]; savedAt: number }

interface State {
  bag: BagLine[];
  wishlist: string[];
  outfits: SavedOutfit[];
  profile: StyleProfile | null;
}

interface Store extends State {
  ready: boolean;
  /** Adds after checking stock for that size. Returns a message if less (or nothing) was added. */
  addToBag: (productId: string, size: string, qty?: number) => { added: number; message?: string };
  setQty: (productId: string, size: string, qty: number) => void;
  toggleWish: (productId: string) => void;
  saveOutfit: (name: string, productIds: string[]) => void;
  removeOutfit: (id: string) => void;
  setProfile: (p: StyleProfile | null) => void;
  bagOpen: boolean;
  setBagOpen: (v: boolean) => void;
  bagNotices: string[];
  replaceBag: (lines: BagLine[], notices: string[]) => void;
}

const KEY = "nura:v1";
const empty: State = { bag: [], wishlist: [], outfits: [], profile: null };
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(empty);
  const [ready, setReady] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [bagNotices, setBagNotices] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = { ...empty, ...JSON.parse(raw) } as State;
        // Stored bags can go stale (stock changes, removed products): re-validate on load.
        const checked = validateCart(Array.isArray(saved.bag) ? saved.bag : []);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage
        setState({ ...saved, bag: checked.lines.map(({ productId, size, qty }) => ({ productId, size, qty })) });
        setBagNotices(checked.issues.map(describeIssue));
      }
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(state));
  }, [state, ready]);

  const addToBag = useCallback((productId: string, size: string, qty = 1) => {
    const inBag = state.bag.find((l) => l.productId === productId && l.size === size)?.qty ?? 0;
    const { qty: allowed, issue } = validateLine({ productId, size, qty: inBag + qty });
    const added = Math.max(0, allowed - inBag);
    if (added > 0) {
      setState((s) => {
        const exists = s.bag.some((l) => l.productId === productId && l.size === size);
        const line = { productId, size, qty: allowed };
        return { ...s, bag: exists ? s.bag.map((l) => (l.productId === productId && l.size === size ? line : l)) : [...s.bag, line] };
      });
    }
    if (added >= qty) return { added };
    const title = getProduct(productId)?.title ?? "This item";
    const message =
      issue?.code === "out-of-stock" ? `${title} in size ${size} is sold out.`
      : issue?.code === "unknown-size" || issue?.code === "unknown-product" ? `${title} isn't available in size ${size}.`
      : `You already have all available ${title} in size ${size} in your bag.`;
    return { added, message };
  }, [state.bag]);

  const setQty = useCallback((productId: string, size: string, qty: number) => {
    const allowed = qty <= 0 ? 0 : validateLine({ productId, size, qty }).qty;
    setState((s) => ({
      ...s,
      bag: s.bag
        .map((l) => (l.productId === productId && l.size === size ? { ...l, qty: allowed } : l))
        .filter((l) => l.qty > 0),
    }));
  }, []);

  const replaceBag = useCallback((bag: BagLine[], notices: string[]) => {
    setState((s) => ({ ...s, bag }));
    setBagNotices(notices);
  }, []);

  const toggleWish = useCallback((id: string) => {
    setState((s) => ({ ...s, wishlist: s.wishlist.includes(id) ? s.wishlist.filter((x) => x !== id) : [...s.wishlist, id] }));
  }, []);

  const saveOutfit = useCallback((name: string, productIds: string[]) => {
    setState((s) => {
      const sig = [...productIds].sort().join();
      if (s.outfits.some((o) => [...o.productIds].sort().join() === sig)) return s;
      return { ...s, outfits: [{ id: crypto.randomUUID(), name, productIds, savedAt: Date.now() }, ...s.outfits] };
    });
  }, []);

  const removeOutfit = useCallback((id: string) => setState((s) => ({ ...s, outfits: s.outfits.filter((o) => o.id !== id) })), []);
  const setProfile = useCallback((profile: StyleProfile | null) => setState((s) => ({ ...s, profile })), []);

  const value = useMemo<Store>(
    () => ({ ...state, ready, addToBag, setQty, toggleWish, saveOutfit, removeOutfit, setProfile, bagOpen, setBagOpen, bagNotices, replaceBag }),
    [state, ready, addToBag, setQty, toggleWish, saveOutfit, removeOutfit, setProfile, bagOpen, bagNotices, replaceBag],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}

export const isOutfitSaved = (outfits: SavedOutfit[], ids: string[]) => {
  const sig = [...ids].sort().join();
  return outfits.some((o) => [...o.productIds].sort().join() === sig);
};
