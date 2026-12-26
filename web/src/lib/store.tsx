"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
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
  addToBag: (productId: string, size: string, qty?: number) => void;
  setQty: (productId: string, size: string, qty: number) => void;
  toggleWish: (productId: string) => void;
  saveOutfit: (name: string, productIds: string[]) => void;
  removeOutfit: (id: string) => void;
  setProfile: (p: StyleProfile | null) => void;
  bagOpen: boolean;
  setBagOpen: (v: boolean) => void;
}

const KEY = "nura:v1";
const empty: State = { bag: [], wishlist: [], outfits: [], profile: null };
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(empty);
  const [ready, setReady] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage
      if (raw) setState({ ...empty, ...JSON.parse(raw) });
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(state));
  }, [state, ready]);

  const addToBag = useCallback((productId: string, size: string, qty = 1) => {
    setState((s) => {
      const i = s.bag.findIndex((l) => l.productId === productId && l.size === size);
      const bag = [...s.bag];
      if (i >= 0) bag[i] = { ...bag[i], qty: Math.min(9, bag[i].qty + qty) };
      else bag.push({ productId, size, qty });
      return { ...s, bag };
    });
  }, []);

  const setQty = useCallback((productId: string, size: string, qty: number) => {
    setState((s) => ({
      ...s,
      bag: s.bag
        .map((l) => (l.productId === productId && l.size === size ? { ...l, qty } : l))
        .filter((l) => l.qty > 0),
    }));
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
    () => ({ ...state, ready, addToBag, setQty, toggleWish, saveOutfit, removeOutfit, setProfile, bagOpen, setBagOpen }),
    [state, ready, addToBag, setQty, toggleWish, saveOutfit, removeOutfit, setProfile, bagOpen],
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
