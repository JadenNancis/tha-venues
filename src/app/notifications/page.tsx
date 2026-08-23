import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCachedSession } from "@/lib/auth";
import { listNotifications } from "@/lib/notifications";
import { NotificationsList } from "@/components/notifications-list";
import { PageTransition } from "@/components/page-transition";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Notifications",
};

export default async function NotificationsPage() {
  const session = await getCachedSession().catch(() => null);
  if (!session) redirect("/login?next=/notifications");

  const items = await listNotifications(session.userId);

  return (
    <PageTransition>
      <div className="mx-auto max-w-2xl px-6 py-12">
        <header className="reveal">
          <p className="eyebrow">Updates</p>
          <h1 className="font-display mt-2 text-4xl font-semibold tracking-tight">
            Notifications
          </h1>
          <p className="mt-2 text-sm text-muted">
            Status changes on your bookings land here — and are emailed to you.
          </p>
        </header>

        <NotificationsList
          items={items}
          isStaff={session.role === "admin" || session.role === "staff"}
        />
      </div>
    </PageTransition>
  );
}
