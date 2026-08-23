import { FacilityGlyph } from "@/components/facility-glyph";
import type { Facility } from "@/db/schema";

/** A few venue types, used purely as decoration on the showcase panel. */
const SHOWCASE_TYPES: Facility["type"][] = [
  "recreation_ground",
  "hall",
  "hard_court",
  "sporting_complex",
  "pavilion",
  "amphitheatre",
  "community_centre",
  "aquatic",
];

/**
 * Shared frame for sign-in and registration: the form on the left, a
 * brand-led showcase panel on the right (hidden on small screens where the
 * form should own the viewport).
 */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  highlights,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
  highlights: string[];
}) {
  return (
    <div className="relative overflow-hidden">
      <div aria-hidden="true" className="aurora opacity-70" />

      <div className="relative mx-auto grid max-w-5xl items-stretch gap-8 px-6 py-14 lg:grid-cols-[minmax(0,420px)_1fr] lg:py-20">
        <div className="card card-lg reveal-blur p-8">
          <h1 className="display-xl text-3xl">{title}</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">{subtitle}</p>
          {children}
          <div className="mt-7 border-t border-line-soft pt-5 text-sm text-muted">
            {footer}
          </div>
        </div>

        {/* Showcase panel */}
        <div
          className="reveal-blur relative hidden overflow-hidden rounded-[var(--radius-xl)] bg-gradient-to-br from-accent-deep via-accent to-ocean p-10 shadow-[var(--shadow-xl)] lg:flex lg:flex-col lg:justify-between"
          style={{ animationDelay: "120ms" }}
        >
          {/* Drifting glyph field */}
          <div
            aria-hidden="true"
            className="art-drift pointer-events-none absolute inset-0 opacity-[0.09]"
          >
            <div className="grid grid-cols-4 gap-8 p-6">
              {[...SHOWCASE_TYPES, ...SHOWCASE_TYPES].map((t, i) => (
                <FacilityGlyph
                  key={`${t}-${i}`}
                  type={t}
                  className="h-12 w-12 text-white"
                  strokeWidth={1.1}
                />
              ))}
            </div>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/15 blur-3xl"
          />
          <div aria-hidden="true" className="grain absolute inset-0" />

          <div className="relative">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/70">
              Tobago House of Assembly
            </p>
            <p className="display-xl mt-4 max-w-sm text-3xl text-white">
              One island. Every venue. One place to book it.
            </p>
          </div>

          <ul className="relative mt-10 space-y-3">
            {highlights.map((h) => (
              <li key={h} className="flex items-start gap-3 text-sm text-white/90">
                <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-white/20 ring-1 ring-inset ring-white/30">
                  <svg
                    viewBox="0 0 16 16"
                    className="h-3 w-3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    aria-hidden="true"
                  >
                    <path
                      d="m3.5 8.5 3 3 6-7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                {h}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
