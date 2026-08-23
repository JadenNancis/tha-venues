"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { SearchField } from "@/components/search-field";

export function AdminSearch() {
  const router = useRouter();
  const params = useSearchParams();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
    const next = new URLSearchParams(params.toString());
    if (q) next.set("q", q);
    else next.delete("q");
    router.push(`/admin?${next.toString()}`);
  }

  return (
    <form
      onSubmit={submit}
      className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center sm:gap-3"
    >
      <SearchField
        name="q"
        defaultValue={params.get("q") ?? ""}
        placeholder="Reference, event, applicant…"
        aria-label="Search bookings"
        className="w-full sm:w-80"
      />
      <button type="submit" className="btn btn-secondary h-11 w-full sm:w-auto sm:px-6">
        Search
      </button>
    </form>
  );
}
