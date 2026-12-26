// Server only: imported by the /api/stylist route, never by client components.
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { CATEGORY_LABEL, PRODUCTS, getProduct, totalStock } from "./catalog";
import type { ParsedIntent, StylistInput, StylistTurn } from "./stylist";

// Claude reads the shopper's message (with the previous turn as context) and returns a
// ParsedIntent. That is all it does: it never picks the outfit, a price or a size.
// buildOutfits chooses products from the catalogue and toWire validates every item, so
// a wrong or invented answer here can only steer the search, never put a fake product,
// price or stock level in front of the shopper.

export const STYLIST_MODEL = "claude-opus-5-6";

/** Claude is used when credentials are configured on the server, unless STYLIST_LLM=off. */
export function llmEnabled(env: NodeJS.ProcessEnv = process.env) {
  const flag = env.STYLIST_LLM?.toLowerCase();
  if (flag === "off" || flag === "0" || flag === "false") return false;
  // "on" also covers credentials the SDK finds itself, such as an `ant auth login` profile.
  return flag === "on" || !!env.ANTHROPIC_API_KEY || !!env.ANTHROPIC_AUTH_TOKEN;
}

const OCCASIONS = ["university", "office", "weekend", "travel", "dinner", "special", "everyday"] as const;
const STYLES = ["minimalist", "casual", "elegant", "smart-casual", "streetwear", "modest"] as const;
const FAMILIES = ["neutral", "earthy", "pastel", "deep"] as const;
const FITS = ["relaxed", "regular", "tailored", "oversized"] as const;
const SLOTS = ["top", "bottom", "dress", "layer", "shoes", "bag", "accessory"] as const;

// Every field is required and nullable, so each possible answer has a place in the schema.
export const IntentSchema = z.object({
  occasion: z.enum(OCCASIONS).nullable(),
  styles: z.array(z.enum(STYLES)),
  colour_families: z.array(z.enum(FAMILIES)),
  fits: z.array(z.enum(FITS)),
  budget_cad: z.number().nullable(),
  weather: z.enum(["cold", "mild", "warm"]).nullable(),
  city: z.string().nullable(),
  day: z.enum(["today", "tomorrow"]),
  owned_item: z
    .object({
      description: z.string(),
      slot: z.enum(SLOTS),
      colour_family: z.enum(FAMILIES),
    })
    .nullable(),
  product_id: z.string().nullable(),
  swap_slot: z.enum(SLOTS).nullable(),
  show_another: z.boolean(),
  more_casual: z.boolean(),
  dressier: z.boolean(),
  cheaper: z.boolean(),
  different_colours: z.boolean(),
  start_over: z.boolean(),
});
export type LlmIntent = z.infer<typeof IntentSchema>;

const CATALOGUE = PRODUCTS.map(
  (p) => `- ${p.id}: ${p.title} (${p.colour}, ${CATEGORY_LABEL[p.category]})${totalStock(p) === 0 ? " [sold out]" : ""}`,
).join("\n");

// Static, so it stays the same byte-for-byte across requests.
const SYSTEM = `You read messages sent to the personal stylist of a women's fashion shop in Canada and turn each one into search filters. You don't reply to the shopper and you don't choose products: a separate engine builds outfits from the filters you return.

Fill every field from what the latest message says. Leave a field null, false or empty when the message doesn't say it; never fill one from the shopper's profile or from the previous turn, because the engine already carries those forward.

Field notes:
- occasion: the event the outfit is for. "class", "lecture" or "campus" is university; "work", "meeting" or "interview" is office; "date", "restaurant" or "night out" is dinner; weddings, Eid, nikah, parties and galas are special; "errands" or "daily" is everyday.
- styles, colour_families, fits: only words the shopper used or clearly meant. Colours map to families: black, white, cream, beige, grey, brown, camel and ivory are neutral; olive, rust, terracotta and khaki are earthy; sage, blush and lilac are pastel; burgundy, emerald, green and red are deep.
- budget_cad: the spending limit in Canadian dollars for the whole outfit, as a number ("under $150" is 150).
- weather: only when the shopper describes it ("it's freezing", "hot day"). If they name a place instead, put it in city and leave weather null: the engine looks up the real forecast.
- city: a city the shopper names for the forecast, spelled as a place name ("Toronto", "St. John's").
- day: "tomorrow" only when the outfit is for tomorrow.
- owned_item: a piece the shopper already owns and wants to build around ("I have white wide-leg trousers"). description is a short label such as "white wide-leg trousers".
- product_id: when the shopper names a specific piece from the catalogue below, its id, copied exactly. Choose it even if it is sold out (the engine handles that). Null if no catalogue piece is named.
- swap_slot: when the shopper wants to change one kind of piece in the outfits already shown ("different shoes", "swap the bag").
- show_another: they want different outfits for the same request ("show me another", "something else").
- more_casual / dressier: they want the previous outfits less or more formal.
- cheaper: they want lower-priced outfits than the previous ones, without naming a number.
- different_colours: they want a different palette from the previous outfits.
- start_over: they want to drop everything said so far and begin again.

Catalogue:
${CATALOGUE}`;

function context(input: StylistInput) {
  const prev = input.previous;
  if (!prev) return "This is the first message of the conversation.";
  const r = prev.request;
  const parts = [
    r.occasion && `occasion ${r.occasion}`,
    r.budgetCents && `budget $${r.budgetCents / 100}`,
    r.weather && `weather ${r.weather}`,
    r.colours?.length && `colours ${r.colours.join(", ")}`,
    r.owned && `built around ${r.owned.label.toLowerCase()}`,
  ].filter(Boolean);
  const names = prev.outfits.map((o) => o.name).filter(Boolean);
  return `The stylist has already shown ${prev.outfits.length} outfit(s)${names.length ? ` (${names.join(", ")})` : ""} for: ${parts.join("; ") || "no particular filters"}.`;
}

/** Converts Claude's answer into a ParsedIntent, dropping anything that doesn't check out. */
export function toParsedIntent(x: LlmIntent): ParsedIntent {
  const budget = x.budget_cad != null && Number.isFinite(x.budget_cad) ? Math.round(x.budget_cad) * 100 : undefined;
  const city = x.city?.trim().slice(0, 60) || undefined;
  return {
    occasion: x.occasion ?? undefined,
    styles: [...new Set(x.styles)],
    colours: [...new Set(x.colour_families)],
    fits: [...new Set(x.fits)],
    // Ignore nonsense budgets rather than build around them.
    budgetCents: budget && budget >= 1000 && budget <= 1_000_000 ? budget : undefined,
    weather: x.weather ?? undefined,
    city,
    day: x.day,
    owned: x.owned_item
      ? {
          label: `Your ${x.owned_item.description.trim().replace(/^(your|my|a|an)\s+/i, "").slice(0, 60)}`,
          slot: x.owned_item.slot,
          family: x.owned_item.colour_family,
        }
      : undefined,
    // Only a real catalogue ID survives.
    productId: x.product_id && getProduct(x.product_id) ? x.product_id : undefined,
    swapSlot: x.swap_slot ?? undefined,
    another: x.show_another,
    casualer: x.more_casual,
    dressier: x.dressier,
    cheaper: x.cheaper,
    newColours: x.different_colours,
    startOver: x.start_over,
  };
}

let client: Anthropic | undefined;
const getClient = () =>
  (client ??= new Anthropic({
    // A chat reply shouldn't hang: give up quickly and let the rules take over.
    timeout: 15_000,
    maxRetries: 1,
  }));

export type IntentResult = { intent: ParsedIntent } | { intent: null; reason: string };

/** Asks Claude for the intent. Never throws: on any failure, returns a reason instead. */
export async function llmIntent(input: StylistInput, anthropic: Pick<Anthropic, "beta"> = getClient()): Promise<IntentResult> {
  try {
    const response = await anthropic.beta.messages.parse({
      model: STYLIST_MODEL,
      max_tokens: 4000,
      // Extraction is a small, latency-sensitive task.
      output_config: { effort: "low", format: betaZodOutputFormat(IntentSchema) },
      // If a safety classifier declines, retry on the model Anthropic recommends.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: `${context(input)}\n\nLatest message from the shopper:\n<message>\n${input.message.slice(0, 500)}\n</message>`,
        },
      ],
    });
    if (response.stop_reason !== "end_turn" || !response.parsed_output) {
      return { intent: null, reason: `stop_reason ${response.stop_reason}` };
    }
    return { intent: toParsedIntent(response.parsed_output) };
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) return { intent: null, reason: "authentication failed" };
    if (error instanceof Anthropic.RateLimitError) return { intent: null, reason: "rate limited" };
    if (error instanceof Anthropic.APIError) return { intent: null, reason: `API error ${error.status ?? ""}`.trim() };
    // Includes JSON that doesn't match the schema, timeouts and network failures.
    return { intent: null, reason: error instanceof Error ? error.message : "unknown error" };
  }
}

// ——— Explanation
// After the engine has chosen and validated the outfits, Claude rewrites the reply and the
// one-line reason for each item. It sees only the validated items, it can't add or remove
// any, and text that names a price or an item that isn't in the outfit is thrown away
// (the rule-written text stays).

const ExplanationSchema = z.object({
  message: z.string(),
  outfits: z.array(
    z.object({
      outfit_number: z.number(),
      reasons: z.array(z.object({ product_id: z.string(), reason: z.string() })),
    }),
  ),
});
export type LlmExplanation = z.infer<typeof ExplanationSchema>;

const EXPLAIN_SYSTEM = `You are the voice of NURA's personal stylist, for a women's fashion shop in Canada. The outfits below were already chosen from the shop's stock; your job is only to explain them.

Write:
- message: one or two short sentences answering the shopper, in a warm, plain, confident tone. Say what the outfits are for and what ties them together. Don't list the pieces, don't greet, don't ask questions, and don't mention prices, sizes, stock or the weather: the page shows those separately.
- reasons: for each item of each outfit, one sentence (at most 18 words) on why that piece works in that outfit, such as how its colour, shape or fabric relates to the other pieces or to the occasion. Use the product_id exactly as given. Don't give the price.

Only describe the items listed. Don't suggest other products.`;

const PRICE_RE = /(\$|\bcad\b|\bdollars?\b)/i;
const clean = (s: string, max: number) => {
  const t = s.replace(/\s+/g, " ").trim();
  return t && t.length <= max && !PRICE_RE.test(t) ? t : undefined;
};

/** Applies Claude's text to a turn, keeping the rule-written text wherever Claude's doesn't check out. */
export function applyExplanation<T extends { message: string; outfits: { items: { productId: string; reason: string }[] }[] }>(
  turn: T,
  x: LlmExplanation,
): T {
  return {
    ...turn,
    message: clean(x.message, 400) ?? turn.message,
    outfits: turn.outfits.map((o, i) => {
      const reasons = x.outfits.find((e) => e.outfit_number === i + 1)?.reasons ?? [];
      return {
        ...o,
        items: o.items.map((it) => {
          const r = reasons.find((e) => e.product_id === it.productId);
          return { ...it, reason: (r && clean(r.reason, 200)) ?? it.reason };
        }),
      };
    }),
  };
}

export type ExplainResult = { explanation: LlmExplanation } | { explanation: null; reason: string };

export async function llmExplain(
  input: StylistInput,
  turn: StylistTurn,
  anthropic: Pick<Anthropic, "beta"> = getClient(),
): Promise<ExplainResult> {
  if (!turn.outfits.length) return { explanation: null, reason: "no outfits" };
  const outfits = turn.outfits
    .map((o, i) => {
      const items = o.items.map((it) => {
        const p = getProduct(it.productId)!;
        return `  - ${it.productId}: ${p.title}, ${p.colour}, ${p.material} (${it.slot})`;
      });
      const owned = o.owned ? `\n  - (the shopper's own) ${o.owned.label.replace(/^Your /, "")}` : "";
      return `Outfit ${i + 1}, "${o.name}":\n${items.join("\n")}${owned}`;
    })
    .join("\n\n");
  const r = turn.request;
  const brief = [
    r.occasion && `occasion: ${r.occasion}`,
    r.styles?.length && `styles: ${r.styles.join(", ")}`,
    r.weather && `weather: ${r.weather}`,
    r.formality && (r.formality > 0 ? "a little dressier than before" : "more relaxed than before"),
  ].filter(Boolean);
  try {
    const response = await anthropic.beta.messages.parse({
      model: STYLIST_MODEL,
      max_tokens: 6000,
      output_config: { effort: "low", format: betaZodOutputFormat(ExplanationSchema) },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: EXPLAIN_SYSTEM,
      messages: [
        {
          role: "user",
          content:
            `The shopper wrote:\n<message>\n${input.message.slice(0, 500)}\n</message>\n\n` +
            `What the engine looked for: ${brief.join("; ") || "nothing specific"}.\n\n${outfits}`,
        },
      ],
    });
    if (response.stop_reason !== "end_turn" || !response.parsed_output) {
      return { explanation: null, reason: `stop_reason ${response.stop_reason}` };
    }
    return { explanation: response.parsed_output };
  } catch (error) {
    if (error instanceof Anthropic.APIError) return { explanation: null, reason: `API error ${error.status ?? ""}`.trim() };
    return { explanation: null, reason: error instanceof Error ? error.message : "unknown error" };
  }
}
