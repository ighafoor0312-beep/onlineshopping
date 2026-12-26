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

### Claude in the stylist (optional, server only)

With credentials configured, `POST /api/stylist` runs a hybrid pipeline
(`src/lib/stylist-llm.ts`, model `claude-opus-5-6`):

1. **Claude reads the message** into a structured `ParsedIntent` (occasion, styles,
   colours, budget, city, owned item, named product, follow-up modifiers) using structured
   outputs. It sees the previous turn for context and the catalogue's IDs and titles.
2. **The engine chooses the outfits.** `stylistTurn` → `buildOutfits` → `priceOutfit` picks
   products from the catalogue and checks stock and prices, the same path as without Claude.
   A product ID Claude invents is dropped, a sold-out one gets the usual "sold out" note,
   and an absurd budget is ignored.
3. **Claude explains the validated outfits:** the reply and one reason per item. It sees
   only the chosen items. Text that mentions a price, or an item that isn't in the outfit,
   is thrown away and the rule-written text stays.

If Claude is unavailable (no credentials, an error, a timeout, a refusal or output that
doesn't match the schema), each step falls back to the built-in rules and the shopper still
gets an answer. The response's `parsedBy` and `writtenBy` fields say which one ran. The
GitHub Pages build has no server, so it always uses the rules; the SDK never reaches the
browser.

Credentials and switches (server env, see `.env.example`):

```bash
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
STYLIST_LLM=on            # needed with `ant auth login`; on automatically when ANTHROPIC_API_KEY is set; "off" disables
STYLIST_LLM_EXPLAIN=off   # optional: Claude reads messages but the rules write the reply
```

Each stylist message makes two Claude requests at low effort, run one after the other, so
replies take a few seconds longer than with the rules alone. `claude-opus-5-6` requires
30-day data retention on the Anthropic org. Requests opt into server-side refusal fallback
(`fallbacks: "default"`).

## Prototype shortcuts (replace before launch)

- **Catalogue** is a static TS file (`src/lib/catalog.ts`, prices in integer cents CAD). Move it to PostgreSQL (Products / ProductVariants / Inventory).
- **Product images** are SVG illustrations generated from silhouette + colour (`ProductArt`). Replace them with photography.
- **Bag, wishlist, saved outfits, Style DNA and the stylist conversation** live in `localStorage`. Move them to accounts + the API.
- **Checkout** is disabled. It needs a payment provider (Stripe / Shopify Payments).
- **Return policy and artisan names** are marked "to be confirmed / added with consent".
