import Link from "next/link";
import { getCachedSession } from "@/lib/auth";
import { LoginForm } from "@/components/login-form";
import { AuthShell } from "@/components/auth-shell";
import { PageTransition } from "@/components/page-transition";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const [{ next: rawNext }, session] = await Promise.all([
    searchParams,
    getCachedSession().catch(() => null),
  ]);
  if (session) redirect("/");

  const next =
    rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : undefined;

  return (
    <PageTransition>
      <AuthShell
        title="Sign in"
        subtitle="Book and manage community & sporting facilities across Tobago."
        highlights={[
          "Live availability, day by day",
          "Submit and track requests online",
          "Email and in-app updates on every status change",
        ]}
        footer={
          <>
            New here?{" "}
            <Link
              href="/register"
              className="font-semibold text-accent-deep hover:underline"
            >
              Create an account
            </Link>
          </>
        }
      >
        <LoginForm next={next} />
      </AuthShell>
    </PageTransition>
  );
}
