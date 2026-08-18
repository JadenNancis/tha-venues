import Link from "next/link";
import { getCachedSession } from "@/lib/auth";
import { LoginForm } from "@/components/login-form";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const session = await getCachedSession().catch(() => null);
  if (session) redirect("/");

  return (
    <div className="mx-auto flex max-w-md flex-col px-6 py-16">
      <div className="reveal rounded-[var(--radius)] border border-line bg-surface p-8">
        <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
        <p className="mt-2 text-sm text-muted">
          Book and manage community &amp; sporting facilities across Tobago.
        </p>
        <LoginForm />
        <p className="mt-6 text-sm text-muted">
          New here?{" "}
          <Link href="/register" className="font-medium text-accent-deep hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
