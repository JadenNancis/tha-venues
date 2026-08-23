import "react";

/**
 * `<ViewTransition>` ships in the React build that the Next.js App Router
 * uses (see node_modules/next/dist/compiled/react), but it is not yet declared
 * in `@types/react`. This augmentation types the subset of the component we
 * use. Remove it once `@types/react` catches up.
 *
 * Docs: node_modules/next/dist/docs/01-app/02-guides/view-transitions.md
 */
declare module "react" {
  /**
   * A view-transition class name, `"none"`, `"auto"`, or a map from
   * transition type to class name (with an optional `default` key).
   */
  type ViewTransitionClass = string | "none" | "auto" | Record<string, string>;

  interface ViewTransitionProps {
    children?: ReactNode;
    /** Shared identity — matching names on two pages morph into each other. */
    name?: string;
    default?: ViewTransitionClass;
    enter?: ViewTransitionClass;
    exit?: ViewTransitionClass;
    share?: ViewTransitionClass;
    update?: ViewTransitionClass;
  }

  const ViewTransition: React.FunctionComponent<ViewTransitionProps>;
}
