import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/app-navigation";
import { BookingPriceHistoryWorkspace } from "@/features/price-history/observation-table";

export const metadata: Metadata = {
  title: "Price history — StayDrop",
  description:
    "Inspect stored post-booking price observations, provider check coverage, and observation gaps without interpolated data.",
};

export default async function BookingPriceHistoryPage({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Overview", href: "/dashboard" },
          { label: "My bookings", href: "/bookings" },
          { label: "Reservation detail", href: `/bookings/${encodeURIComponent(bookingId)}` },
          { label: "Price history" },
        ]}
      />

      <header className="space-y-1.5 border-b border-[var(--sd-border)] pb-5">
        <h1 className="font-serif text-3xl font-normal tracking-tight text-[var(--sd-ink)]">
          Recorded price history
        </h1>
        <p className="max-w-2xl text-sm text-[var(--sd-muted)]">
          Every chart point reflects a stored provider observation for this stay. Check
          failures appear separately below and gaps are never filled with estimates.
        </p>
      </header>

      <BookingPriceHistoryWorkspace initialBookingId={bookingId} />
    </div>
  );
}
