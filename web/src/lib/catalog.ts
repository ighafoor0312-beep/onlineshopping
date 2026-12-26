// Sample catalogue. In production this comes from PostgreSQL (Products,
// ProductVariants, Inventory). Prices are integer cents, CAD.

export const BRAND = "NURA"; // placeholder working name — replace with the final brand

export type Category =
  | "tops"
  | "shirts"
  | "trousers"
  | "jeans"
  | "dresses"
  | "skirts"
  | "knitwear"
  | "jackets"
  | "shoes"
  | "bags"
  | "accessories";

export type Slot = "top" | "bottom" | "dress" | "layer" | "shoes" | "bag" | "accessory";

export type Style = "casual" | "minimalist" | "elegant" | "smart-casual" | "streetwear" | "modest";
export type Occasion = "university" | "office" | "weekend" | "travel" | "dinner" | "special" | "everyday";
export type Fit = "relaxed" | "regular" | "tailored" | "oversized";
export type ColourFamily = "neutral" | "earthy" | "pastel" | "deep";

export type Silhouette =
  | "shirt" | "tee" | "blouse" | "tunic" | "cardigan" | "blazer" | "coat" | "jacket" | "vest"
  | "wide-trouser" | "straight-jean" | "cargo" | "pleated-skirt" | "maxi-skirt"
  | "shirt-dress" | "slip-dress" | "knit-dress" | "heritage-dress"
  | "sneaker" | "loafer" | "boot" | "sandal" | "shoulder-bag" | "tote" | "scarf" | "heritage-scarf";

export type Collection =
  | "everyday-essentials"
  | "minimalist-chic"
  | "casual-weekend"
  | "modern-modest"
  | "accessories"
  | "afghan-heritage";

export interface Product {
  id: string;
  title: string;
  category: Category;
  silhouette: Silhouette;
  colour: string;
  hex: string;
  family: ColourFamily;
  styles: Style[];
  occasions: Occasion[];
  fit: Fit;
  warmth: 0 | 1 | 2; // 0 light, 1 mid layer, 2 outerwear / warm
  priceCents: number;
  material: string;
  care: string[];
  description: string;
  fitNote: string;
  stock: Record<string, number>; // size -> units
  measurements?: { label: string; values: Record<string, string> }[];
  collection: Collection;
  isNew?: boolean;
  story?: { craft: string; inspiration: string; maker: string };
}

const APPAREL = ["XS", "S", "M", "L", "XL"];
const sizes = (...units: number[]) =>
  Object.fromEntries(APPAREL.map((s, i) => [s, units[i] ?? 0]));
const shoeSizes = (...units: number[]) =>
  Object.fromEntries(["6", "7", "8", "9", "10"].map((s, i) => [s, units[i] ?? 0]));
const oneSize = (n: number) => ({ "One size": n });

const topMeasure = (chest: number[], length: number[]) => [
  { label: "Chest width (cm)", values: Object.fromEntries(APPAREL.map((s, i) => [s, String(chest[i])])) },
  { label: "Body length (cm)", values: Object.fromEntries(APPAREL.map((s, i) => [s, String(length[i])])) },
];
const bottomMeasure = (waist: number[], inseam: number) => [
  { label: "Waist (cm)", values: Object.fromEntries(APPAREL.map((s, i) => [s, String(waist[i])])) },
  { label: "Inseam (cm)", values: Object.fromEntries(APPAREL.map((s) => [s, String(inseam)])) },
];

const COTTON_CARE = ["Machine wash cold", "Do not tumble dry", "Warm iron"];
const KNIT_CARE = ["Hand wash cold", "Dry flat", "Do not wring"];
const DRY_CARE = ["Dry clean recommended", "Steam to refresh"];

export const PRODUCTS: Product[] = [
  // ——— Tops & shirts
  {
    id: "white-poplin-shirt", title: "Cotton Poplin Shirt", category: "shirts", silhouette: "shirt",
    colour: "White", hex: "#FBFAF6", family: "neutral",
    styles: ["minimalist", "smart-casual", "casual"], occasions: ["university", "office", "everyday", "travel"],
    fit: "relaxed", warmth: 0, priceCents: 3500, material: "100% organic cotton poplin", care: COTTON_CARE,
    description: "A crisp, relaxed shirt with a dropped shoulder and a clean placket. The piece most outfits start from.",
    fitNote: "Relaxed through the body. Take your usual size; size down for a closer fit.",
    stock: sizes(4, 9, 12, 7, 3), measurements: topMeasure([54, 56, 58, 61, 64], [70, 71, 72, 73, 74]),
    collection: "everyday-essentials", isNew: true,
  },
  {
    id: "ivory-satin-blouse", title: "Satin Blouse", category: "tops", silhouette: "blouse",
    colour: "Ivory", hex: "#EFE7D6", family: "neutral",
    styles: ["elegant", "smart-casual"], occasions: ["office", "dinner", "special"],
    fit: "regular", warmth: 0, priceCents: 5800, material: "Recycled polyester satin", care: ["Hand wash cold", "Cool iron on reverse"],
    description: "Fluid satin with a soft sheen and a concealed button front. Dresses up trousers or a midi skirt.",
    fitNote: "Regular fit with a slightly longer back hem.",
    stock: sizes(2, 5, 6, 4, 0), measurements: topMeasure([50, 52, 54, 57, 60], [64, 65, 66, 67, 68]),
    collection: "minimalist-chic",
  },
  {
    id: "black-rib-tee", title: "Ribbed Cotton Tee", category: "tops", silhouette: "tee",
    colour: "Black", hex: "#1F1F1E", family: "neutral",
    styles: ["casual", "minimalist", "streetwear"], occasions: ["university", "weekend", "everyday", "travel"],
    fit: "regular", warmth: 0, priceCents: 2400, material: "95% cotton, 5% elastane rib", care: COTTON_CARE,
    description: "A fine-rib tee with a close neckline. Layers under everything.",
    fitNote: "Regular fit with stretch.",
    stock: sizes(8, 14, 16, 10, 6), measurements: topMeasure([44, 46, 48, 51, 54], [58, 59, 60, 61, 62]),
    collection: "everyday-essentials",
  },
  {
    id: "oatmeal-boxy-tee", title: "Heavyweight Boxy Tee", category: "tops", silhouette: "tee",
    colour: "Oatmeal", hex: "#D9CDB8", family: "neutral",
    styles: ["casual", "streetwear"], occasions: ["university", "weekend", "everyday"],
    fit: "oversized", warmth: 0, priceCents: 2200, material: "100% cotton jersey, 240 gsm", care: COTTON_CARE,
    description: "Thick jersey, a boxy body and a slightly cropped length.",
    fitNote: "Oversized. Size down for a regular fit.",
    stock: sizes(5, 8, 9, 6, 4), measurements: topMeasure([58, 60, 62, 65, 68], [60, 61, 62, 63, 64]),
    collection: "casual-weekend", isNew: true,
  },
  {
    id: "sage-linen-shirt", title: "Linen Camp Shirt", category: "shirts", silhouette: "shirt",
    colour: "Sage", hex: "#B9C2A8", family: "pastel",
    styles: ["casual", "minimalist"], occasions: ["weekend", "travel", "everyday"],
    fit: "relaxed", warmth: 0, priceCents: 4600, material: "100% European linen", care: COTTON_CARE,
    description: "Washed linen in a soft sage. Breathable, easy, made for warm days.",
    fitNote: "Relaxed fit, boxy shoulder.",
    stock: sizes(3, 6, 6, 5, 2), measurements: topMeasure([55, 57, 59, 62, 65], [68, 69, 70, 71, 72]),
    collection: "casual-weekend",
  },
  {
    id: "olive-long-tunic", title: "Long Tunic Top", category: "tops", silhouette: "tunic",
    colour: "Olive", hex: "#6F735A", family: "earthy",
    styles: ["modest", "casual", "minimalist"], occasions: ["everyday", "university", "office"],
    fit: "relaxed", warmth: 0, priceCents: 5200, material: "Cotton–viscose twill", care: COTTON_CARE,
    description: "A hip-covering tunic with side slits and long sleeves. Pairs with wide trousers or straight jeans.",
    fitNote: "Relaxed, long-line. True to size.",
    stock: sizes(3, 7, 8, 6, 4), measurements: topMeasure([54, 56, 58, 61, 64], [86, 87, 88, 89, 90]),
    collection: "modern-modest",
  },
  // ——— Bottoms
  {
    id: "beige-wide-trousers", title: "Wide-Leg Trousers", category: "trousers", silhouette: "wide-trouser",
    colour: "Beige", hex: "#CDBB9F", family: "neutral",
    styles: ["minimalist", "smart-casual", "modest", "casual"], occasions: ["university", "office", "everyday", "travel"],
    fit: "relaxed", warmth: 0, priceCents: 5500, material: "Cotton–Tencel™ twill", care: COTTON_CARE,
    description: "High-rise, full-length and fluid. An elastic back waist keeps them comfortable all day.",
    fitNote: "Relaxed leg. True to size.",
    stock: sizes(4, 10, 11, 8, 5), measurements: bottomMeasure([64, 68, 72, 77, 82], 80),
    collection: "everyday-essentials", isNew: true,
  },
  {
    id: "charcoal-tailored-trousers", title: "Tailored Straight Trousers", category: "trousers", silhouette: "wide-trouser",
    colour: "Charcoal", hex: "#45464A", family: "neutral",
    styles: ["smart-casual", "elegant", "minimalist"], occasions: ["office", "dinner"],
    fit: "tailored", warmth: 0, priceCents: 6800, material: "Recycled wool blend", care: DRY_CARE,
    description: "Pressed creases, a straight leg and a clean front. Office-ready.",
    fitNote: "Tailored. If between sizes, size up.",
    stock: sizes(2, 6, 7, 5, 3), measurements: bottomMeasure([63, 67, 71, 76, 81], 79),
    collection: "minimalist-chic",
  },
  {
    id: "midblue-straight-jeans", title: "Straight Jeans", category: "jeans", silhouette: "straight-jean",
    colour: "Mid blue", hex: "#6F86A3", family: "neutral",
    styles: ["casual", "streetwear", "minimalist"], occasions: ["university", "weekend", "everyday", "travel"],
    fit: "regular", warmth: 0, priceCents: 6200, material: "100% cotton rigid denim, 12 oz", care: ["Wash inside out, cold", "Line dry"],
    description: "A high-rise straight leg in rigid denim that softens with wear.",
    fitNote: "Regular fit. Rigid denim; true to size.",
    stock: sizes(3, 8, 9, 7, 4), measurements: bottomMeasure([64, 68, 72, 77, 82], 78),
    collection: "casual-weekend",
  },
  {
    id: "washed-black-jeans", title: "Washed Black Jeans", category: "jeans", silhouette: "straight-jean",
    colour: "Washed black", hex: "#2E2F33", family: "neutral",
    styles: ["casual", "streetwear"], occasions: ["university", "weekend", "everyday", "dinner"],
    fit: "regular", warmth: 0, priceCents: 6200, material: "98% cotton, 2% elastane denim", care: ["Wash inside out, cold", "Line dry"],
    description: "Straight-leg jeans in a soft washed black.",
    fitNote: "Regular fit with light stretch.",
    stock: sizes(0, 5, 6, 4, 2), measurements: bottomMeasure([64, 68, 72, 77, 82], 78),
    collection: "casual-weekend",
  },
  {
    id: "camel-pleated-skirt", title: "Pleated Midi Skirt", category: "skirts", silhouette: "pleated-skirt",
    colour: "Camel", hex: "#B48A5E", family: "earthy",
    styles: ["modest", "elegant", "smart-casual"], occasions: ["office", "dinner", "everyday"],
    fit: "regular", warmth: 0, priceCents: 4900, material: "Recycled polyester crepe", care: ["Hand wash cold", "Hang to dry"],
    description: "Sunray pleats that move as you walk. Falls below the knee.",
    fitNote: "Elastic waist. True to size.",
    stock: sizes(2, 6, 6, 5, 3), measurements: bottomMeasure([62, 66, 70, 75, 80], 0).slice(0, 1),
    collection: "modern-modest",
  },
  {
    id: "black-satin-maxi-skirt", title: "Satin Maxi Skirt", category: "skirts", silhouette: "maxi-skirt",
    colour: "Black", hex: "#1D1D1F", family: "neutral",
    styles: ["modest", "elegant"], occasions: ["dinner", "special"],
    fit: "regular", warmth: 0, priceCents: 5800, material: "Recycled satin", care: ["Hand wash cold", "Cool iron on reverse"],
    description: "A bias-cut ankle-length skirt with a soft sheen.",
    fitNote: "Regular fit, elastic back.",
    stock: sizes(2, 4, 5, 3, 2),
    collection: "modern-modest",
  },
  {
    id: "olive-utility-trousers", title: "Utility Trousers", category: "trousers", silhouette: "cargo",
    colour: "Olive", hex: "#6B6E50", family: "earthy",
    styles: ["streetwear", "casual"], occasions: ["weekend", "travel", "university"],
    fit: "relaxed", warmth: 0, priceCents: 5400, material: "Cotton ripstop", care: COTTON_CARE,
    description: "Relaxed trousers with patch pockets and adjustable hems.",
    fitNote: "Relaxed fit. True to size.",
    stock: sizes(3, 5, 6, 5, 3), measurements: bottomMeasure([64, 68, 72, 77, 82], 79),
    collection: "casual-weekend",
  },
  // ——— Dresses
  {
    id: "taupe-shirt-dress", title: "Belted Shirt Dress", category: "dresses", silhouette: "shirt-dress",
    colour: "Taupe", hex: "#A8998A", family: "neutral",
    styles: ["minimalist", "modest", "smart-casual"], occasions: ["office", "everyday", "dinner"],
    fit: "regular", warmth: 0, priceCents: 7800, material: "Cotton–linen blend", care: COTTON_CARE,
    description: "A midi shirt dress with long sleeves and a self-tie belt.",
    fitNote: "Regular fit. Belt to define the waist.",
    stock: sizes(2, 5, 6, 4, 2), measurements: topMeasure([52, 54, 56, 59, 62], [118, 119, 120, 121, 122]),
    collection: "minimalist-chic", isNew: true,
  },
  {
    id: "black-slip-dress", title: "Bias Slip Dress", category: "dresses", silhouette: "slip-dress",
    colour: "Black", hex: "#1C1C1D", family: "neutral",
    styles: ["elegant", "minimalist"], occasions: ["dinner", "special"],
    fit: "regular", warmth: 0, priceCents: 7200, material: "Recycled satin", care: ["Hand wash cold"],
    description: "A bias-cut slip dress with adjustable straps. Layer a knit over it for cooler evenings.",
    fitNote: "Skims the body. True to size.",
    stock: sizes(1, 4, 4, 3, 0),
    collection: "minimalist-chic",
  },
  {
    id: "grey-knit-dress", title: "Knit Midi Dress", category: "dresses", silhouette: "knit-dress",
    colour: "Grey melange", hex: "#9C9C9A", family: "neutral",
    styles: ["minimalist", "casual", "modest"], occasions: ["everyday", "travel", "office"],
    fit: "relaxed", warmth: 1, priceCents: 8400, material: "Merino–cotton blend knit", care: KNIT_CARE,
    description: "A soft rib-knit dress with long sleeves. Warm enough for cooler days.",
    fitNote: "Relaxed fit. True to size.",
    stock: sizes(2, 4, 5, 4, 2),
    collection: "minimalist-chic",
  },
  // ——— Layers
  {
    id: "oat-cardigan", title: "Fine-Knit Cardigan", category: "knitwear", silhouette: "cardigan",
    colour: "Oat", hex: "#D6C8AF", family: "neutral",
    styles: ["minimalist", "casual", "modest", "smart-casual"], occasions: ["university", "office", "everyday", "travel"],
    fit: "relaxed", warmth: 1, priceCents: 4800, material: "Cotton–merino blend", care: KNIT_CARE,
    description: "A lightweight V-neck cardigan to carry from morning to evening.",
    fitNote: "Relaxed fit. True to size.",
    stock: sizes(4, 8, 9, 6, 3), measurements: topMeasure([52, 54, 56, 59, 62], [62, 63, 64, 65, 66]),
    collection: "everyday-essentials",
  },
  {
    id: "chocolate-cardigan", title: "Chunky Cardigan", category: "knitwear", silhouette: "cardigan",
    colour: "Chocolate", hex: "#5B4234", family: "neutral",
    styles: ["casual", "minimalist", "modest"], occasions: ["university", "weekend", "everyday"],
    fit: "oversized", warmth: 2, priceCents: 5200, material: "Wool–alpaca blend", care: KNIT_CARE,
    description: "A thick, warm knit with horn-look buttons.",
    fitNote: "Oversized. Size down for a regular fit.",
    stock: sizes(2, 5, 6, 4, 2),
    collection: "casual-weekend",
  },
  {
    id: "beige-trench", title: "Classic Trench Coat", category: "jackets", silhouette: "coat",
    colour: "Stone", hex: "#C3B293", family: "neutral",
    styles: ["minimalist", "smart-casual", "elegant", "modest"], occasions: ["office", "travel", "everyday", "dinner"],
    fit: "relaxed", warmth: 2, priceCents: 14500, material: "Water-repellent cotton gabardine", care: DRY_CARE,
    description: "A double-breasted trench with a storm flap and tie belt.",
    fitNote: "Relaxed, room for layering.",
    stock: sizes(1, 3, 4, 3, 1),
    collection: "minimalist-chic",
  },
  {
    id: "black-relaxed-blazer", title: "Relaxed Blazer", category: "jackets", silhouette: "blazer",
    colour: "Black", hex: "#222223", family: "neutral",
    styles: ["smart-casual", "elegant", "minimalist"], occasions: ["office", "dinner", "special"],
    fit: "relaxed", warmth: 1, priceCents: 11000, material: "Recycled wool blend", care: DRY_CARE,
    description: "Soft shoulders, a single button and a slightly longer cut.",
    fitNote: "Relaxed. Take your usual size.",
    stock: sizes(1, 4, 5, 3, 2),
    collection: "minimalist-chic", isNew: true,
  },
  {
    id: "ecru-denim-jacket", title: "Ecru Denim Jacket", category: "jackets", silhouette: "jacket",
    colour: "Ecru", hex: "#E6DDCB", family: "neutral",
    styles: ["casual", "streetwear"], occasions: ["weekend", "university", "travel"],
    fit: "oversized", warmth: 1, priceCents: 7800, material: "100% cotton denim", care: ["Wash cold", "Line dry"],
    description: "A boxy undyed denim jacket.",
    fitNote: "Oversized. Size down for a closer fit.",
    stock: sizes(2, 4, 4, 3, 1),
    collection: "casual-weekend",
  },
  {
    id: "camel-wool-coat", title: "Wool Wrap Coat", category: "jackets", silhouette: "coat",
    colour: "Camel", hex: "#A87E55", family: "earthy",
    styles: ["elegant", "minimalist", "modest"], occasions: ["office", "everyday", "dinner", "special"],
    fit: "relaxed", warmth: 2, priceCents: 18900, material: "70% recycled wool, 30% polyamide", care: DRY_CARE,
    description: "A belted wrap coat for Canadian winters. Pair it with a scarf.",
    fitNote: "Relaxed. Fits over knitwear.",
    stock: sizes(1, 3, 3, 2, 1),
    collection: "minimalist-chic",
  },
  // ——— Shoes
  {
    id: "white-leather-sneakers", title: "Leather Court Sneakers", category: "shoes", silhouette: "sneaker",
    colour: "White", hex: "#F4F2EC", family: "neutral",
    styles: ["casual", "minimalist", "streetwear", "smart-casual"], occasions: ["university", "weekend", "everyday", "travel", "office"],
    fit: "regular", warmth: 0, priceCents: 6500, material: "Leather upper, rubber sole", care: ["Wipe clean"],
    description: "Low-profile sneakers on a cushioned rubber sole.",
    fitNote: "True to size.",
    stock: shoeSizes(4, 7, 8, 6, 3),
    collection: "accessories",
  },
  {
    id: "black-loafers", title: "Leather Loafers", category: "shoes", silhouette: "loafer",
    colour: "Black", hex: "#1E1E1E", family: "neutral",
    styles: ["smart-casual", "elegant", "minimalist", "modest"], occasions: ["office", "dinner", "everyday", "university"],
    fit: "regular", warmth: 0, priceCents: 8500, material: "Polished leather", care: ["Polish regularly"],
    description: "Penny loafers on a slim lug sole.",
    fitNote: "Runs slightly large. Consider half a size down.",
    stock: shoeSizes(2, 5, 5, 4, 2),
    collection: "accessories",
  },
  {
    id: "tan-strap-sandals", title: "Strap Sandals", category: "shoes", silhouette: "sandal",
    colour: "Tan", hex: "#B9875A", family: "earthy",
    styles: ["casual", "minimalist", "elegant"], occasions: ["weekend", "travel", "dinner"],
    fit: "regular", warmth: 0, priceCents: 5500, material: "Vegetable-tanned leather", care: ["Keep dry"],
    description: "Flat sandals with soft crossover straps.",
    fitNote: "True to size.",
    stock: shoeSizes(2, 4, 4, 3, 1),
    collection: "accessories",
  },
  {
    id: "brown-ankle-boots", title: "Ankle Boots", category: "shoes", silhouette: "boot",
    colour: "Brown", hex: "#5A3F2E", family: "neutral",
    styles: ["casual", "minimalist", "smart-casual", "modest"], occasions: ["university", "office", "everyday", "weekend", "dinner"],
    fit: "regular", warmth: 2, priceCents: 12000, material: "Suede upper, rubber sole", care: ["Suede protector spray"],
    description: "Pull-on suede boots with a low block heel and a grip sole for winter.",
    fitNote: "True to size.",
    stock: shoeSizes(1, 3, 4, 3, 1),
    collection: "accessories",
  },
  // ——— Bags & accessories
  {
    id: "black-shoulder-bag", title: "Minimal Shoulder Bag", category: "bags", silhouette: "shoulder-bag",
    colour: "Black", hex: "#232323", family: "neutral",
    styles: ["minimalist", "smart-casual", "elegant", "casual"], occasions: ["university", "office", "everyday", "dinner", "special"],
    fit: "regular", warmth: 0, priceCents: 5800, material: "Recycled vegan leather", care: ["Wipe clean"],
    description: "A structured shoulder bag that fits a phone, wallet and small notebook.",
    fitNote: "W 26 × H 18 × D 8 cm. Adjustable strap.",
    stock: oneSize(14),
    collection: "accessories",
  },
  {
    id: "ecru-canvas-tote", title: "Canvas Tote", category: "bags", silhouette: "tote",
    colour: "Ecru", hex: "#E3D9C4", family: "neutral",
    styles: ["casual", "minimalist", "streetwear"], occasions: ["university", "weekend", "travel", "everyday"],
    fit: "regular", warmth: 0, priceCents: 3200, material: "Heavy organic cotton canvas", care: ["Spot clean"],
    description: "A roomy tote that takes a 14-inch laptop.",
    fitNote: "W 40 × H 38 × D 12 cm.",
    stock: oneSize(20),
    collection: "accessories",
  },
  {
    id: "cream-wool-scarf", title: "Wool Scarf", category: "accessories", silhouette: "scarf",
    colour: "Cream", hex: "#EEE6D6", family: "neutral",
    styles: ["minimalist", "casual", "elegant", "modest"], occasions: ["everyday", "university", "office", "travel"],
    fit: "regular", warmth: 2, priceCents: 3800, material: "100% lambswool", care: KNIT_CARE,
    description: "A long, soft scarf with fringed ends.",
    fitNote: "190 × 35 cm.",
    stock: oneSize(10),
    collection: "accessories",
  },
  // ——— Afghan Heritage
  {
    id: "heritage-embroidered-dress", title: "Khamak Embroidered Dress", category: "dresses", silhouette: "heritage-dress",
    colour: "Deep green", hex: "#2F4A3E", family: "deep",
    styles: ["modest", "elegant"], occasions: ["special", "dinner"],
    fit: "relaxed", warmth: 0, priceCents: 24000, material: "Cotton voile, silk-thread embroidery", care: DRY_CARE,
    description: "A full-length dress with a hand-embroidered yoke and cuffs.",
    fitNote: "Relaxed with a flared skirt. True to size.",
    stock: sizes(0, 2, 2, 1, 0),
    collection: "afghan-heritage",
    story: {
      craft: "Khamak is a fine counted-thread embroidery from Kandahar. Its geometric patterns are worked in silk thread from the back of the fabric.",
      inspiration: "Kandahari needlework, set on a quiet modern silhouette.",
      maker: "Artisan partner: name and story to be added with consent",
    },
  },
  {
    id: "heritage-khamak-scarf", title: "Khamak Embroidered Scarf", category: "accessories", silhouette: "heritage-scarf",
    colour: "Ivory", hex: "#EFE8D8", family: "neutral",
    styles: ["modest", "elegant", "minimalist"], occasions: ["special", "dinner", "everyday"],
    fit: "regular", warmth: 0, priceCents: 6800, material: "Cotton–silk blend", care: ["Hand wash cold", "Dry flat"],
    description: "A lightweight scarf finished with a band of hand embroidery.",
    fitNote: "180 × 70 cm.",
    stock: oneSize(6),
    collection: "afghan-heritage",
    story: {
      craft: "Each scarf carries a hand-stitched khamak border. One border takes several days to complete.",
      inspiration: "Traditional borders, sized for everyday wear.",
      maker: "Artisan partner: name and story to be added with consent",
    },
  },
  {
    id: "heritage-mirror-vest", title: "Mirrorwork Vest", category: "jackets", silhouette: "vest",
    colour: "Burgundy", hex: "#6B2A31", family: "deep",
    styles: ["elegant", "modest", "casual"], occasions: ["special", "dinner", "weekend"],
    fit: "regular", warmth: 1, priceCents: 12000, material: "Cotton velvet, mirror and thread embroidery", care: DRY_CARE,
    description: "A cropped vest with mirrorwork inspired by Afghan nomadic textiles.",
    fitNote: "Regular fit. Wear open.",
    stock: sizes(0, 0, 0, 0, 0), // sold out: lets us show the "unavailable → alternative" path
    collection: "afghan-heritage",
    story: {
      craft: "Small mirrors are fixed in place with buttonhole stitching. The technique appears across Central and South Asian textiles.",
      inspiration: "Kuchi nomadic dress and its bold, protective ornament.",
      maker: "Artisan partner: name and story to be added with consent",
    },
  },
];

export const CATEGORY_SLOT: Record<Category, Slot> = {
  tops: "top", shirts: "top", trousers: "bottom", jeans: "bottom", skirts: "bottom",
  dresses: "dress", knitwear: "layer", jackets: "layer", shoes: "shoes", bags: "bag", accessories: "accessory",
};

export const CATEGORY_LABEL: Record<Category, string> = {
  tops: "Tops", shirts: "Shirts", trousers: "Trousers", jeans: "Jeans", dresses: "Dresses", skirts: "Skirts",
  knitwear: "Knitwear", jackets: "Jackets", shoes: "Shoes", bags: "Bags", accessories: "Accessories",
};

export const COLLECTIONS: { id: Collection; title: string; blurb: string }[] = [
  { id: "everyday-essentials", title: "Everyday Essentials", blurb: "Shirts, tops and trousers that go with everything." },
  { id: "minimalist-chic", title: "Minimalist Chic", blurb: "Cardigans, dresses and tailoring in quiet tones." },
  { id: "casual-weekend", title: "Casual Weekend", blurb: "Denim, easy tops and relaxed layers." },
  { id: "modern-modest", title: "Modern Modest", blurb: "Long skirts, tunics and considered layering." },
  { id: "accessories", title: "Accessories", blurb: "Bags, shoes and scarves to finish an outfit." },
  { id: "afghan-heritage", title: "Afghan Heritage", blurb: "Hand embroidery and traditional craft in modern shapes." },
];

const BY_ID = new Map(PRODUCTS.map((p) => [p.id, p]));
export const getProduct = (id: string) => BY_ID.get(id);
export const slotOf = (p: Product) => CATEGORY_SLOT[p.category];
export const totalStock = (p: Product) => Object.values(p.stock).reduce((a, b) => a + b, 0);
export const inStock = (p: Product) => totalStock(p) > 0;

export const formatPrice = (cents: number) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
