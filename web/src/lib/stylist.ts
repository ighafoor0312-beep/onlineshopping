import {
  PRODUCTS, formatPrice, getProduct, inStock, slotOf,
  type ColourFamily, type Fit, type Occasion, type Product, type Slot, type Style,
} from "./catalog";
import { alternativesFor, buildOutfits, cheapestEssentials, explainItems, priceOutfit, type OutfitRequest, type OwnedItem } from "./outfits";
import { colourFamilies, type StyleProfile } from "./style-dna";
import { getForecast, type Forecast } from "./weather";

// ——— Wire types shared with the client

export interface StylistItem {
  productId: string;
  title: string;
  colour: string;
  priceCents: number;
  slot: Slot;
  reason: string;
}

export interface StylistOutfit {
  name: string;
  essentials?: boolean;
  items: StylistItem[];
  owned?: OwnedItem;
  totalCents: number;
  currency: "CAD";
}

export interface StylistTurn {
  message: string;
  notes: string[];
  outfits: StylistOutfit[];
  request: OutfitRequest;
  /** Who read the message: Claude, or the built-in rules (offline, or when Claude is unavailable). */
  parsedBy: "claude" | "rules";
  /** Who wrote the reply and item reasons. The outfits themselves always come from the engine. */
  writtenBy: "claude" | "rules";
}

export interface StylistInput {
  message: string;
  profile?: StyleProfile | null;
  city?: string;
  previous?: { request: OutfitRequest; outfits: { productIds: string[]; name?: string }[] } | null;
}

// ——— Parsing
// A message becomes a ParsedIntent. The rules below always work (and are all the static
// GitHub Pages build has); on the server, Claude can produce the same shape instead
// (see stylist-llm.ts). Either way the intent only steers buildOutfits: products,
// prices and stock always come from the catalogue and are validated in toWire.

export type Weather = "cold" | "mild" | "warm";

export interface ParsedIntent {
  occasion?: Occasion;
  styles: Style[];
  colours: ColourFamily[];
  fits: Fit[];
  budgetCents?: number;
  weather?: Weather;
  city?: string;
  day: "today" | "tomorrow";
  owned?: OwnedItem;
  /** A catalogue product the shopper named. Must be a real ID; unknown IDs are ignored. */
  productId?: string;
  swapSlot?: Slot;
  another: boolean;
  casualer: boolean;
  dressier: boolean;
  cheaper: boolean;
  newColours: boolean;
  startOver: boolean;
}

const OCCASION_WORDS: [Occasion, RegExp][] = [
  ["university", /\b(uni|university|class(es)?|campus|lecture|school|college|study)\b/],
  ["office", /\b(office|work|meeting|interview|presentation|job)\b/],
  ["dinner", /\b(dinner|date|evening|night out|restaurant)\b/],
  ["special", /\b(wedding|eid|party|celebration|special|nikah|engagement|gala)\b/],
  ["travel", /\b(travel|trip|flight|airport|vacation|holiday)\b/],
  ["weekend", /\b(weekend|brunch|saturday|sunday|day off)\b/],
  ["everyday", /\b(everyday|errands|shopping|daily|running around)\b/],
];

const STYLE_WORDS: [Style, RegExp][] = [
  ["casual", /\b(casual|comfortable|comfy|laid[- ]back)\b/],
  ["minimalist", /\b(minimal(ist)?|simple|clean)\b/],
  ["elegant", /\b(elegant|chic|refined)\b/],
  ["smart-casual", /\b(smart|polished)\b/],
  ["streetwear", /\b(street(wear)?|sporty)\b/],
  ["modest", /\b(modest|covered|long sleeves?|hijab)\b/],
];

const COLOUR_WORDS: [ColourFamily, RegExp][] = [
  ["neutral", /\b(neutral|black|white|beige|cream|grey|gray|brown|ivory|camel)\b/],
  ["earthy", /\b(earthy|olive|rust|terracotta|khaki)\b/],
  ["pastel", /\b(pastel|sage|blush|lilac|soft colou?rs?)\b/],
  ["deep", /\b(burgundy|emerald|deep|jewel|green|red)\b/],
];

const SLOT_WORDS: [Slot, RegExp][] = [
  ["shoes", /\b(shoes?|sneakers?|boots?|loafers?|sandals?)\b/],
  ["bag", /\b(bag|tote|handbag)\b/],
  ["layer", /\b(layer|cardigan|jacket|coat|blazer|knit)\b/],
  ["top", /\b(top|shirt|tee|blouse|tunic)\b/],
  ["bottom", /\b(trousers?|pants|jeans|skirt|bottoms?)\b/],
  ["dress", /\bdress\b/],
];

const OWNED_RE =
  /\b(?:i (?:already )?(?:own|have)|i've got|i have got)\s+(?:a |an |some |my )?([a-z]+\s)?(trousers|pants|jeans|skirt|shirt|tee|t-shirt|top|blouse|dress|cardigan|blazer|jacket|coat|sneakers|boots|loafers)\b/;

const first = <T,>(pairs: [T, RegExp][], t: string) => pairs.find(([, re]) => re.test(t))?.[0];
const all = <T,>(pairs: [T, RegExp][], t: string) => pairs.filter(([, re]) => re.test(t)).map(([v]) => v);

function parseBudget(t: string) {
  const m =
    t.match(/(?:under|below|less than|max(?:imum)?|budget(?: of| is)?|up to|within|no more than)\s*(?:ca)?\$?\s*(\d{2,4})/) ??
    t.match(/\$\s?(\d{2,4})\b/) ??
    t.match(/\b(\d{2,4})\s?(?:dollars|cad)\b/);
  return m ? Number(m[1]) * 100 : undefined;
}

function parseCity(raw: string) {
  // "in Toronto", "in St. John's", "in Grande Prairie": stops at sentence punctuation.
  const m = raw.match(/\bin\s+((?:St\.\s)?[A-Z][A-Za-zÀ-ÿ'\-]+(?:\s[A-Z][A-Za-zÀ-ÿ'\-]+)?)/);
  return m?.[1];
}

function parseOwned(t: string): OwnedItem | undefined {
  const m = t.match(OWNED_RE);
  if (!m) return;
  const colour = (m[1] ?? "").trim();
  const noun = m[2];
  const slot = first(SLOT_WORDS, noun) ?? "top";
  const family = first(COLOUR_WORDS, colour) ?? "neutral";
  return { label: `Your ${colour ? colour + " " : ""}${noun}`, slot, family };
}

function mentionedProduct(t: string): Product | undefined {
  let best: Product | undefined, bestHits = 0;
  for (const p of PRODUCTS) {
    const words = p.title.toLowerCase().split(/[\s-]+/).filter((w) => w.length > 3);
    const hits = words.filter((w) => t.includes(w)).length;
    if (hits >= 2 || (hits === 1 && words.length === 1)) {
      if (hits > bestHits) { best = p; bestHits = hits; }
    }
  }
  return best;
}

/** Rule-based parser: deterministic, offline, used whenever Claude isn't available. */
export function parseMessage(message: string): ParsedIntent {
  const raw = message.slice(0, 500);
  const t = raw.toLowerCase();
  const swapMatch = t.match(/\b(change|swap|replace|different|switch)\b(?: the| my)?\s+(\w+)/);
  const fits: Fit[] = [];
  if (/\b(relaxed|loose|comfortable|comfy)\b/.test(t)) fits.push("relaxed");
  if (/\boversized\b/.test(t)) fits.push("oversized");
  if (/\btailored\b/.test(t)) fits.push("tailored");
  const weather: Weather | undefined =
    /\b(cold|chilly|freezing|snow(y|ing)?|winter|minus)\b/.test(t) ? "cold"
    : /\b(hot|warm|summer|heat|sunny)\b/.test(t) ? "warm"
    : /\b(cool|spring|autumn|fall|rain(y)?)\b/.test(t) ? "mild"
    : undefined;
  return {
    occasion: first(OCCASION_WORDS, t),
    styles: all(STYLE_WORDS, t),
    colours: all(COLOUR_WORDS, t.replace(/\b(different|other|new) colou?rs?\b/, "")),
    fits,
    budgetCents: parseBudget(t),
    weather,
    city: parseCity(raw),
    day: /\btomorrow\b/.test(t) ? "tomorrow" : "today",
    owned: parseOwned(t),
    productId: mentionedProduct(t)?.id,
    swapSlot: swapMatch ? first(SLOT_WORDS, swapMatch[2]) : undefined,
    another: /\b(another|other options?|something else|show (me )?more|different (combination|outfit|look)s?)\b/.test(t),
    casualer: /\b(more casual|less formal|dress (it )?down|more relaxed)\b/.test(t),
    dressier: /\b(dressier|more formal|more polished|dress (it )?up|more elegant|fancier)\b/.test(t),
    cheaper: /\b(cheaper|less expensive|lower price|more affordable|budget[- ]friendly|save money)\b/.test(t),
    newColours: /\b(different|other|new) colou?rs?\b/.test(t),
    startOver: /\b(start (over|again|fresh)|from scratch|new (request|conversation)|forget (that|this|the last))\b/.test(t),
  };
}

const PIECE_CAP: Record<string, number | undefined> = { "under-50": 5000, "50-100": 10000, "100-200": 20000, any: undefined };

// ——— Turn handling

export async function stylistTurn(input: StylistInput, opts: { intent?: ParsedIntent | null } = {}): Promise<StylistTurn> {
  const parsedBy = opts.intent ? "claude" : "rules";
  const intent = opts.intent ?? parseMessage(input.message);
  const notes: string[] = [];
  const prev = input.previous;
  const prevIds = prev?.outfits.flatMap((o) => o.productIds) ?? [];

  const { occasion, startOver, cheaper, casualer, dressier, owned } = intent;
  const wantsAnother = intent.another;
  const newColours = intent.newColours;
  const swapSlot = intent.swapSlot;
  // Any follow-up builds on the previous request and changes only what this message
  // specifies ("for dinner instead" keeps budget, colours, fit, weather, owned item).
  const followUp = !!prev && !startOver;
  const occasionChanged = followUp && !!occasion && occasion !== prev!.request.occasion;
  const isModifier = wantsAnother || casualer || dressier || cheaper || newColours || !!swapSlot;

  const profile = input.profile;
  const base: OutfitRequest = followUp
    ? {
        ...prev!.request,
        avoidIds: undefined,
        avoidFamilies: undefined,
        anchorId: undefined,
        // A new occasion resets "more casual / dressier" nudges made for the old one.
        formality: occasionChanged ? undefined : prev!.request.formality,
      }
    : {
        styles: profile?.styles,
        colours: profile ? colourFamilies(profile) : undefined,
        fits: profile?.fits,
        pieceCapCents: profile ? PIECE_CAP[profile.budget] : undefined,
      };

  const req: OutfitRequest = { ...base };
  if (occasion) req.occasion = occasion;
  if (intent.styles.length) req.styles = [...new Set([...intent.styles, ...(req.styles ?? [])])];
  if (intent.colours.length) req.colours = intent.colours;
  if (intent.fits.length) req.fits = intent.fits;
  if (intent.budgetCents) req.budgetCents = intent.budgetCents;
  if (owned) req.owned = owned;

  if (casualer) req.formality = Math.max(-1, (req.formality ?? 0) - 1);
  if (dressier) req.formality = Math.min(1, (req.formality ?? 0) + 1);
  if (wantsAnother || newColours) req.avoidIds = prevIds;
  if (newColours && prev) {
    const used: ColourFamily[] = prevIds.map(getProduct).filter((p): p is Product => !!p).map((p): ColourFamily => p.family).filter((f) => f !== "neutral");
    req.avoidFamilies = [...new Set(used)];
    req.colours = (["earthy", "pastel", "deep"] as ColourFamily[]).filter((f) => !used.includes(f));
  }
  if (cheaper && prev) {
    const totals = prev.outfits.map((o) => priceOutfit(o.productIds).totalCents).filter(Boolean);
    if (totals.length) req.budgetCents = Math.floor((Math.min(...totals) * 0.85) / 500) * 500;
  }

  // Explicit weather words win; otherwise look up a real forecast.
  if (intent.weather) req.weather = intent.weather;
  const city = intent.city ?? (input.city?.trim() || undefined);
  let forecast: Forecast | null = null;
  if (city && !req.weather) {
    forecast = await getForecast(city, intent.day);
    if (forecast) {
      req.weather = forecast.band;
      const wet = forecast.precipitation >= 2 ? " with rain or snow expected" : "";
      notes.push(
        `${forecast.day === "tomorrow" ? "Tomorrow" : "Today"} in ${forecast.city}: ${forecast.minC}° to ${forecast.maxC}°C${wet}. ` +
          (forecast.band === "cold" ? "I've included warm layers." : forecast.band === "warm" ? "I've kept it light." : "A light layer is worth bringing."),
      );
    } else {
      notes.push(`I couldn't get the forecast for ${city} right now, so these don't take the weather into account. Tell me if it's cold or warm.`);
    }
  }

  // A specific product: anchor it if available, otherwise say so and offer an alternative.
  const named = !isModifier && !owned && intent.productId ? getProduct(intent.productId) : undefined;
  if (named) {
    if (inStock(named)) req.anchorId = named.id;
    else {
      const alt = alternativesFor([], slotOf(named), req, 1)[0];
      notes.push(
        `The ${named.title} is sold out in every size.` +
          (alt ? ` I've built around the ${alt.title} (${formatPrice(alt.priceCents)}) instead.` : ""),
      );
      if (alt) req.anchorId = alt.id;
    }
  }

  // ——— Generate
  let outfits: StylistOutfit[];
  const swapOnly = followUp && !!swapSlot && !wantsAnother && !occasionChanged && !named;
  if (swapOnly) {
    const prevOutfits = prev!.outfits;
    outfits = prevOutfits.map((o, i) => {
      const current = o.productIds.find((id) => { const p = getProduct(id); return p && slotOf(p) === swapSlot; });
      const alt = current ? alternativesFor(o.productIds, swapSlot, { ...req, avoidIds: prevIds })[i % 3] ?? alternativesFor(o.productIds, swapSlot, req)[0] : undefined;
      const ids = current && alt ? o.productIds.map((id) => (id === current ? alt.id : id)) : o.productIds;
      const reasons = explainItems(ids, req).map((r, k) => (ids[k] === alt?.id ? `New pick: ${r.charAt(0).toLowerCase()}${r.slice(1)}` : r));
      return toWire(o.name || `Outfit ${i + 1}`, ids, req, reasons, req.owned);
    });
    if (!outfits.some((o, i) => o.items.some((it) => !prevOutfits[i].productIds.includes(it.productId)))) {
      notes.push(`None of these outfits has a ${swapSlot} to swap.`);
    }
  } else {
    outfits = buildOutfits(req, 3).map((o) => ({
      ...toWire(o.name, o.items.map((i) => i.productId), req, o.items.map((i) => i.reason), o.owned),
      essentials: o.essentials,
    }));
    if (outfits[0]?.essentials) notes.push(`To stay under ${formatPrice(req.budgetCents!)}, I've kept these to the essentials: no extra layer or bag.`);
  }

  // ——— Compose the reply from validated data only
  const message = compose(req, outfits, {
    swapSlot: swapOnly ? swapSlot : undefined, cheaper, casualer, dressier, wantsAnother, newColours,
    keptContext: occasionChanged,
  });

  if (!outfits.length && req.budgetCents) {
    const cheapest = cheapestEssentials();
    if (cheapest) notes.push(`The lowest-priced outfit I can make from what's in stock is ${formatPrice(cheapest)}: a top, bottom and shoes.`);
  }

  return { message, notes, outfits, request: req, parsedBy, writtenBy: "rules" };
}

function toWire(name: string, ids: string[], req: OutfitRequest, reasons: string[], owned?: OwnedItem): StylistOutfit {
  // Validation: unknown or sold-out IDs are dropped, and prices always come from the catalogue.
  const { products, totalCents } = priceOutfit(ids);
  return {
    name,
    owned,
    totalCents,
    currency: "CAD",
    items: products.map((p) => ({
      productId: p.id,
      title: p.title,
      colour: p.colour,
      priceCents: p.priceCents,
      slot: slotOf(p),
      reason: reasons[ids.indexOf(p.id)] || (p.id === req.anchorId ? "The piece you asked about" : `${p.colour} ${p.title.toLowerCase()} that fits the look`),
    })),
  };
}

const OCC_PHRASE: Record<Occasion, string> = {
  university: "university", office: "the office", weekend: "the weekend", travel: "travel",
  dinner: "an evening out", special: "a special occasion", everyday: "every day",
};

function compose(
  req: OutfitRequest,
  outfits: StylistOutfit[],
  f: { swapSlot?: Slot; cheaper: boolean; casualer: boolean; dressier: boolean; wantsAnother: boolean; newColours: boolean; keptContext: boolean },
) {
  const budget = req.budgetCents ? ` under ${formatPrice(req.budgetCents)}` : "";
  if (!outfits.length) {
    return req.budgetCents
      ? `I couldn't make a complete outfit${budget} from what's in stock, even without a layer or bag.`
      : "I couldn't find a complete outfit in stock for that. Try a different occasion or colour.";
  }
  if (f.swapSlot) return `I've swapped the ${f.swapSlot === "bottom" ? "trousers or skirt" : f.swapSlot} in each outfit and kept everything else.`;
  const n = outfits.length === 1 ? "one outfit" : outfits.length === 2 ? "two outfits" : "three outfits";
  const lead =
    f.cheaper ? `Here are ${n}${budget}.`
    : f.casualer ? `Here are ${n} that are more relaxed.`
    : f.dressier ? `Here are ${n} that are a little more polished.`
    : f.newColours ? `Here are ${n} in a different palette.`
    : f.wantsAnother ? `Here are ${n} with different pieces.`
    : f.keptContext ? `Here are ${n} for ${OCC_PHRASE[req.occasion ?? "everyday"]}${budget}, keeping your earlier preferences.`
    : `Here are ${n} for ${OCC_PHRASE[req.occasion ?? "everyday"]}${budget}.`;
  const owned = req.owned ? ` Each one works with ${req.owned.label.toLowerCase().replace(/^your/, "your")}.` : "";
  return lead + owned;
}
