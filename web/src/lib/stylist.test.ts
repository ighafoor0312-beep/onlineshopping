import { beforeEach, describe, expect, it, vi } from "vitest";
import { getProduct, inStock } from "./catalog";
import type { StyleProfile } from "./style-dna";
import { stylistTurn, type StylistInput, type StylistTurn } from "./stylist";
import { getForecast } from "./weather";

vi.mock("./weather", () => ({ getForecast: vi.fn() }));
const forecast = vi.mocked(getForecast);

const profile: StyleProfile = { styles: ["minimalist", "casual"], colours: ["beige", "white", "olive"], occasions: ["university"], fits: ["relaxed"], budget: "any" };
const prevOf = (t: StylistTurn): StylistInput["previous"] => ({
  request: t.request,
  outfits: t.outfits.map((o) => ({ name: o.name, productIds: o.items.map((i) => i.productId) })),
});
const ids = (t: StylistTurn) => t.outfits.map((o) => o.items.map((i) => i.productId));

function expectGrounded(t: StylistTurn) {
  for (const o of t.outfits) {
    let sum = 0;
    for (const i of o.items) {
      const p = getProduct(i.productId);
      expect(p, `invented product ${i.productId}`).toBeDefined();
      expect(inStock(p!)).toBe(true);
      expect(i.priceCents).toBe(p!.priceCents);
      expect(i.title).toBe(p!.title);
      sum += p!.priceCents;
    }
    expect(o.totalCents).toBe(sum);
    expect(o.currency).toBe("CAD");
  }
}

beforeEach(() => forecast.mockReset());

describe("conversation context", () => {
  it("keeps earlier preferences when the occasion changes ('for dinner instead')", async () => {
    const first = await stylistTurn({ message: "Office outfit under $300, I already own black trousers, relaxed fit, olive tones", profile });
    expect(first.request).toMatchObject({ occasion: "office", budgetCents: 30000 });
    const second = await stylistTurn({ message: "Make it suitable for dinner instead", profile, previous: prevOf(first) });
    expect(second.request.occasion).toBe("dinner");
    expect(second.request.budgetCents).toBe(30000);
    expect(second.request.owned?.slot).toBe("bottom");
    expect(second.request.fits).toEqual(first.request.fits);
    expect(second.request.colours).toEqual(first.request.colours);
    expect(second.message).toMatch(/keeping your earlier preferences/);
    for (const o of second.outfits) expect(o.totalCents).toBeLessThanOrEqual(30000);
    expectGrounded(second);
  });

  it("resets formality nudges when the occasion changes but keeps them otherwise", async () => {
    const first = await stylistTurn({ message: "Outfit for university", profile });
    const casual = await stylistTurn({ message: "Make it more casual", profile, previous: prevOf(first) });
    expect(casual.request).toMatchObject({ occasion: "university", formality: -1 });
    const another = await stylistTurn({ message: "Show another combination", profile, previous: prevOf(casual) });
    expect(another.request.formality).toBe(-1);
    const dinner = await stylistTurn({ message: "Now for dinner instead", profile, previous: prevOf(casual) });
    expect(dinner.request.formality).toBeUndefined();
  });

  it("'make it more elegant' keeps the occasion", async () => {
    const first = await stylistTurn({ message: "Weekend outfit under $250", profile });
    const next = await stylistTurn({ message: "Make it more elegant", profile, previous: prevOf(first) });
    expect(next.request).toMatchObject({ occasion: "weekend", budgetCents: 25000, formality: 1 });
  });

  it("'start over' discards the previous context", async () => {
    const first = await stylistTurn({ message: "Office outfit under $300", profile });
    const fresh = await stylistTurn({ message: "Start over: something for the weekend", profile, previous: prevOf(first) });
    expect(fresh.request.occasion).toBe("weekend");
    expect(fresh.request.budgetCents).toBeUndefined();
  });

  it("'change the shoes' swaps only the shoes and keeps outfit names", async () => {
    const first = await stylistTurn({ message: "Outfit for university", profile });
    const swapped = await stylistTurn({ message: "Change the shoes", profile, previous: prevOf(first) });
    expect(swapped.outfits.map((o) => o.name)).toEqual(first.outfits.map((o) => o.name));
    swapped.outfits.forEach((o, k) => {
      const before = first.outfits[k].items;
      for (const slot of ["top", "bottom", "dress", "layer", "bag"] as const) {
        expect(o.items.find((i) => i.slot === slot)?.productId).toBe(before.find((i) => i.slot === slot)?.productId);
      }
      expect(o.items.find((i) => i.slot === "shoes")?.productId).not.toBe(before.find((i) => i.slot === "shoes")?.productId);
    });
    expectGrounded(swapped);
  });

  it("'less expensive' lowers the budget below the previous cheapest outfit", async () => {
    const first = await stylistTurn({ message: "Outfit for the office", profile });
    const cheapestBefore = Math.min(...first.outfits.map((o) => o.totalCents));
    const cheaper = await stylistTurn({ message: "Find something less expensive", profile, previous: prevOf(first) });
    expect(cheaper.request.budgetCents).toBeLessThan(cheapestBefore);
    for (const o of cheaper.outfits) expect(o.totalCents).toBeLessThanOrEqual(cheaper.request.budgetCents!);
  });

  it("'show another' avoids previously shown pieces where possible", async () => {
    const first = await stylistTurn({ message: "Outfit for university", profile });
    const next = await stylistTurn({ message: "Show another combination", profile, previous: prevOf(first) });
    expect(ids(next)).not.toEqual(ids(first));
  });
});

describe("grounding", () => {
  it("never returns invented, sold-out or mispriced items", async () => {
    const messages = [
      "I need an outfit for university tomorrow. Something casual and comfortable.",
      "An office outfit under $250", "Something elegant for dinner with friends", "A modest outfit for a wedding",
      "I already own black trousers. What can I wear with them?", "Outfits for a weekend trip, relaxed and easy to pack",
      "Dinner outfit under $150", "office outfit under $60", "hi", "cheap streetwear in olive", "pastel summer look",
      "Can I get the mirrorwork vest for a wedding?", "How should I style the wide-leg trousers?", "🙂🙂🙂", "x".repeat(800),
    ];
    for (const message of messages) expectGrounded(await stylistTurn({ message, profile }));
  });

  it("explains a sold-out request and offers an available alternative", async () => {
    const t = await stylistTurn({ message: "Can I get the mirrorwork vest for a wedding?", profile });
    expect(t.notes.join(" ")).toMatch(/Mirrorwork Vest is sold out/);
    for (const o of t.outfits) expect(o.items.map((i) => i.productId)).not.toContain("heritage-mirror-vest");
  });

  it("says when no outfit fits the budget, with the real minimum", async () => {
    const t = await stylistTurn({ message: "office outfit under $60", profile });
    expect(t.outfits).toEqual([]);
    expect(t.notes.join(" ")).toMatch(/lowest-priced outfit .* is \$\d+/);
  });
});

describe("weather", () => {
  it("uses the real forecast for the city and stops the city name at punctuation", async () => {
    forecast.mockResolvedValue({ city: "Toronto", maxC: 2, minC: -6, precipitation: 0, band: "cold", day: "tomorrow" });
    const t = await stylistTurn({ message: "Outfit for university tomorrow in Toronto. Something comfy.", profile });
    expect(forecast).toHaveBeenCalledWith("Toronto", "tomorrow");
    expect(t.request.weather).toBe("cold");
    expect(t.notes[0]).toMatch(/Tomorrow in Toronto: -6° to 2°C/);
  });

  it("does not guess when the forecast is unavailable", async () => {
    forecast.mockResolvedValue(null);
    const t = await stylistTurn({ message: "Office outfit", profile, city: "Halifax" });
    expect(t.request.weather).toBeUndefined();
    expect(t.notes[0]).toMatch(/couldn't get the forecast for Halifax/);
  });

  it("skips the lookup when the customer states the weather", async () => {
    const t = await stylistTurn({ message: "It's freezing in Toronto, office outfit", profile });
    expect(forecast).not.toHaveBeenCalled();
    expect(t.request.weather).toBe("cold");
  });
});
