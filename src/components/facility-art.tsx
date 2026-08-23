import type { Facility } from "@/db/schema";
import { cn } from "@/lib/ui";
import { GLYPH_PATHS } from "@/components/facility-glyph";

/**
 * Generated cover artwork for a venue.
 *
 * The venue dataset has no photography, so each facility gets a deterministic
 * piece of art derived from its slug: a two-stop gradient, a geometric pattern
 * and its facility-type glyph. The same slug always produces the same artwork,
 * which means a venue looks identical on the card, the detail hero and in any
 * shared-element transition between them.
 *
 * Pure and server-renderable — no client JavaScript.
 */

/** Deterministic 32-bit hash (FNV-1a). */
function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Literal hex rather than theme tokens: the artwork palette is deliberately
 * broader and warmer than the UI palette, and SVG gradient stops can't read
 * CSS custom properties from presentation attributes.
 */
const PALETTES: { from: string; to: string; ink: string }[] = [
  { from: "#0d6b4e", to: "#1fa3ad", ink: "#052f21" }, // emerald → lagoon
  { from: "#0e7490", to: "#22c1a5", ink: "#04333f" }, // ocean → mint
  { from: "#08462f", to: "#0e7490", ink: "#03251a" }, // pine → ocean
  { from: "#b8651f", to: "#d9a520", ink: "#4a2708" }, // clay → sun
  { from: "#6d4a8f", to: "#2f86b8", ink: "#2c1c40" }, // plum → sky
  { from: "#c2513c", to: "#d98e1f", ink: "#4d1a12" }, // coral → amber
  { from: "#137a63", to: "#7fb93f", ink: "#04302a" }, // teal → palm
  { from: "#1b5e8f", to: "#1fa3ad", ink: "#062a41" }, // deep sea → lagoon
];

type PatternKind = "dots" | "stripes" | "ripples" | "waves" | "mosaic" | "grid";

const PATTERNS: PatternKind[] = [
  "dots",
  "stripes",
  "ripples",
  "waves",
  "mosaic",
  "grid",
];

function PatternDef({ kind, id }: { kind: PatternKind; id: string }) {
  switch (kind) {
    case "dots":
      return (
        <pattern id={id} width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.7" fill="#fff" />
        </pattern>
      );
    case "stripes":
      return (
        <pattern
          id={id}
          width="16"
          height="16"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(38)"
        >
          <rect width="5" height="16" fill="#fff" />
        </pattern>
      );
    case "ripples":
      return (
        <pattern id={id} width="52" height="52" patternUnits="userSpaceOnUse">
          <circle cx="26" cy="26" r="8" fill="none" stroke="#fff" strokeWidth="2" />
          <circle cx="26" cy="26" r="17" fill="none" stroke="#fff" strokeWidth="1.6" />
          <circle cx="26" cy="26" r="25" fill="none" stroke="#fff" strokeWidth="1.2" />
        </pattern>
      );
    case "waves":
      return (
        <pattern id={id} width="48" height="22" patternUnits="userSpaceOnUse">
          <path
            d="M0 15 Q12 4 24 15 T48 15"
            fill="none"
            stroke="#fff"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </pattern>
      );
    case "mosaic":
      return (
        <pattern id={id} width="30" height="30" patternUnits="userSpaceOnUse">
          <path d="M0 30 L15 0 L30 30 Z" fill="#fff" />
        </pattern>
      );
    case "grid":
      return (
        <pattern id={id} width="26" height="26" patternUnits="userSpaceOnUse">
          <path d="M26 0 H0 V26" fill="none" stroke="#fff" strokeWidth="1.6" />
        </pattern>
      );
  }
}

/** Pattern opacity tuned per kind so heavy fills don't overpower the gradient. */
const PATTERN_OPACITY: Record<PatternKind, number> = {
  dots: 0.16,
  stripes: 0.09,
  ripples: 0.16,
  waves: 0.18,
  mosaic: 0.09,
  grid: 0.14,
};

export function FacilityArt({
  slug,
  type,
  className,
  /** Renders the glyph larger and the light bloom stronger, for hero use. */
  variant = "card",
}: {
  slug: string;
  type: Facility["type"];
  className?: string;
  variant?: "card" | "hero";
}) {
  const seed = hashString(slug);
  const palette = PALETTES[seed % PALETTES.length];
  const pattern = PATTERNS[(seed >> 5) % PATTERNS.length];
  const angle = 18 + ((seed >> 9) % 5) * 16;
  // Nudge the light bloom around so no two venues bloom from the same spot.
  const bloomX = 24 + ((seed >> 13) % 5) * 13;
  const bloomY = 14 + ((seed >> 17) % 4) * 12;
  const glyphSpin = -8 + ((seed >> 21) % 5) * 4;

  // Ids must be unique per instance: several artworks share one document.
  const uid = `fa-${slug.replace(/[^a-z0-9]/gi, "")}-${seed.toString(36)}`;
  const gradId = `${uid}-g`;
  const patId = `${uid}-p`;
  const bloomId = `${uid}-b`;
  const glyphPaths = GLYPH_PATHS[type] ?? GLYPH_PATHS.multipurpose;
  const isHero = variant === "hero";

  return (
    <svg
      viewBox="0 0 400 240"
      preserveAspectRatio="xMidYMid slice"
      className={cn("block h-full w-full", className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} gradientTransform={`rotate(${angle} 0.5 0.5)`}>
          <stop offset="0%" stopColor={palette.from} />
          <stop offset="100%" stopColor={palette.to} />
        </linearGradient>
        <PatternDef kind={pattern} id={patId} />
        <radialGradient id={bloomId}>
          <stop offset="0%" stopColor="#fff" stopOpacity={isHero ? 0.5 : 0.36} />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="400" height="240" fill={`url(#${gradId})`} />

      {/* Slow parallax on the pattern gives the art a sense of depth. */}
      <g className="art-drift">
        <rect
          x="-60"
          y="-60"
          width="520"
          height="360"
          fill={`url(#${patId})`}
          opacity={PATTERN_OPACITY[pattern]}
        />
      </g>

      <ellipse
        cx={(bloomX / 100) * 400}
        cy={(bloomY / 100) * 240}
        rx="200"
        ry="140"
        fill={`url(#${bloomId})`}
      />

      {/* Deep vignette anchors the caption text that sits over the card art. */}
      <rect
        width="400"
        height="240"
        fill={`url(#${uid}-v)`}
        style={{ mixBlendMode: "multiply" }}
      />
      <defs>
        <linearGradient id={`${uid}-v`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="45%" stopColor="#fff" />
          <stop offset="100%" stopColor={palette.ink} stopOpacity="0.55" />
        </linearGradient>
      </defs>

      {/* Facility-type glyph, oversized and cropped for a graphic feel. */}
      <g
        transform={`translate(${isHero ? 236 : 250} ${isHero ? 58 : 74}) rotate(${glyphSpin}) scale(${isHero ? 7.4 : 6})`}
        className="art-float"
      >
        <g
          fill="none"
          stroke="#fff"
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={isHero ? 0.42 : 0.34}
        >
          {glyphPaths.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      </g>
    </svg>
  );
}

/** The dominant hue of a venue's artwork, for accents that sit beside it. */
export function facilityAccent(slug: string): string {
  return PALETTES[hashString(slug) % PALETTES.length].from;
}
