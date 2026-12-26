import { describe, expect, it } from "vitest";
import { MAX_QTY_PER_LINE, validateCart, validateLine } from "./cart";
import { getProduct } from "./catalog";

describe("validateLine", () => {
  it("rejects unknown products and sizes", () => {
    expect(validateLine({ productId: "nope", size: "M", qty: 1 })).toMatchObject({ qty: 0, issue: { code: "unknown-product" } });
    expect(validateLine({ productId: "white-poplin-shirt", size: "XXL", qty: 1 })).toMatchObject({ qty: 0, issue: { code: "unknown-size" } });
  });

  it("rejects sizes that are sold out", () => {
    // Washed Black Jeans: XS has 0 units
    expect(validateLine({ productId: "washed-black-jeans", size: "XS", qty: 1 })).toMatchObject({ qty: 0, issue: { code: "out-of-stock" } });
    expect(validateLine({ productId: "heritage-mirror-vest", size: "M", qty: 1 }).qty).toBe(0);
  });

  it("clamps quantity to stock for that size", () => {
    // Khamak dress: size L has 1 unit
    expect(validateLine({ productId: "heritage-embroidered-dress", size: "L", qty: 3 }))
      .toMatchObject({ qty: 1, issue: { code: "qty-reduced", requested: 3, allowed: 1 } });
  });

  it("caps quantity per line", () => {
    expect(validateLine({ productId: "ecru-canvas-tote", size: "One size", qty: 50 }).qty).toBe(MAX_QTY_PER_LINE);
  });

  it("treats zero, negative and non-numeric quantities as nothing to add", () => {
    for (const qty of [0, -2, Number.NaN]) expect(validateLine({ productId: "white-poplin-shirt", size: "M", qty }).qty).toBe(0);
  });
});

describe("validateCart", () => {
  it("merges duplicate lines, prices from the catalogue and reports issues", () => {
    const res = validateCart([
      { productId: "white-poplin-shirt", size: "M", qty: 1 },
      { productId: "white-poplin-shirt", size: "M", qty: 2 },
      { productId: "washed-black-jeans", size: "XS", qty: 1 },
      { productId: "made-up", size: "M", qty: 1 },
    ]);
    expect(res.lines).toEqual([
      { productId: "white-poplin-shirt", size: "M", qty: 3, unitCents: 3500, lineCents: 10500 },
    ]);
    expect(res.subtotalCents).toBe(10500);
    expect(res.issues.map((i) => i.code).sort()).toEqual(["out-of-stock", "unknown-product"]);
    expect(getProduct("white-poplin-shirt")!.priceCents).toBe(3500);
  });

  it("ignores malformed lines", () => {
    // @ts-expect-error deliberately malformed input, as an API client could send
    expect(validateCart([null, { productId: 5 }, { productId: "white-poplin-shirt", size: "S", qty: "2" }]).lines)
      .toEqual([{ productId: "white-poplin-shirt", size: "S", qty: 2, unitCents: 3500, lineCents: 7000 }]);
  });
});
