import type { Facility } from "@/db/schema";

/**
 * Line glyphs for each facility type, drawn on a 24x24 grid.
 *
 * These carry the visual identity of a venue across the whole portal — cards,
 * detail heroes, filter chips and the admin queue all draw from this one set,
 * so a "recreation ground" reads the same everywhere.
 */
const GLYPH_PATHS: Record<Facility["type"], string[]> = {
  hall: ["M3 10.4 12 3.6l9 6.8V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z", "M9.4 21v-5.6h5.2V21"],
  community_centre: [
    "M3 10.4 12 3.6l9 6.8V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z",
    "M8 21v-4.4h8V21",
    "M12 8.6v3.4",
  ],
  multipurpose: ["M3.6 3.6h8.8v8.8H3.6z", "M15.2 15.2a5.2 5.2 0 1 1-7.4-7.4"],
  recreation_ground: [
    "M2.6 6.2h18.8v11.6H2.6z",
    "M12 6.2v11.6",
    "M12 12a2.9 2.9 0 1 0 0-.02",
    "M2.6 9.6h2.8v4.8H2.6M21.4 9.6h-2.8v4.8h2.8",
  ],
  hard_court: [
    "M3.2 5.4h17.6v13.2H3.2z",
    "M3.2 12h17.6",
    "M8.4 5.4v13.2M15.6 5.4v13.2",
    "M12 3.4v17.2",
  ],
  play_park: [
    "M12 20.6v-6.2",
    "M6.4 10.4a5.6 5.6 0 1 1 11.2 0z",
    "M4.4 20.6h15.2",
    "M9 14.4h6",
  ],
  sporting_complex: [
    "M12 4.4c5.2 0 9.4 2.6 9.4 5.8S17.2 16 12 16s-9.4-2.6-9.4-5.8S6.8 4.4 12 4.4z",
    "M12 8c2.6 0 4.7 1 4.7 2.2S14.6 12.4 12 12.4s-4.7-1-4.7-2.2S9.4 8 12 8z",
    "M2.6 10.2v4.6C2.6 18 6.8 20.6 12 20.6s9.4-2.6 9.4-5.8v-4.6",
  ],
  stadium: [
    "M12 6.6c5 0 9 2.5 9 5.6s-4 5.6-9 5.6-9-2.5-9-5.6 4-5.6 9-5.6z",
    "M12 9.8c2.5 0 4.5 1 4.5 2.4s-2 2.4-4.5 2.4-4.5-1-4.5-2.4 2-2.4 4.5-2.4z",
    "M5 6V3.4M19 6V3.4",
    "M3.4 3.4h3.2M17.4 3.4h3.2",
  ],
  pavilion: [
    "M2.6 10.4c2.6-4.6 6-6.8 9.4-6.8s6.8 2.2 9.4 6.8z",
    "M5.4 10.4v10M18.6 10.4v10",
    "M5.4 20.4h13.2",
  ],
  auditorium: [
    "M4 20.4h16",
    "M6.4 16.6a10 10 0 0 1 11.2 0",
    "M4.6 12.6a13.6 13.6 0 0 1 14.8 0",
    "M8.4 3.6h7.2v4.8H8.4z",
  ],
  theatre: [
    "M3.4 4h17.2",
    "M6.6 4v7.4c0 1.8 1.2 3 2.7 3s2.7-1.2 2.7-3V4",
    "M12 4v7.4c0 1.8 1.2 3 2.7 3s2.7-1.2 2.7-3V4",
    "M4.6 20.4h14.8",
  ],
  amphitheatre: [
    "M2.8 19.6a9.2 9.2 0 0 1 18.4 0",
    "M6.2 19.6a5.8 5.8 0 0 1 11.6 0",
    "M9.6 19.6a2.4 2.4 0 0 1 4.8 0",
    "M12 4.4v3.2",
  ],
  library: [
    "M12 6.6C10.2 5 7.6 4.4 4 4.4v12.8c3.6 0 6.2.6 8 2.2 1.8-1.6 4.4-2.2 8-2.2V4.4c-3.6 0-6.2.6-8 2.2z",
    "M12 6.6v13",
  ],
  cultural_complex: [
    "M3.4 20.4h17.2",
    "M5.6 20.4v-7.2a2.6 2.6 0 0 1 5.2 0v7.2",
    "M13.2 20.4v-7.2a2.6 2.6 0 0 1 5.2 0v7.2",
    "M3.4 9.6 12 4l8.6 5.6",
  ],
  government: [
    "M3 20.6h18",
    "M4.6 20.6V10.4M9.4 20.6V10.4M14.6 20.6V10.4M19.4 20.6V10.4",
    "M2.6 10.4h18.8L12 3.8z",
    "M3 17.4h18",
  ],
  aquatic: [
    "M2.6 8.6c2.4-2 4.8-2 7.2 0s4.8 2 7.2 0 3.2-1.4 4.4-.6",
    "M2.6 13.4c2.4-2 4.8-2 7.2 0s4.8 2 7.2 0 3.2-1.4 4.4-.6",
    "M2.6 18.2c2.4-2 4.8-2 7.2 0s4.8 2 7.2 0 3.2-1.4 4.4-.6",
  ],
};

export function FacilityGlyph({
  type,
  className,
  strokeWidth = 1.5,
}: {
  type: Facility["type"];
  className?: string;
  strokeWidth?: number;
}) {
  const paths = GLYPH_PATHS[type] ?? GLYPH_PATHS.multipurpose;
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

export { GLYPH_PATHS };
