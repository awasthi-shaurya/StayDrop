import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/loading-state";
import { SearchPageClient } from "@/features/search/results-list";

export const metadata: Metadata = {
  title: "Search India hotels",
  description:
    "Search hotels across India and compare like-for-like offers from authorised sources.",
};

export default function SearchesEntryPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading search form..." rows={2} />}>
      <SearchPageClient />
    </Suspense>
  );
}
