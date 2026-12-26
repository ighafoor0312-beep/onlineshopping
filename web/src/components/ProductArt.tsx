import type { Product, Silhouette } from "@/lib/catalog";

// Placeholder garment illustrations, drawn from catalogue data (silhouette + colour).
// Replace with real product photography; the card layouts keep a 4:5 ratio.

function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

type Shape = { body: string; lines?: string; extra?: (fill: string, line: string) => React.ReactNode };

const SHAPES: Record<Silhouette, Shape> = {
  shirt: {
    body: "M60 52 L85 40 Q100 48 115 40 L140 52 L168 84 L154 100 L140 90 L140 200 L60 200 L60 90 L46 100 L32 84 Z",
    lines: "M85 40 L100 62 L115 40 M100 62 L100 200 M60 200 L140 200",
  },
  tee: {
    body: "M62 54 L84 44 Q100 56 116 44 L138 54 L160 74 L148 92 L138 84 L138 194 L62 194 L62 84 L52 92 L40 74 Z",
    lines: "M84 44 Q100 62 116 44",
  },
  blouse: {
    body: "M64 54 L86 44 Q100 56 114 44 L136 54 L160 150 L146 154 L134 94 L136 198 L64 198 L66 94 L54 154 L40 150 Z",
    lines: "M86 44 Q100 60 114 44 M100 58 L100 198",
  },
  tunic: {
    body: "M66 46 L86 38 Q100 50 114 38 L134 46 L158 160 L144 164 L134 96 L140 226 L60 226 L66 96 L56 164 L42 160 Z",
    lines: "M86 38 Q100 56 114 38 M60 226 L64 196 M140 226 L136 196",
  },
  cardigan: {
    body: "M64 50 L86 40 L100 50 L114 40 L136 50 L160 168 L146 172 L134 96 L136 204 L64 204 L66 96 L54 172 L40 168 Z",
    lines: "M86 40 L100 118 L114 40 M100 118 L100 204 M64 196 L136 196 M47 160 L57 162 M143 162 L153 160",
    extra: (_f, line) => [128, 146, 164, 182].map((y) => <circle key={y} cx={104} cy={y} r={1.8} fill={line} />),
  },
  blazer: {
    body: "M62 48 L86 38 L100 68 L114 38 L138 48 L160 172 L146 176 L136 100 L138 210 L62 210 L64 100 L54 176 L40 172 Z",
    lines: "M86 38 L94 92 L100 120 L106 92 L114 38 M100 120 L100 210 M72 160 L88 160 M112 160 L128 160",
    extra: (_f, line) => <circle cx={104} cy={128} r={2.4} fill={line} />,
  },
  coat: {
    body: "M60 46 L84 36 L100 66 L116 36 L140 46 L162 176 L148 180 L140 104 L146 228 L54 228 L60 104 L52 180 L38 176 Z",
    lines: "M84 36 L92 90 L108 128 M116 36 L108 90 M60 136 L140 136 M108 128 L108 228",
  },
  jacket: {
    body: "M58 50 L84 40 L100 54 L116 40 L142 50 L164 156 L150 160 L140 98 L142 176 L58 176 L60 98 L50 160 L36 156 Z",
    lines: "M84 40 L100 76 L116 40 M100 76 L100 176 M58 166 L142 166 M70 96 L90 96 L90 110 L70 110 Z M110 96 L130 96 L130 110 L110 110 Z",
  },
  vest: {
    body: "M70 42 L90 36 L100 76 L110 36 L130 42 L138 92 L134 166 L66 166 L62 92 Z",
    lines: "M100 76 L100 166",
    extra: () =>
      [[80, 100], [80, 124], [80, 148], [120, 100], [120, 124], [120, 148], [90, 112], [110, 112], [90, 136], [110, 136]].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r={5} fill="#C9A85C" opacity={0.85} />
          <circle cx={x} cy={y} r={2.6} fill="#EDEBE5" />
        </g>
      )),
  },
  "wide-trouser": {
    body: "M68 28 L132 28 L148 222 L108 222 L100 92 L92 222 L52 222 Z",
    lines: "M68 40 L132 40 M100 40 L100 92 M84 40 L80 220 M116 40 L120 220",
  },
  "straight-jean": {
    body: "M70 28 L130 28 L136 222 L106 222 L100 98 L94 222 L64 222 Z",
    lines: "M70 40 L130 40 M100 40 L100 98 M74 40 Q84 62 98 52 M126 40 Q116 62 102 52",
  },
  cargo: {
    body: "M66 28 L134 28 L146 222 L108 222 L100 94 L92 222 L54 222 Z",
    lines: "M66 40 L134 40 M100 40 L100 94 M60 120 L86 120 L86 152 L58 152 M140 120 L114 120 L114 152 L142 152",
  },
  "pleated-skirt": {
    body: "M74 40 L126 40 L152 212 L48 212 Z",
    lines: "M74 52 L126 52 M86 52 L74 212 M100 52 L100 212 M114 52 L126 212 M80 52 L61 212 M120 52 L139 212",
  },
  "maxi-skirt": {
    body: "M78 30 L122 30 Q140 120 146 228 L54 228 Q60 120 78 30 Z",
    lines: "M78 42 L122 42 M96 42 Q92 140 84 228",
  },
  "shirt-dress": {
    body: "M70 32 L88 24 Q100 34 112 24 L130 32 L152 100 L140 104 L130 72 L128 112 L150 226 L50 226 L72 112 L70 72 L60 104 L48 100 Z",
    lines: "M88 24 L100 44 L112 24 M100 44 L100 226 M70 112 L130 112",
  },
  "slip-dress": {
    body: "M82 52 Q100 60 118 52 L126 112 L144 228 L56 228 L74 112 Z",
    lines: "M82 52 L80 20 M118 52 L120 20 M74 112 Q100 118 126 112",
  },
  "knit-dress": {
    body: "M70 34 L88 26 Q100 36 112 26 L130 34 L156 150 L142 154 L130 82 L128 112 L144 228 L56 228 L72 112 L70 82 L58 154 L44 150 Z",
    lines: "M88 26 Q100 42 112 26 M80 120 L76 228 M92 120 L90 228 M108 120 L110 228 M120 120 L124 228",
  },
  "heritage-dress": {
    body: "M70 32 L88 24 Q100 36 112 24 L130 32 L156 150 L142 154 L130 82 L128 108 L156 230 L44 230 L72 108 L70 82 L58 154 L44 150 Z",
    lines: "M88 24 Q100 42 112 24",
    extra: () => (
      <g fill="none" stroke="#C9A85C" strokeWidth={2.2}>
        <path d="M84 44 L100 76 L116 44" />
        <path d="M88 52 L100 68 L112 52" />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
          <path key={i} d={`M${52 + i * 10} 218 l5 -6 l5 6 l-5 6 Z`} />
        ))}
        <path d="M50 206 L150 206" />
        <path d="M44 148 L58 150 M142 150 L156 148" />
      </g>
    ),
  },
  sneaker: {
    body: "M30 148 Q32 118 58 116 L92 114 Q118 132 158 138 Q176 142 174 160 L30 160 Z",
    lines: "M28 160 L176 160 L176 170 Q100 174 28 170 Z M64 122 L80 140 M74 120 L90 138 M84 118 L100 136",
  },
  loafer: {
    body: "M30 152 Q38 130 70 130 L110 130 Q150 138 172 150 L172 164 L30 164 Z",
    lines: "M28 164 L174 164 L174 172 L28 172 Z M100 132 Q120 146 150 142 M108 140 L134 142",
  },
  boot: {
    body: "M60 64 L106 64 L108 138 Q150 144 168 156 L168 170 L58 170 Z",
    lines: "M56 170 L170 170 L170 180 L56 180 Z M106 76 L60 76 M150 170 L150 180",
  },
  sandal: {
    body: "M30 160 Q100 148 172 160 L172 170 Q100 160 30 170 Z",
    lines: "",
    extra: (fill) => (
      <g fill="none" stroke={fill} strokeWidth={8} strokeLinecap="round">
        <path d="M70 158 Q92 118 126 156" />
        <path d="M110 156 Q132 124 150 158" />
      </g>
    ),
  },
  "shoulder-bag": {
    body: "M56 112 Q56 104 64 104 L136 104 Q144 104 144 112 L148 182 Q148 190 140 190 L60 190 Q52 190 52 182 Z",
    lines: "M54 132 L146 132 M98 132 L98 146 L102 146 L102 132",
    extra: (fill) => <path d="M66 106 Q100 30 134 106" fill="none" stroke={fill} strokeWidth={6} />,
  },
  tote: {
    body: "M48 96 L152 96 L144 204 L56 204 Z",
    lines: "M48 108 L152 108",
    extra: (fill) => (
      <g fill="none" stroke={fill} strokeWidth={7}>
        <path d="M74 98 Q76 46 96 46 Q102 46 104 98" />
        <path d="M98 98 Q100 46 120 46 Q126 46 128 98" />
      </g>
    ),
  },
  "heritage-scarf": {
    body: "M70 36 Q100 58 130 36 L138 58 Q120 88 126 206 L106 210 L102 92 Q100 82 96 92 L94 210 L74 206 Q80 88 62 58 Z",
    lines: "M76 206 L76 218 M82 207 L82 219 M88 208 L88 220 M106 210 L106 222 M112 209 L112 221 M118 208 L118 220",
    extra: () => (
      <g fill="none" stroke="#B08D3E" strokeWidth={2}>
        <path d="M75 190 L95 192 M105 192 L125 190" />
        {[0, 1].map((k) => <path key={k} d={k ? "M107 178 l4 -5 l4 5 l4 -5 l4 5 l-4 5 l-4 -5 l-4 5 Z" : "M77 178 l4 -5 l4 5 l4 -5 l4 5 l-4 5 l-4 -5 l-4 5 Z"} />)}
      </g>
    ),
  },
  scarf: {
    body: "M70 36 Q100 58 130 36 L138 58 Q120 88 126 206 L106 210 L102 92 Q100 82 96 92 L94 210 L74 206 Q80 88 62 58 Z",
    lines: "M76 206 L76 218 M82 207 L82 219 M88 208 L88 220 M106 210 L106 222 M112 209 L112 221 M118 208 L118 220",
  },
};

export function GarmentSvg({ silhouette, hex, detail = false, className = "" }: { silhouette: Silhouette; hex: string; detail?: boolean; className?: string }) {
  const shape = SHAPES[silhouette];
  const dark = luminance(hex) < 0.18;
  const lum = luminance(hex);
  const line = dark ? "rgba(255,255,255,0.28)" : lum > 0.6 ? "rgba(0,0,0,0.32)" : "rgba(0,0,0,0.2)";
  return (
    <svg viewBox={detail ? "50 30 100 125" : "0 0 200 250"} className={className} aria-hidden>
      <path d={shape.body} fill={hex} stroke={line} strokeWidth={1.2} strokeLinejoin="round" />
      {shape.lines ? <path d={shape.lines} fill="none" stroke={line} strokeWidth={1.2} strokeLinecap="round" /> : null}
      {shape.extra?.(hex, line)}
    </svg>
  );
}

const BACKDROPS = ["bg-soft", "bg-sand", "bg-soft"];

export function ProductArt({
  product,
  view = 0,
  className = "",
  size = "md",
}: {
  product: Pick<Product, "silhouette" | "hex" | "title">;
  view?: number;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const pad = size === "sm" ? "p-[12%]" : size === "lg" ? "p-[14%]" : "p-[13%]";
  return (
    <div role="img" aria-label={product.title} className={`relative aspect-[4/5] overflow-hidden ${BACKDROPS[view % 3]} ${className}`}>
      <GarmentSvg silhouette={product.silhouette} hex={product.hex} detail={view === 2} className={`absolute inset-0 h-full w-full ${view === 2 ? "" : pad}`} />
    </div>
  );
}
