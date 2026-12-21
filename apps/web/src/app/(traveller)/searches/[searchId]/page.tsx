import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/loading-state";
import { SearchResultsView } from "@/features/search/results-list";

export const metadata: Metadata = {
  title: "Search results",
  description: "Hotel search results and source coverage for your India stay.",
};

export default async function SearchResultsPage({
  params,
}: {
  params: Promise<{ searchId: string }>;
}) {
  const { searchId } = await params;

  return (
    <Suspense fallback={<LoadingState label="Loading search results..." rows={4} />}>
      <SearchResultsView searchId={searchId} />
    </Suspense>
  );
}
