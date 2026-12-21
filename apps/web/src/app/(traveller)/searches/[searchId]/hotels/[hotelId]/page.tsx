import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/loading-state";
import { HotelComparisonView } from "@/features/comparison/offer-comparison-table";

export const metadata: Metadata = {
  title: "Compare hotel offers",
  description:
    "Side-by-side comparison of room, meal, cancellation, and full-stay totals for one canonical hotel.",
};

export default async function HotelOffersComparisonPage({
  params,
}: {
  params: Promise<{ searchId: string; hotelId: string }>;
}) {
  const { searchId, hotelId } = await params;

  return (
    <Suspense fallback={<LoadingState label="Loading hotel offer comparison..." rows={5} />}>
      <HotelComparisonView searchId={searchId} hotelId={hotelId} />
    </Suspense>
  );
}
