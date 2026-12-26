import Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it, vi } from "vitest";
import { getProduct } from "./catalog";
import { stylistTurn } from "./stylist";
import { STYLIST_MODEL, applyExplanation, llmEnabled, llmExplain, llmIntent, toParsedIntent, type LlmIntent } from "./stylist-llm";

vi.mock("./weather", () => ({ getForecast: vi.fn(async () => null) }));

const blank: LlmIntent = {
  occasion: null, styles: [], colour_families: [], fits: [], budget_cad: null, weather: null,
  city: null, day: "today", owned_item: null, product_id: null, swap_slot: null,
  show_another: false, more_casual: false, dressier: false, cheaper: false, different_colours: false, start_over: false,
};

function fakeClient(result: unknown) {
  const parse = vi.fn(async () => {
    if (result instanceof Error) throw result;
    return result;
  });
  return { client: { beta: { messages: { parse } } } as unknown as Pick<Anthropic, "beta">, parse };
}

describe("llmEnabled", () => {
  it("follows credentials and the STYLIST_LLM switch", () => {
    expect(llmEnabled({} as NodeJS.ProcessEnv)).toBe(false);
    expect(llmEnabled({ ANTHROPIC_API_KEY: "x" } as unknown as NodeJS.ProcessEnv)).toBe(true);
    expect(llmEnabled({ ANTHROPIC_API_KEY: "x", STYLIST_LLM: "off" } as unknown as NodeJS.ProcessEnv)).toBe(false);
    expect(llmEnabled({ STYLIST_LLM: "on" } as unknown as NodeJS.ProcessEnv)).toBe(true);
  });
});

describe("toParsedIntent", () => {
  it("drops invented product IDs and nonsense budgets", () => {
    const i = toParsedIntent({ ...blank, product_id: "silk-ballgown-9000", budget_cad: 3 });
    expect(i.productId).toBeUndefined();
    expect(i.budgetCents).toBeUndefined();
  });

  it("keeps real catalogue IDs and converts dollars to cents", () => {
    const i = toParsedIntent({ ...blank, product_id: "heritage-embroidered-dress", budget_cad: 180 });
    expect(i.productId).toBe("heritage-embroidered-dress");
    expect(i.budgetCents).toBe(18000);
  });

  it("labels an owned item", () => {
    const i = toParsedIntent({ ...blank, owned_item: { description: "my white wide-leg trousers", slot: "bottom", colour_family: "neutral" } });
    expect(i.owned).toEqual({ label: "Your white wide-leg trousers", slot: "bottom", family: "neutral" });
  });
});

describe("llmIntent", () => {
  it("sends the model, schema and fallback, and returns the intent", async () => {
    const { client, parse } = fakeClient({ stop_reason: "end_turn", parsed_output: { ...blank, occasion: "dinner", budget_cad: 200 } });
    const r = await llmIntent({ message: "something nice for a date, max 200" }, client);
    expect(r.intent?.occasion).toBe("dinner");
    expect(r.intent?.budgetCents).toBe(20000);
    const params = (parse.mock.calls[0] as unknown[])[0] as Record<string, unknown>;
    expect(params.model).toBe(STYLIST_MODEL);
    expect(params.fallbacks).toBe("default");
    expect(params.betas).toContain("server-side-fallback-2026-07-01");
  });

  it("gives up on a refusal or a schema failure", async () => {
    for (const stop_reason of ["refusal", "schema_enforcement_failed", "max_tokens"]) {
      const { client } = fakeClient({ stop_reason, parsed_output: null });
      const r = await llmIntent({ message: "hi" }, client);
      expect(r.intent).toBeNull();
    }
  });

  it("never throws on API or network errors", async () => {
    const { client } = fakeClient(new Error("socket hang up"));
    await expect(llmIntent({ message: "hi" }, client)).resolves.toEqual({ intent: null, reason: "socket hang up" });
  });

  it("includes the previous turn as context", async () => {
    const { client, parse } = fakeClient({ stop_reason: "end_turn", parsed_output: { ...blank, cheaper: true } });
    await llmIntent(
      { message: "too pricey", previous: { request: { occasion: "office", budgetCents: 30000 }, outfits: [{ productIds: [], name: "Tonal Office" }] } },
      client,
    );
    const params = (parse.mock.calls[0] as unknown[])[0] as { messages: { content: string }[] };
    expect(params.messages[0].content).toContain("Tonal Office");
    expect(params.messages[0].content).toContain("budget $300");
  });
});

describe("stylistTurn with Claude's intent", () => {
  it("builds around the product Claude named, with catalogue prices", async () => {
    const intent = toParsedIntent({ ...blank, occasion: "special", product_id: "heritage-embroidered-dress" });
    const turn = await stylistTurn({ message: "can you style that embroidered piece for Eid?" }, { intent });
    expect(turn.parsedBy).toBe("claude");
    expect(turn.outfits.length).toBeGreaterThan(0);
    for (const o of turn.outfits) {
      expect(o.items.map((i) => i.productId)).toContain("heritage-embroidered-dress");
      for (const item of o.items) expect(item.priceCents).toBe(getProduct(item.productId)!.priceCents);
    }
  });

  it("still refuses a sold-out piece Claude names, and offers an alternative", async () => {
    const intent = toParsedIntent({ ...blank, product_id: "heritage-mirror-vest" });
    const turn = await stylistTurn({ message: "the mirror vest please" }, { intent });
    expect(turn.notes.join(" ")).toMatch(/sold out/);
    expect(turn.outfits.flatMap((o) => o.items).some((i) => i.productId === "heritage-mirror-vest")).toBe(false);
  });

  it("falls back to the rules when there's no intent", async () => {
    const turn = await stylistTurn({ message: "dinner outfit under $200" });
    expect(turn.parsedBy).toBe("rules");
    expect(turn.request.occasion).toBe("dinner");
  });
});

describe("explanation", () => {
  it("rewrites text for real items only, and rejects prices", async () => {
    const turn = await stylistTurn({ message: "dinner outfit under $200" });
    const [a, b] = turn.outfits[0].items;
    const out = applyExplanation(turn, {
      message: "Two easy evening looks built on soft neutrals.",
      outfits: [
        {
          outfit_number: 1,
          reasons: [
            { product_id: a.productId, reason: "Its clean line keeps the look polished." },
            { product_id: b.productId, reason: "A steal at $40!" },
            { product_id: "made-up-item", reason: "Pairs beautifully." },
          ],
        },
      ],
    });
    expect(out.message).toBe("Two easy evening looks built on soft neutrals.");
    expect(out.outfits[0].items[0].reason).toBe("Its clean line keeps the look polished.");
    expect(out.outfits[0].items[1].reason).toBe(b.reason);
    // Products, prices and totals are untouched.
    expect(out.outfits.map((o) => o.items.map((i) => [i.productId, i.priceCents]))).toEqual(
      turn.outfits.map((o) => o.items.map((i) => [i.productId, i.priceCents])),
    );
    expect(out.outfits.map((o) => o.totalCents)).toEqual(turn.outfits.map((o) => o.totalCents));
  });

  it("only sends validated items to Claude", async () => {
    const turn = await stylistTurn({ message: "office outfit" });
    const { client, parse } = fakeClient({ stop_reason: "end_turn", parsed_output: { message: "x", outfits: [] } });
    await llmExplain({ message: "office outfit" }, turn, client);
    const content = ((parse.mock.calls[0] as unknown[])[0] as { messages: { content: string }[] }).messages[0].content;
    for (const id of turn.outfits.flatMap((o) => o.items.map((i) => i.productId))) expect(content).toContain(id);
    expect(content).not.toMatch(/\$\d/);
  });

  it("skips the call when there are no outfits", async () => {
    const { client, parse } = fakeClient({});
    const r = await llmExplain({ message: "x" }, { message: "", notes: [], outfits: [], request: {}, parsedBy: "rules", writtenBy: "rules" }, client);
    expect(r.explanation).toBeNull();
    expect(parse).not.toHaveBeenCalled();
  });
});
