import Link from "next/link";
import { getCachedSession } from "@/lib/auth";
import { RegisterForm } from "@/components/register-form";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const session = await getCachedSession().catch(() => null);
  if (session) redirect("/");

  return (
    <div className="mx-auto flex max-w-md flex-col px-6 py-16">
      <div className="reveal rounded-[var(--radius)] border border-line bg-surface p-8">
        <h1 className="text-2xl font-semibold tracking-tight">Create an account</h1>
        <p className="mt-2 text-sm text-muted">
          Register to request bookings. TobagoID sign-in is coming soon.
        </p>
        <RegisterForm />
        <p className="mt-6 text-sm text-muted">
          Already registered?{" "}
          <Link href="/login" className="font-medium text-accent-deep hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
