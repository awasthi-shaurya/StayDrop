import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/app-navigation";
import { BookingList } from "@/features/bookings/booking-list";

export const metadata: Metadata = {
  title: "My bookings — StayDrop",
  description:
    "View imported India hotel stays, filter by monitoring status, and inspect provider coverage.",
};

export default function TravellerBookingsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Overview", href: "/dashboard" },
          { label: "My bookings" },
        ]}
      />

      <header className="space-y-1.5 border-b border-[var(--sd-border)] pb-5">
        <h1 className="font-serif text-3xl font-normal tracking-tight text-[var(--sd-ink)]">
          My bookings
        </h1>
        <p className="max-w-2xl text-sm text-[var(--sd-muted)]">
          Filter reservations by monitoring status, check recent Exact Match rates, and
          inspect source coverage. StayDrop never cancels or modifies bookings on your
          behalf.
        </p>
      </header>

      <BookingList />
    </div>
  );
}
