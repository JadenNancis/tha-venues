import Link from "next/link";
import { getCachedSession } from "@/lib/auth";
import { RegisterForm } from "@/components/register-form";
import { AuthShell } from "@/components/auth-shell";
import { PageTransition } from "@/components/page-transition";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const session = await getCachedSession().catch(() => null);
  if (session) redirect("/");

  return (
    <PageTransition>
      <AuthShell
        title="Create an account"
        subtitle="Register to request bookings. TobagoID sign-in is coming soon."
        highlights={[
          "Free to register — no paperwork",
          "Book halls, grounds, courts and complexes",
          "Keep every booking reference in one place",
        ]}
        footer={
          <>
            Already registered?{" "}
            <Link
              href="/login"
              className="font-semibold text-accent-deep hover:underline"
            >
              Sign in
            </Link>
          </>
        }
      >
        <RegisterForm />
      </AuthShell>
    </PageTransition>
  );
}
