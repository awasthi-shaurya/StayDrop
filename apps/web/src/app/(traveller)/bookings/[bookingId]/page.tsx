import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/app-navigation";
import { BookingDetailWorkspace } from "@/features/bookings/booking-card";

export const metadata: Metadata = {
  title: "Reservation detail — StayDrop",
  description:
    "Inspect monitoring status, verified post-booking rate comparisons, itemized switching costs, and lifecycle controls.",
};

export default async function BookingDetailPage({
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
          { label: "Reservation detail" },
        ]}
      />

      <BookingDetailWorkspace bookingId={bookingId} />
    </div>
  );
}
