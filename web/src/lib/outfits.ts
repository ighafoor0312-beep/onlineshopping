import {
  PRODUCTS, getProduct, inStock, slotOf,
  type ColourFamily, type Fit, type Occasion, type Product, type Slot, type Style,
} from "./catalog";

export type Weather = "cold" | "mild" | "warm";

/** An item the customer already owns (digital wardrobe / "I already have…"). Never priced. */
export interface OwnedItem {
  label: string;
  slot: Slot;
  family: ColourFamily;
}

export interface OutfitRequest {
  occasion?: Occasion;
  styles?: Style[];
  colours?: ColourFamily[];
  fits?: Fit[];
  budgetCents?: number;
  weather?: Weather;
  formality?: number; // -1 more casual, 0 neutral, +1 dressier
  anchorId?: string; // product that must be in the outfit
  owned?: OwnedItem;
  avoidIds?: string[]; // items shown before ("show another")
  avoidFamilies?: ColourFamily[]; // "use different colours"
  size?: string;
  pieceCapCents?: number; // from Style DNA budget band; soft preference
}

export interface OutfitItem {
  productId: string;
  slot: Slot;
  reason: string;
}

export interface Outfit {
  name: string;
  essentials?: boolean;
  items: OutfitItem[];
  owned?: OwnedItem;
  score: number;
}

// Which colour families sit well together. Neutrals go with everything; only
// one accent family (earthy, pastel or deep) per outfit.
const ACCENTS: ColourFamily[] = ["earthy", "pastel", "deep"];
export function paletteWorks(families: ColourFamily[]) {
  const accents = new Set(families.filter((f) => ACCENTS.includes(f)));
  return accents.size <= 1;
}

const CASUAL: Style[] = ["casual", "streetwear"];
const DRESSY: Style[] = ["elegant", "smart-casual"];

const available = (p: Product, size?: string) =>
  size && p.stock[size] !== undefined ? p.stock[size] > 0 : inStock(p);

function itemScore(p: Product, req: OutfitRequest) {
  let s = 0;
  if (req.occasion) s += p.occasions.includes(req.occasion) ? 4 : -3;
  for (const st of req.styles ?? []) if (p.styles.includes(st)) s += 1.5;
  if (req.colours?.length) s += req.colours.includes(p.family) ? 1.5 : p.family === "neutral" ? 0.5 : -1;
  if (req.fits?.length && req.fits.includes(p.fit)) s += 1;
  if (req.formality) {
    const casual = p.styles.some((x) => CASUAL.includes(x));
    const dressy = p.styles.some((x) => DRESSY.includes(x));
    s += req.formality < 0 ? (casual ? 2 : dressy ? -1.5 : 0) : dressy ? 2 : casual ? -1.5 : 0;
  }
  if (req.pieceCapCents && p.priceCents > req.pieceCapCents) s -= 2;
  if (req.avoidIds?.includes(p.id)) s -= 3.5;
  if (req.avoidFamilies?.includes(p.family) && p.family !== "neutral") s -= 4;
  if (req.weather === "warm" && p.warmth === 2) s -= 4;
  if (req.weather === "cold" && p.warmth > 0) s += 1;
  if (p.collection === "afghan-heritage" && req.occasion !== "special" && req.occasion !== "dinner") s -= 2;
  return s;
}

// Template = which slots an outfit fills.
// "Essentials" drops the layer and bag, used when a tight budget rules out a full outfit.
function templates(req: OutfitRequest, forced: (Slot | undefined)[], essentials: boolean): Slot[][] {
  const withLayer = forced.includes("layer") || (!essentials && req.weather !== "warm");
  const withBag = forced.includes("bag") || !essentials;
  return [["top", "bottom"], ["dress"]].map((core) => [
    ...(core as Slot[]),
    ...(withLayer ? (["layer"] as Slot[]) : []),
    "shoes",
    ...(withBag ? (["bag"] as Slot[]) : []),
  ]);
}

interface Candidate { p: Product; score: number }

function candidatesBySlot(req: OutfitRequest) {
  const map = new Map<Slot, Candidate[]>();
  for (const p of PRODUCTS) {
    if (!available(p, slotOf(p) === "bag" ? undefined : req.size)) continue;
    const slot = slotOf(p);
    const list = map.get(slot) ?? [];
    list.push({ p, score: itemScore(p, req) });
    map.set(slot, list);
  }
  for (const list of map.values()) list.sort((a, b) => b.score - a.score);
  return map;
}

const OCC_REASON: Record<Occasion, string> = {
  university: "easy for a full day on campus", office: "polished enough for the office",
  weekend: "relaxed for the weekend", travel: "comfortable for travel", dinner: "works for an evening out",
  special: "right for a special occasion", everyday: "an everyday staple",
};

// One short, specific reason per piece, varied by the role it plays in the outfit.
function describe(p: Product, slot: Slot, req: OutfitRequest, families: ColourFamily[]): string {
  if (req.anchorId === p.id) return "The piece you started with";
  const accent = families.some((f) => f !== "neutral");
  const colour = p.colour.toLowerCase();
  const fitLiked = req.fits?.includes(p.fit);
  let s: string;
  switch (slot) {
    case "top":
    case "dress":
      s = req.occasion && p.occasions.includes(req.occasion) ? OCC_REASON[req.occasion] : `A ${p.fit} ${p.category === "dresses" ? "dress" : "top"} that anchors the look`;
      if (fitLiked) s += `, in the ${p.fit} fit you like`;
      break;
    case "bottom":
      s = p.family === "neutral" ? `A ${colour} base that goes with the top` : `${p.colour} adds a quiet accent`;
      if (fitLiked) s += `; ${p.fit} through the leg`;
      break;
    case "layer":
      s = req.weather === "cold" && p.warmth > 0 ? `Adds warmth for the cold` : p.warmth === 2 ? "A warm outer layer" : "An easy layer to take on and off";
      s += p.family === "neutral" ? `, ${colour} keeps it calm` : `, ${colour} ties the colours together`;
      break;
    case "shoes":
      s = p.silhouette === "sneaker" ? "Comfortable for walking all day"
        : p.silhouette === "boot" ? (req.weather === "cold" ? "Grip sole for winter streets" : "Grounds the outfit")
        : p.silhouette === "loafer" ? "Smarter than sneakers, just as easy"
        : "Light and open for warm days";
      break;
    case "bag":
      s = p.silhouette === "tote" ? "Room for a laptop and a water bottle" : "Fits the essentials without bulk";
      if (accent && p.family === "neutral") s += `; ${colour} balances the colour`;
      break;
    default:
      s = `${p.colour} finishes the look`;
  }
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const OCC_NOUN: Record<Occasion, string> = {
  university: "Campus", office: "Office", weekend: "Weekend", travel: "Travel", dinner: "Evening", special: "Occasion", everyday: "Everyday",
};
const FAMILY_MOOD: Record<ColourFamily, string> = { neutral: "Tonal", earthy: "Earthy", pastel: "Soft", deep: "Rich" };

function nameFor(items: Product[], req: OutfitRequest, taken: Set<string>) {
  const core = items.filter((p) => ["top", "bottom", "dress"].includes(slotOf(p)));
  const accent = core.find((p) => p.family !== "neutral");
  const moods = [
    req.formality && req.formality > 0 ? "Polished" : req.formality && req.formality < 0 ? "Easy" : FAMILY_MOOD[accent?.family ?? "neutral"],
    core.some((p) => p.category === "jeans") ? "Denim" : core.some((p) => p.category === "dresses") ? "One-Piece" : "Minimal",
    items.some((p) => slotOf(p) === "layer") ? "Layered" : "Light",
    "Relaxed", "Classic",
  ];
  const noun = OCC_NOUN[req.occasion ?? "everyday"];
  const name = moods.map((m) => `${m} ${noun}`).find((n) => !taken.has(n)) ?? `${moods[0]} ${noun} ${taken.size + 1}`;
  taken.add(name);
  return name;
}

const priceOf = (ps: Product[]) => ps.reduce((a, p) => a + p.priceCents, 0);

/**
 * Generate up to `count` distinct outfits. Brute-forces combinations over the
 * top candidates per slot; small catalogue, so this is fast and deterministic.
 */
export function buildOutfits(req: OutfitRequest, count = 3): Outfit[] {
  const bySlot = candidatesBySlot(req);
  const anchor = req.anchorId ? getProduct(req.anchorId) : undefined;
  const anchorSlot = anchor ? slotOf(anchor) : undefined;
  const ownedSlot = req.owned?.slot;
  const combos: { items: Product[]; score: number }[] = [];
  let essentials = false;

  const search = () => { for (const tpl of templates(req, [anchorSlot, ownedSlot], essentials)) {
    if (anchorSlot && anchorSlot !== "accessory" && !tpl.includes(anchorSlot)) continue;
    if (ownedSlot && ownedSlot !== "accessory" && !tpl.includes(ownedSlot)) continue;
    const pools = tpl.map((slot) => {
      if (anchor && slot === anchorSlot) return [{ p: anchor, score: 4 }];
      if (slot === ownedSlot) return [null];
      return (bySlot.get(slot) ?? []).slice(0, 7);
    });
    const walk = (i: number, acc: Product[], sc: number) => {
      if (i === pools.length) {
        const families = [...acc.map((p) => p.family), ...(req.owned ? [req.owned.family] : [])];
        if (!paletteWorks(families)) return;
        const extra = anchor && anchorSlot === "accessory" ? [anchor] : [];
        const items = [...acc, ...extra];
        if (req.budgetCents && priceOf(items) > req.budgetCents) return;
        // Coherence bonus: items that share styles read as one look.
        const shared = items.reduce((n, p, k) => n + items.slice(k + 1).filter((q) => q.styles.some((s) => p.styles.includes(s))).length, 0);
        combos.push({ items, score: sc + shared * 0.4 });
        return;
      }
      for (const c of pools[i]) {
        if (c === null) walk(i + 1, acc, sc + 2);
        else walk(i + 1, [...acc, c.p], sc + c.score);
      }
    };
    walk(0, [], 0);
  } };
  search();
  if (!combos.length && req.budgetCents) {
    essentials = true;
    search();
  }

  combos.sort((a, b) => b.score - a.score);
  // Greedy diverse selection: penalise reuse of items already picked.
  const picked: typeof combos = [];
  const used = new Map<string, number>();
  while (picked.length < count && combos.length) {
    let best = -1, bestScore = -Infinity;
    for (let i = 0; i < combos.length; i++) {
      const c = combos[i];
      const reuse = c.items.reduce((n, p) => n + (p.id === req.anchorId ? 0 : used.get(p.id) ?? 0), 0);
      const s = c.score - reuse * 3;
      if (s > bestScore) { bestScore = s; best = i; }
    }
    const [c] = combos.splice(best, 1);
    picked.push(c);
    for (const p of c.items) used.set(p.id, (used.get(p.id) ?? 0) + 1);
  }

  const taken = new Set<string>();
  return picked.map((c) => {
    const families = c.items.map((p) => p.family);
    return {
      name: nameFor(c.items, req, taken),
      essentials,
      score: c.score,
      owned: req.owned,
      items: c.items.map((p) => ({ productId: p.id, slot: slotOf(p), reason: describe(p, slotOf(p), req, families) })),
    };
  });
}

/**
 * Clean an untrusted list of product IDs (e.g. from a shared URL) into a valid outfit:
 * known and in stock, no duplicates, one item per slot, and never a dress together with a
 * top or bottom. The anchor wins conflicts; otherwise the first item seen wins.
 */
export function sanitizeOutfitIds(ids: string[], anchorId?: string): string[] {
  const anchor = anchorId ? getProduct(anchorId) : undefined;
  const ordered = [...(anchor && inStock(anchor) ? [anchor.id] : []), ...ids];
  const out: Product[] = [];
  const taken = new Set<Slot>();
  for (const id of ordered) {
    const p = getProduct(id);
    if (!p || !inStock(p) || out.some((q) => q.id === p.id)) continue;
    const slot = slotOf(p);
    if (taken.has(slot)) continue;
    if (slot === "dress" && (taken.has("top") || taken.has("bottom"))) continue;
    if ((slot === "top" || slot === "bottom") && taken.has("dress")) continue;
    taken.add(slot);
    out.push(p);
  }
  return out.map((p) => p.id);
}

/** Reasons for an arbitrary set of items (used after swaps). */
export function explainItems(ids: string[], req: OutfitRequest): string[] {
  const ps = ids.map(getProduct).filter((p): p is Product => !!p);
  const families = ps.map((p) => p.family);
  return ids.map((id) => { const p = getProduct(id); return p ? describe(p, slotOf(p), req, families) : ""; });
}

/** Ranked replacements for one slot, compatible with the rest of the outfit. */
export function alternativesFor(itemIds: string[], slot: Slot, req: OutfitRequest = {}, limit = 6): Product[] {
  const rest = itemIds.map(getProduct).filter((p): p is Product => !!p && slotOf(p) !== slot);
  return PRODUCTS.filter((p) => slotOf(p) === slot && !itemIds.includes(p.id) && inStock(p))
    .filter((p) => paletteWorks([...rest.map((r) => r.family), p.family]))
    .map((p) => ({
      p,
      s: itemScore(p, req) + rest.reduce((n, r) => n + (r.styles.some((st) => p.styles.includes(st)) ? 0.5 : 0), 0),
    }))
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.p);
}

/** Server-side truth: validated items with catalogue prices. Drops anything unknown or sold out. */
export function priceOutfit(itemIds: string[]) {
  const products = itemIds.map(getProduct).filter((p): p is Product => !!p && inStock(p));
  return { products, totalCents: priceOf(products) };
}

/** Lowest total for a palette-compatible top+bottom+shoes or dress+shoes that is in stock. */
export function cheapestEssentials(): number | undefined {
  const by = (slot: Slot) => PRODUCTS.filter((p) => slotOf(p) === slot && inStock(p));
  let min: number | undefined;
  const consider = (ps: Product[]) => {
    if (!paletteWorks(ps.map((p) => p.family))) return;
    const t = priceOf(ps);
    if (min === undefined || t < min) min = t;
  };
  for (const s of by("shoes")) {
    for (const d of by("dress")) consider([d, s]);
    for (const t of by("top")) for (const b of by("bottom")) consider([t, b, s]);
  }
  return min;
}
