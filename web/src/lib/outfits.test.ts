import { describe, expect, it } from "vitest";
import { PRODUCTS, getProduct, inStock, slotOf, type Occasion } from "./catalog";
import { alternativesFor, buildOutfits, paletteWorks, priceOutfit, sanitizeOutfitIds, type OutfitRequest } from "./outfits";

const OCCASIONS: Occasion[] = ["university", "office", "weekend", "travel", "dinner", "special", "everyday"];

function expectValidOutfit(ids: string[]) {
  const ps = ids.map((id) => getProduct(id));
  expect(ps.every(Boolean), `unknown id in ${ids}`).toBe(true);
  for (const p of ps) expect(inStock(p!), `${p!.id} is sold out`).toBe(true);
  const slots = ps.map((p) => slotOf(p!));
  expect(new Set(slots).size, `duplicate slot in ${ids}`).toBe(slots.length);
  expect(slots.includes("dress") && (slots.includes("top") || slots.includes("bottom"))).toBe(false);
  expect(slots.includes("dress") || (slots.includes("top") && slots.includes("bottom"))).toBe(true);
  expect(slots).toContain("shoes");
  expect(paletteWorks(ps.map((p) => p!.family))).toBe(true);
}

describe("buildOutfits", () => {
  it("only returns complete, in-stock, palette-compatible outfits for every occasion", () => {
    for (const occasion of OCCASIONS) {
      for (const weather of ["cold", "mild", "warm"] as const) {
        const outfits = buildOutfits({ occasion, weather }, 3);
        expect(outfits.length).toBeGreaterThan(0);
        for (const o of outfits) expectValidOutfit(o.items.map((i) => i.productId));
      }
    }
  });

  it("returns three distinct outfits", () => {
    const outfits = buildOutfits({ occasion: "university" }, 3);
    expect(outfits).toHaveLength(3);
    const sigs = outfits.map((o) => o.items.map((i) => i.productId).sort().join());
    expect(new Set(sigs).size).toBe(3);
    expect(new Set(outfits.map((o) => o.name)).size).toBe(3);
  });

  it("respects the budget, falling back to essentials when needed", () => {
    for (const budget of [40000, 25000, 15000, 13000]) {
      const outfits = buildOutfits({ occasion: "dinner", budgetCents: budget }, 3);
      for (const o of outfits) expect(priceOutfit(o.items.map((i) => i.productId)).totalCents).toBeLessThanOrEqual(budget);
    }
    const tight = buildOutfits({ occasion: "dinner", budgetCents: 15000 }, 3);
    expect(tight.length).toBeGreaterThan(0);
    expect(tight[0].essentials).toBe(true);
    expect(buildOutfits({ budgetCents: 5000 }, 3)).toEqual([]);
  });

  it("adds a layer when it is cold and leaves it out when warm", () => {
    for (const o of buildOutfits({ occasion: "office", weather: "cold" }, 3)) expect(o.items.some((i) => i.slot === "layer")).toBe(true);
    for (const o of buildOutfits({ occasion: "weekend", weather: "warm" }, 3)) expect(o.items.some((i) => i.slot === "layer")).toBe(false);
  });

  it("always includes the anchor product", () => {
    for (const p of PRODUCTS.filter(inStock)) {
      const [o] = buildOutfits({ anchorId: p.id }, 1);
      expect(o, `no outfit for ${p.id}`).toBeDefined();
      expect(o.items.map((i) => i.productId)).toContain(p.id);
    }
  });

  it("filters by the requested size", () => {
    const req: OutfitRequest = { occasion: "university", size: "XS" };
    for (const o of buildOutfits(req, 3)) {
      for (const i of o.items) {
        const p = getProduct(i.productId)!;
        if (i.slot !== "bag" && "XS" in p.stock) expect(p.stock.XS).toBeGreaterThan(0);
      }
    }
  });

  it("fills an owned item's slot instead of selling one", () => {
    const outfits = buildOutfits({ occasion: "office", owned: { label: "Your black trousers", slot: "bottom", family: "neutral" } }, 3);
    expect(outfits.length).toBeGreaterThan(0);
    for (const o of outfits) {
      expect(o.items.some((i) => i.slot === "bottom" || i.slot === "dress")).toBe(false);
      expect(o.owned?.label).toBe("Your black trousers");
    }
  });
});

describe("alternativesFor", () => {
  it("returns in-stock items for the same slot, excluding current items", () => {
    const ids = ["white-poplin-shirt", "beige-wide-trousers", "white-leather-sneakers"];
    const alts = alternativesFor(ids, "shoes");
    expect(alts.length).toBeGreaterThan(0);
    for (const a of alts) {
      expect(slotOf(a)).toBe("shoes");
      expect(inStock(a)).toBe(true);
      expect(ids).not.toContain(a.id);
    }
  });
});

describe("sanitizeOutfitIds", () => {
  it("drops unknown, sold-out and duplicate IDs", () => {
    expect(sanitizeOutfitIds(["white-poplin-shirt", "nope", "white-poplin-shirt", "heritage-mirror-vest", "beige-wide-trousers"]))
      .toEqual(["white-poplin-shirt", "beige-wide-trousers"]);
  });

  it("keeps one item per slot and never mixes a dress with a top or bottom", () => {
    const out = sanitizeOutfitIds(["white-poplin-shirt", "black-rib-tee", "taupe-shirt-dress", "beige-wide-trousers", "black-loafers", "white-leather-sneakers"]);
    expect(out).toEqual(["white-poplin-shirt", "beige-wide-trousers", "black-loafers"]);
  });

  it("lets the anchor win conflicts", () => {
    const out = sanitizeOutfitIds(["white-poplin-shirt", "beige-wide-trousers", "black-loafers"], "taupe-shirt-dress");
    expect(out).toEqual(["taupe-shirt-dress", "black-loafers"]);
  });

  it("ignores a sold-out anchor", () => {
    expect(sanitizeOutfitIds(["oat-cardigan"], "heritage-mirror-vest")).toEqual(["oat-cardigan"]);
  });
});
