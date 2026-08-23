import { ViewTransition } from "react";

/**
 * Directional page transition wrapper.
 *
 * `<Link transitionTypes={["nav-forward"]}>` (or `nav-back`) tags a navigation
 * with a direction; the CSS in globals.css turns that into a slide. Anything
 * untyped — browser back/forward, `router.refresh()`, Suspense reveals — gets
 * no directional animation at all, which is what `default: "none"` buys us.
 *
 * This has to wrap the content inside each `page.tsx`. Layouts persist across
 * navigation, so enter/exit would never fire there.
 */
const DIRECTIONAL = {
  "nav-forward": "nav-forward",
  "nav-back": "nav-back",
  default: "none",
};

export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={DIRECTIONAL} exit={DIRECTIONAL} default="none">
      {children}
    </ViewTransition>
  );
}
