# NURA — fashion commerce + AI Personal Stylist (prototype)

`NURA` is a placeholder working name; change `BRAND` in `src/lib/catalog.ts`.

Built from the product spec, starting with its five priority screens:

| Screen | Route |
| --- | --- |
| Home (editorial storefront) | `/` |
| Style DNA onboarding (skippable, editable) | `/style-dna` |
| AI Stylist (conversation, 3 outfits, refine, swap, save) | `/stylist` |
| Outfit Builder (replace, sizes, add to bag, save, share) | `/outfit/[productId]?items=a,b,c` |
| Product Details (gallery, sizes, fit, care, story, complete-the-outfit) | `/product/[id]` |

Also: `/shop` (filters, search, sort; shopping without AI) and `/saved` (saved outfits + wishlist), plus a bag drawer.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
npm test           # Vitest: outfit engine, stylist conversations, cart validation
npm run typecheck && npm run lint
```

CI (`.github/workflows/ci.yml`) runs lint, typecheck, tests and build on every push and PR.

## Live demo (GitHub Pages)

https://ighafoor0312-beep.github.io/onlineshopping/ is rebuilt by `.github/workflows/pages.yml`
on every push to `main`. That build is a static export (`GITHUB_PAGES=true`): there is no
server, so the API routes are left out and the same stylist and cart logic runs in the
browser via `src/lib/client-api.ts`. One-time setup: repo **Settings → Pages → Source:
GitHub Actions**.

## How the stylist stays grounded

```
message ─► parse (src/lib/stylist.ts)          occasion, budget, weather, colours, fit,
                                                owned items, "cheaper", "change the shoes"…
        ─► Style DNA profile merged in
        ─► live forecast (src/lib/weather.ts)   Open-Meteo; never guessed
        ─► buildOutfits (src/lib/outfits.ts)    deterministic rules: slot templates, colour
                                                harmony, style/occasion/fit scoring, stock,
                                                budget; diverse top-3
        ─► priceOutfit / toWire                 drops unknown or sold-out IDs; totals from catalogue
        ─► POST /api/stylist response           { message, notes, outfits[], request }
```

**Follow-ups keep context.** Every message after the first builds on the previous request
and changes only what it mentions: "for dinner instead" keeps the budget, colours, fit,
weather and owned item. "Start over" begins fresh from the Style DNA profile.

**Cart validation.** `src/lib/cart.ts` checks every bag line against the catalogue: the size
exists, that size is in stock, quantity is clamped, and prices come from the catalogue.
`POST /api/cart/validate` is the server-side check; the bag re-validates with it each time it
opens and whenever it loads from storage. Outfit links (`?items=`) go through
`sanitizeOutfitIds`: no unknown, sold-out or duplicate items, one per slot, no dress with a
top or bottom. Stock *reservation* still needs the database and must happen at checkout.

No LLM is wired in yet. A language model can later handle parsing and phrasing in
`stylistTurn`, but its output must still go through `buildOutfits` and `priceOutfit`, so it
can never invent products, prices, sizes or stock.

## Prototype shortcuts (replace before launch)

- **Catalogue** is a static TS file (`src/lib/catalog.ts`, prices in integer cents CAD). Move it to PostgreSQL (Products / ProductVariants / Inventory).
- **Product images** are SVG illustrations generated from silhouette + colour (`ProductArt`). Replace them with photography.
- **Bag, wishlist, saved outfits, Style DNA and the stylist conversation** live in `localStorage`. Move them to accounts + the API.
- **Checkout** is disabled. It needs a payment provider (Stripe / Shopify Payments).
- **Return policy and artisan names** are marked "to be confirmed / added with consent".
