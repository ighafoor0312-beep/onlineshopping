import { getProduct } from "./catalog";

// Cart validation against the catalogue. Used client-side for instant feedback
// and server-side (/api/cart/validate) as the source of truth. Before payment,
// checkout must also reserve stock in the database; this layer can't do that.

export const MAX_QTY_PER_LINE = 9;

export interface CartLineInput { productId: string; size: string; qty: number }
export interface CartLine extends CartLineInput { unitCents: number; lineCents: number }

export type LineIssue =
  | { code: "unknown-product"; productId: string }
  | { code: "unknown-size"; productId: string; size: string }
  | { code: "out-of-stock"; productId: string; size: string }
  | { code: "qty-reduced"; productId: string; size: string; requested: number; allowed: number };

/** Validate one line. Returns the allowed quantity (0 = cannot be added). */
export function validateLine(line: CartLineInput): { qty: number; issue?: LineIssue } {
  const p = getProduct(line.productId);
  if (!p) return { qty: 0, issue: { code: "unknown-product", productId: line.productId } };
  if (!(line.size in p.stock)) return { qty: 0, issue: { code: "unknown-size", productId: p.id, size: line.size } };
  const stock = p.stock[line.size];
  if (stock <= 0) return { qty: 0, issue: { code: "out-of-stock", productId: p.id, size: line.size } };
  const requested = Number.isFinite(line.qty) ? Math.floor(line.qty) : 0;
  if (requested < 1) return { qty: 0 };
  const allowed = Math.min(requested, stock, MAX_QTY_PER_LINE);
  return allowed < requested
    ? { qty: allowed, issue: { code: "qty-reduced", productId: p.id, size: line.size, requested, allowed } }
    : { qty: allowed };
}

/** Validate a whole bag: merges duplicate lines, clamps quantities, prices from the catalogue. */
export function validateCart(lines: CartLineInput[]) {
  const merged = new Map<string, CartLineInput>();
  for (const l of lines) {
    if (!l || typeof l.productId !== "string" || typeof l.size !== "string") continue;
    const key = `${l.productId}::${l.size}`;
    const cur = merged.get(key);
    merged.set(key, { productId: l.productId, size: l.size, qty: (cur?.qty ?? 0) + (Number(l.qty) || 0) });
  }
  const valid: CartLine[] = [];
  const issues: LineIssue[] = [];
  for (const l of merged.values()) {
    const { qty, issue } = validateLine(l);
    if (issue) issues.push(issue);
    if (qty > 0) {
      const unitCents = getProduct(l.productId)!.priceCents;
      valid.push({ productId: l.productId, size: l.size, qty, unitCents, lineCents: unitCents * qty });
    }
  }
  return { lines: valid, issues, subtotalCents: valid.reduce((n, l) => n + l.lineCents, 0), currency: "CAD" as const };
}

export function describeIssue(i: LineIssue): string {
  const title = getProduct(i.productId)?.title ?? "An item";
  switch (i.code) {
    case "unknown-product": return "An item in your bag is no longer available and was removed.";
    case "unknown-size": return `${title} doesn't come in size ${i.size}, so it was removed.`;
    case "out-of-stock": return `${title} in size ${i.size} is sold out and was removed.`;
    case "qty-reduced": return `Only ${i.allowed} of ${title} in size ${i.size} available; quantity updated.`;
  }
}

