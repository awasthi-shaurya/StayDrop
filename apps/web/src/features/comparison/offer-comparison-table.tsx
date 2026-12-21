"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, ExternalLink, Info, RefreshCw } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { createOfferClickout, useOfferClickout } from "@staydrop/api-client/offers";
import { getSearchComparison, useHotelComparison } from "@staydrop/api-client/searches";
import type { ClickoutRequest, ClickoutResponse } from "@staydrop/contracts/clickout.schema";
import type {
  ComparisonResponse,
  PreBookingClass,
  PreBookingComparisonItem,
} from "@staydrop/contracts/comparison.schema";
import type { SearchSortOption } from "@staydrop/contracts/search-result.schema";
import { Button, buttonVariants, cn } from "@staydrop/ui/button";
import { Toast, ToastProvider } from "@staydrop/ui/dialog";
import { EmptyState, ErrorState } from "@staydrop/ui/empty-state";
import { Select, type SelectOption } from "@staydrop/ui/form-field";
import { Price } from "@staydrop/ui/price-display";
import { Badge, PreBookingClassBadge, PreviewBadge } from "@staydrop/ui/status-badge";
import { getMotionTransition } from "@staydrop/ui/typography";
import { LoadingState } from "@/components/loading-state";
import { HotelDetailHeader } from "@/features/hotels/property-identity-notice";
import { ProviderCoveragePanel } from "@/features/search/provider-coverage-panel";
import {
  parseSearchDraftFromParams,
  serializeSearchCriteriaToParams,
} from "@/features/search/results-toolbar";
import { FreshnessIndicator } from "./freshness-indicator";
import { OfferCard } from "./offer-card";
import { PriceBreakdown } from "./price-breakdown";
import { OfferDetailsDrawer, RateDifferences } from "./rate-differences";

const COMPARISON_SORT_OPTIONS: SelectOption[] = [
  { value: "lowest_equivalent_total", label: "Lowest equivalent total" },
  { value: "best_cancellation_flexibility", label: "Best cancellation flexibility" },
  { value: "lowest_total_overall", label: "Lowest total overall (disclosed)" },
];

const GROUP_ORDER: Array<{
  key: PreBookingClass;
  title: string;
  description: string;
}> = [
  {
    key: "EQUIVALENT_RATE",
    title: "Equivalent Rate",
    description:
      "Same canonical hotel, stay dates, occupancy, room category, meals, payment timing, and refund rules.",
  },
  {
    key: "DIFFERENT_COMPARABLE_RATE",
    title: "Different / Comparable Rate",
    description:
      "Same hotel and dates, but one or more rate conditions differ (such as non-refundable terms or meal inclusions).",
  },
  {
    key: "INSUFFICIENT_DATA",
    title: "Insufficient Data",
    description:
      "Taxes, mandatory fees, availability, or key terms could not be verified. Excluded from lowest-equivalent ranking.",
  },
];

export function OfferComparisonTable({
  items,
  lowestEquivalentOfferId,
  activeClickoutOfferId,
  onSelectOfferDetails,
  onClickout,
}: {
  items: PreBookingComparisonItem[];
  lowestEquivalentOfferId?: string | null;
  activeClickoutOfferId?: string | null;
  onSelectOfferDetails: (item: PreBookingComparisonItem) => void;
  onClickout: (offerId: string) => void;
}) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const rowTransition = getMotionTransition("medium", "enter", prefersReducedMotion);

  const grouped = useMemo(() => {
    return GROUP_ORDER.map((group) => ({
      ...group,
      rows: items.filter((i) => i.classification === group.key),
    })).filter((g) => g.rows.length > 0);
  }, [items]);

  return (
    <div className="space-y-6">
      {grouped.map((group) => (
        <section
          key={group.key}
          aria-labelledby={`group-heading-${group.key}`}
          className="space-y-2.5"
        >
          <div>
            <h2
              id={`group-heading-${group.key}`}
              className="font-serif text-xl text-[var(--sd-ink)]"
            >
              {group.title} ({group.rows.length})
            </h2>
            <p className="text-xs text-[var(--sd-muted)]">{group.description}</p>
          </div>

          <div
            role="region"
            aria-label={`${group.title} comparison table (horizontally scrollable)`}
            tabIndex={0}
            className="w-full overflow-x-auto rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] shadow-[var(--sd-shadow-xs)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)]"
          >
            <table className="w-full min-w-[64rem] border-collapse text-left text-xs">
              <caption className="sr-only">{group.title} provider offers</caption>
              <thead>
                <tr className="border-b border-[var(--sd-border)] bg-[var(--sd-paper)] text-[var(--sd-ink)]">
                  <th
                    scope="col"
                    className="sticky left-0 z-10 bg-[var(--sd-paper)] px-4 py-3 font-semibold"
                  >
                    Provider
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Total payable
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Taxes &amp; fees
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Room &amp; rate
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Meal
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Cancellation
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Payment
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Availability
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Freshness
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Classification
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[var(--sd-border)]">
                {group.rows.map((item) => {
                  const { offer } = item;
                  const totalComplete =
                    offer.price.total_complete && offer.price.total !== null;
                  const isWinner =
                    group.key === "EQUIVALENT_RATE" &&
                    totalComplete &&
                    lowestEquivalentOfferId === offer.offer_id;

                  return (
                    <motion.tr
                      key={offer.offer_id}
                      initial={prefersReducedMotion ? false : { opacity: 0.92 }}
                      animate={{ opacity: 1 }}
                      transition={rowTransition}
                      className={cn(
                        "align-top",
                        isWinner
                          ? "bg-[var(--sd-info-bg)]/35 outline outline-1 -outline-offset-1 outline-[var(--sd-teal)]"
                          : "bg-[var(--sd-surface)]",
                      )}
                    >
                      <th
                        scope="row"
                        className={cn(
                          "sticky left-0 z-10 px-4 py-3.5 font-semibold text-[var(--sd-ink)]",
                          isWinner ? "bg-[var(--sd-info-bg)]" : "bg-[var(--sd-surface)]",
                        )}
                      >
                        <div className="space-y-1.5">
                          <span>{offer.provider}</span>
                          {isWinner && (
                            <div>
                              <Badge
                                tone="verified"
                                icon={
                                  <CheckCircle2
                                    className="h-3 w-3 shrink-0"
                                    aria-hidden="true"
                                  />
                                }
                              >
                                Lowest equivalent total
                              </Badge>
                            </div>
                          )}
                          {item.affiliate_disclosure && (
                            <p className="font-normal text-[var(--sd-muted)]">
                              {item.affiliate_disclosure}
                            </p>
                          )}
                        </div>
                      </th>

                      <td className="px-4 py-3.5">
                        <Price
                          total={offer.price.total}
                          currency={offer.currency}
                          totalComplete={totalComplete}
                          basis={offer.price.basis}
                          size="md"
                        />
                      </td>

                      <td className="px-4 py-3.5">
                        <PriceBreakdown price={offer.price} currency={offer.currency} />
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[var(--sd-ink)]">{offer.room.name}</p>
                        {offer.room.bed && (
                          <p className="text-[var(--sd-muted)]">{offer.room.bed}</p>
                        )}
                        {group.key !== "EQUIVALENT_RATE" &&
                          item.field_outcomes.length > 0 && (
                            <div className="mt-1.5">
                              <RateDifferences outcomes={item.field_outcomes} />
                            </div>
                          )}
                      </td>

                      <td className="px-4 py-3.5 text-[var(--sd-ink)]">
                        {offer.meal_plan ?? "Not specified"}
                      </td>

                      <td className="px-4 py-3.5 text-[var(--sd-ink)]">
                        <p className="font-medium">
                          {offer.cancellation.refundable === null
                            ? "Unknown"
                            : offer.cancellation.refundable
                              ? "Refundable"
                              : "Non-refundable"}
                        </p>
                        {offer.cancellation.policy_text && (
                          <p className="mt-0.5 max-w-44 text-[var(--sd-muted)]">
                            {offer.cancellation.policy_text}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-[var(--sd-ink)]">
                        {offer.payment.description ?? offer.payment.type.replace("_", " ")}
                      </td>

                      <td className="px-4 py-3.5 capitalize text-[var(--sd-ink)]">
                        {offer.availability}
                      </td>

                      <td className="px-4 py-3.5">
                        <FreshnessIndicator
                          observedAt={offer.observed_at}
                          expiresAt={offer.expires_at}
                          availability={offer.availability}
                          isStale={offer.is_stale}
                          availabilityState={item.availability_state}
                        />
                      </td>

                      <td className="px-4 py-3.5">
                        <PreBookingClassBadge
                          classification={item.classification}
                          availabilityState={item.availability_state}
                        />
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <div className="flex flex-col items-end gap-2">
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            loading={activeClickoutOfferId === offer.offer_id}
                            disabled={offer.availability === "unavailable"}
                            onClick={() => onClickout(offer.offer_id)}
                          >
                            <span>Select</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => onSelectOfferDetails(item)}
                          >
                            <Info className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Details</span>
                          </Button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}

export function HotelComparisonView({
  searchId,
  hotelId,
  fetchComparison = getSearchComparison,
  clickoutFn = createOfferClickout,
}: {
  searchId: string;
  hotelId: string;
  fetchComparison?: (
    sId: string,
    hId?: string,
    sortOrSignal?: SearchSortOption | AbortSignal,
    signal?: AbortSignal,
  ) => Promise<ComparisonResponse>;
  clickoutFn?: (
    request: ClickoutRequest,
    signal?: AbortSignal,
  ) => Promise<ClickoutResponse>;
}) {
  const searchParams = useSearchParams();
  const [sort, setSort] = useState<SearchSortOption>("lowest_equivalent_total");
  const [selectedOffer, setSelectedOffer] =
    useState<PreBookingComparisonItem | null>(null);
  const [toastOpen, setToastOpen] = useState(false);

  const comparison = useHotelComparison(searchId, hotelId, sort, fetchComparison);
  const clickout = useOfferClickout(clickoutFn);

  const draftFromUrl = useMemo(
    () => parseSearchDraftFromParams(searchParams),
    [searchParams],
  );
  const fallbackCriteria = useMemo(
    () => ({
      query: {
        type: draftFromUrl.queryType,
        value: draftFromUrl.queryValue || "Selected hotel",
        canonical_destination_id: draftFromUrl.canonicalDestinationId,
        canonical_hotel_id: hotelId,
      },
      stay: {
        check_in: draftFromUrl.checkIn,
        check_out: draftFromUrl.checkOut,
      },
      occupancy: {
        rooms: draftFromUrl.rooms,
        adults: draftFromUrl.adults,
        children: draftFromUrl.children,
        child_ages: draftFromUrl.childAges.filter((a): a is number => a !== null),
      },
      currency: "INR",
    }),
    [draftFromUrl, hotelId],
  );

  const comparisonData =
    comparison.status === "success" || comparison.status === "partial"
      ? comparison.data
      : null;

  const hotelHeader = comparisonData?.hotel ?? {
    canonical_hotel_id: hotelId,
    name: draftFromUrl.queryValue || "Selected property",
    address: "India",
    city: draftFromUrl.queryValue || "India",
    state: "IN",
    country_code: "IN" as const,
  };

  const criteria = comparisonData?.criteria ?? fallbackCriteria;
  const criteriaQueryString = serializeSearchCriteriaToParams(criteria).toString();

  const distinctProvidersWithOffers = useMemo(() => {
    if (!comparisonData) return 0;
    return new Set(comparisonData.offers.map((o) => o.offer.provider)).size;
  }, [comparisonData]);

  async function handleClickout(offerId: string) {
    const res = await clickout.triggerClickout(offerId, searchId);
    if (!res) {
      setToastOpen(true);
    }
  }

  return (
    <ToastProvider>
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <PreviewBadge isPreview={comparison.isPreview} />
        </div>

        <HotelDetailHeader
          hotel={hotelHeader}
          searchId={searchId}
          criteria={criteria}
          criteriaQueryString={criteriaQueryString}
          draftFromUrl={draftFromUrl}
        />

        {comparisonData && (
          <ProviderCoveragePanel providerRuns={comparisonData.provider_runs} />
        )}

        {/* Click-out disclosure + post-clickout booking tracking CTA */}
        <div className="rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-4 py-3 text-xs text-[var(--sd-muted)]">
          StayDrop does not process payments or hold room inventory. Selecting a provider
          opens their external site, which governs final price, room availability, checkout,
          and cancellation terms.
        </div>

        {clickout.status === "opened" && clickout.lastResponse && (
          <div
            role="status"
            className="flex flex-col gap-3 rounded-[var(--sd-radius-lg)] border border-[var(--sd-success-border)] bg-[var(--sd-success-bg)] p-4 text-[var(--sd-success-fg)] sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="space-y-1">
              <p className="text-sm font-semibold">
                Opened {clickout.lastResponse.provider} in a new tab
              </p>
              <p className="text-xs">
                {clickout.lastResponse.disclosure_text ??
                  "Booked? Add your reservation to track price changes."}
              </p>
            </div>
            <Link
              href="/bookings/intake/url"
              className={cn(buttonVariants({ variant: "primary", size: "sm" }))}
            >
              Booked? Add your reservation to track price changes
            </Link>
          </div>
        )}

        {clickout.status === "failed" && clickout.errorMessage && (
          <ErrorState
            title="Could not open provider link"
            message={clickout.errorMessage}
            onRetry={clickout.retry}
          />
        )}

        {comparison.status === "loading" && (
          <LoadingState label="Loading provider offers for comparison..." rows={5} />
        )}

        {comparison.status === "partial" && (
          <div
            role="status"
            className="rounded-[var(--sd-radius-md)] border border-[var(--sd-warning-border)] bg-[var(--sd-warning-bg)] px-4 py-3 text-xs text-[var(--sd-warning-fg)]"
          >
            {comparison.warning}
          </div>
        )}

        {comparisonData && (
          <>
            {distinctProvidersWithOffers === 1 && (
              <div
                role="status"
                className="rounded-[var(--sd-radius-md)] border border-[var(--sd-info-border)] bg-[var(--sd-info-bg)] px-4 py-2.5 text-xs text-[var(--sd-info-fg)]"
              >
                Only one source returned offers for this stay. Cross-platform comparison is
                limited until additional authorised sources respond.
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="comparison-sort-select"
                  className="text-xs font-medium text-[var(--sd-muted)]"
                >
                  Sort offers
                </label>
                <div className="w-64">
                  <Select
                    id="comparison-sort-select"
                    value={sort}
                    onValueChange={(val) => setSort(val as SearchSortOption)}
                    options={COMPARISON_SORT_OPTIONS}
                  />
                </div>
              </div>

              <Button variant="outline" size="sm" onClick={comparison.refresh}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Refresh offers</span>
              </Button>
            </div>

            {/* Desktop table */}
            <div className="hidden lg:block">
              <OfferComparisonTable
                items={comparisonData.offers}
                lowestEquivalentOfferId={comparisonData.lowest_equivalent_offer_id}
                activeClickoutOfferId={
                  clickout.status === "pending" ? clickout.activeOfferId : null
                }
                onSelectOfferDetails={setSelectedOffer}
                onClickout={handleClickout}
              />
            </div>

            {/* Mobile & tablet stacked offer cards */}
            <div className="space-y-4 lg:hidden">
              {comparisonData.offers.map((item) => (
                <OfferCard
                  key={item.offer.offer_id}
                  item={item}
                  isLowestEquivalent={
                    comparisonData.lowest_equivalent_offer_id === item.offer.offer_id
                  }
                  clickoutPending={
                    clickout.status === "pending" &&
                    clickout.activeOfferId === item.offer.offer_id
                  }
                  onSelectOfferDetails={setSelectedOffer}
                  onClickout={handleClickout}
                />
              ))}
            </div>
          </>
        )}

        {comparison.status === "empty" && (
          <EmptyState
            title="No offers available for this hotel"
            description={
              comparison.reason ??
              "Enabled providers returned no bookable offers for these dates and occupancy."
            }
            action={
              <Button variant="outline" size="sm" onClick={comparison.refresh}>
                Check again
              </Button>
            }
          />
        )}

        {comparison.status === "unavailable" && (
          <EmptyState
            title="Offer comparison currently unavailable"
            description={
              comparison.noLiveSource?.reason ??
              comparison.reason ??
              "Authorised rate comparison sources are not active right now."
            }
            action={
              <Button variant="outline" size="sm" onClick={comparison.refresh}>
                Retry
              </Button>
            }
          />
        )}

        {comparison.status === "error" && (
          <ErrorState
            title="Could not load hotel offers"
            message={comparison.error.message}
            onRetry={comparison.refresh}
          />
        )}

        <OfferDetailsDrawer
          item={selectedOffer}
          open={Boolean(selectedOffer)}
          onOpenChange={(open) => {
            if (!open) setSelectedOffer(null);
          }}
        />

        <Toast
          open={toastOpen}
          onOpenChange={setToastOpen}
          title="Provider handoff failed"
          description={
            clickout.errorMessage ?? "Unable to resolve an authorised provider link."
          }
        />
      </div>
    </ToastProvider>
  );
}
