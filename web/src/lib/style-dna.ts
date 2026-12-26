import type { ColourFamily, Fit, Occasion, Style } from "./catalog";

export interface StyleProfile {
  styles: Style[];
  colours: string[];
  occasions: Occasion[];
  fits: Fit[];
  budget: BudgetBand;
}

export type BudgetBand = "under-50" | "50-100" | "100-200" | "any";

export const STYLE_OPTIONS: { id: Style; label: string; hint: string }[] = [
  { id: "casual", label: "Casual", hint: "Easy, everyday pieces" },
  { id: "minimalist", label: "Minimalist", hint: "Clean lines, few details" },
  { id: "elegant", label: "Elegant", hint: "Fluid, refined, considered" },
  { id: "smart-casual", label: "Smart casual", hint: "Polished without trying" },
  { id: "streetwear", label: "Streetwear", hint: "Relaxed, boxy, sporty" },
  { id: "modest", label: "Modest", hint: "Longer lengths, layered" },
];

export const COLOUR_OPTIONS: { id: string; label: string; swatch: string; family: ColourFamily }[] = [
  { id: "black", label: "Black", swatch: "#1F1F1E", family: "neutral" },
  { id: "white", label: "White", swatch: "#FBFAF6", family: "neutral" },
  { id: "beige", label: "Beige", swatch: "#CDBB9F", family: "neutral" },
  { id: "brown", label: "Brown", swatch: "#5B4234", family: "neutral" },
  { id: "grey", label: "Grey", swatch: "#9C9C9A", family: "neutral" },
  { id: "olive", label: "Olive", swatch: "#6F735A", family: "earthy" },
  { id: "pastels", label: "Pastels", swatch: "#C9D3BC", family: "pastel" },
  { id: "other", label: "Deeper colours", swatch: "#6B2A31", family: "deep" },
];

export const OCCASION_OPTIONS: { id: Occasion; label: string }[] = [
  { id: "university", label: "Everyday university" },
  { id: "office", label: "Work & office" },
  { id: "weekend", label: "Weekend" },
  { id: "travel", label: "Travel" },
  { id: "special", label: "Special occasions" },
];

export const FIT_OPTIONS: { id: Fit; label: string; hint: string }[] = [
  { id: "relaxed", label: "Relaxed", hint: "Room to move" },
  { id: "regular", label: "Regular", hint: "Follows the body" },
  { id: "tailored", label: "Tailored", hint: "Sharp and structured" },
  { id: "oversized", label: "Oversized", hint: "Generous and boxy" },
];

export const BUDGET_OPTIONS: { id: BudgetBand; label: string; hint: string }[] = [
  { id: "under-50", label: "Under $50", hint: "per piece" },
  { id: "50-100", label: "$50 – $100", hint: "per piece" },
  { id: "100-200", label: "$100 – $200", hint: "per piece" },
  { id: "any", label: "No preference", hint: "show me everything" },
];

export const emptyProfile = (): StyleProfile => ({ styles: [], colours: [], occasions: [], fits: [], budget: "any" });

export const colourFamilies = (p: StyleProfile): ColourFamily[] => [
  ...new Set(p.colours.map((c) => COLOUR_OPTIONS.find((o) => o.id === c)?.family).filter((f): f is ColourFamily => !!f)),
];

const label = <T extends string>(opts: { id: T; label: string }[], id: T) => opts.find((o) => o.id === id)?.label ?? id;

export function summarise(p: StyleProfile) {
  const styles = p.styles.slice(0, 2).map((s) => label(STYLE_OPTIONS, s));
  const fam = colourFamilies(p);
  const palette =
    fam.length === 0 ? "Open to anything"
    : fam.length === 1 && fam[0] === "neutral" ? "Neutral"
    : fam.includes("neutral") && fam.includes("earthy") && fam.length === 2 ? "Neutral and earthy"
    : fam.includes("neutral") && fam.includes("pastel") && fam.length === 2 ? "Soft neutrals and pastels"
    : fam.length >= 3 ? "Varied palette"
    : fam.map((f) => f[0].toUpperCase() + f.slice(1)).join(" and ");
  const prefs: string[] = [];
  if (p.fits.includes("relaxed") || p.fits.includes("oversized")) prefs.push("comfort");
  if (p.styles.includes("minimalist")) prefs.push("simplicity");
  if (p.styles.includes("elegant") || p.fits.includes("tailored")) prefs.push("polish");
  if (p.styles.includes("modest")) prefs.push("coverage");
  prefs.push("versatility");
  return {
    style: styles.length ? styles.reverse().join(" ") : "Still exploring",
    palette,
    fit: p.fits.length ? p.fits.map((f) => label(FIT_OPTIONS, f)).join(", ") : "No preference",
    occasions: p.occasions.length ? p.occasions.map((o) => label(OCCASION_OPTIONS, o).replace("Everyday university", "University")).join(", ") : "All occasions",
    preferences: prefs.slice(0, 3).join(", ").replace(/^./, (c) => c.toUpperCase()),
    budget: label(BUDGET_OPTIONS, p.budget),
  };
}

export const isEmpty = (p: StyleProfile | null | undefined) =>
  !p || (!p.styles.length && !p.colours.length && !p.occasions.length && !p.fits.length && p.budget === "any");
