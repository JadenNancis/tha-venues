import Link from "next/link";

export default function NotFound() {
  return (
    <div className="relative overflow-hidden">
      <div aria-hidden="true" className="aurora opacity-70" />

      <div className="relative mx-auto flex max-w-lg flex-col items-center px-6 py-28 text-center">
        <p
          aria-hidden="true"
          className="display-xl text-gradient text-[7rem] leading-none sm:text-[9rem]"
        >
          404
        </p>
        <h1 className="font-display -mt-2 text-3xl font-semibold tracking-tight">
          Page not found
        </h1>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
          That page doesn&apos;t exist or isn&apos;t available to you. The venue
          you&apos;re after might have moved.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className="btn btn-primary btn-lg">
            Browse facilities
          </Link>
          <Link href="/bookings" className="btn btn-secondary btn-lg">
            My bookings
          </Link>
        </div>
      </div>
    </div>
  );
}
