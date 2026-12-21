"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileSearch,
  PencilLine,
  ShieldAlert,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type {
  BookingConfirmInput,
  BookingPriceBasis,
} from "@staydrop/contracts/booking.schema";
import type {
  ExtractedField,
  ExtractionResult,
  FieldConfidence,
} from "@staydrop/contracts/document-extraction.schema";
import type { OfferPaymentType } from "@staydrop/contracts/offer.schema";
import { SEARCH_OCCUPANCY_BOUNDS } from "@staydrop/config/search-quotas";
import { getNightsCount } from "@staydrop/i18n/date-format";
import { Button, useReducedMotionTransition } from "@staydrop/ui/button";
import { ErrorState } from "@staydrop/ui/empty-state";
import { Checkbox, FormField, Input, RadioGroup, Select } from "@staydrop/ui/form-field";
import { Badge } from "@staydrop/ui/status-badge";
import { cn, getMotionTransition, MOTION_DELAYS } from "@staydrop/ui/typography";

export interface ReviewDraft {
  hotel_name: string;
  property_location: string;
  city: string;
  check_in: string;
  check_out: string;
  rooms: number;
  adults: number;
  children: number;
  child_ages: Array<number | "">;
  room_category: string;
  bed_configuration: string;
  meal_plan: string;
  cancellation_refundable: "unknown" | "refundable" | "non_refundable";
  cancellation_summary: string;
  payment_type: OfferPaymentType;
  taxes_and_fees: string;
  price_basis: BookingPriceBasis | "ambiguous";
  total_amount: string;
  currency: string;
}

export interface ReviewValidationIssue {
  fieldKey: string;
  label: string;
  message: string;
}

export interface ReviewValidationResult {
  valid: boolean;
  issues: ReviewValidationIssue[];
}

const DECIMAL_MONEY_RE = /^\d+(?:\.\d{1,2})?$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function inferCityFromLocation(location: string | null | undefined): string {
  if (!location) return "";
  const parts = location
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0] ?? "";
  // Prefer second segment when formatted like "MI Road, Jaipur, Rajasthan"
  return parts[1] ?? parts[0] ?? "";
}

function normalizePaymentType(raw: string | null | undefined): OfferPaymentType {
  if (raw === "pay_now" || raw === "pay_later" || raw === "deposit") {
    return raw;
  }
  if (raw === "pay_at_hotel") {
    return "pay_later";
  }
  if (raw === "partial_prepay") {
    return "deposit";
  }
  return "unknown";
}

export function createInitialReviewDraft(
  extraction: ExtractionResult | null,
): ReviewDraft {
  const fields = extraction?.fields;
  const occ = fields?.occupancy.value;
  const childrenCount = occ?.children ?? 0;
  const extractedAges = occ?.child_ages ?? [];
  const childAges: Array<number | ""> = Array.from(
    { length: childrenCount },
    (_, idx) => (typeof extractedAges[idx] === "number" ? extractedAges[idx] : ""),
  );

  const location = fields?.property_location?.value ?? "";
  const refundableVal = fields?.cancellation_refundable?.value;
  const refundableSelection: ReviewDraft["cancellation_refundable"] =
    refundableVal === true
      ? "refundable"
      : refundableVal === false
        ? "non_refundable"
        : "unknown";

  return {
    hotel_name: fields?.hotel_name.value ?? "",
    property_location: location,
    city: inferCityFromLocation(location),
    check_in: fields?.check_in.value ?? "",
    check_out: fields?.check_out.value ?? "",
    rooms: occ?.rooms ?? 1,
    adults: occ?.adults ?? 2,
    children: childrenCount,
    child_ages: childAges,
    room_category: fields?.room_name.value ?? "",
    bed_configuration: fields?.bed_configuration?.value ?? "",
    meal_plan: fields?.meal_plan.value ?? "unknown",
    cancellation_refundable: refundableSelection,
    cancellation_summary: fields?.cancellation_summary.value ?? "",
    payment_type: normalizePaymentType(fields?.payment_type.value ?? null),
    taxes_and_fees: fields?.taxes_and_fees?.value ?? "",
    price_basis: fields?.price_basis?.value ?? "full_stay",
    total_amount: fields?.total_amount.value ?? "",
    currency: fields?.currency.value ?? "INR",
  };
}

export function validateReviewDraft(
  draft: ReviewDraft,
  extraction: ExtractionResult | null,
): ReviewValidationResult {
  const issues: ReviewValidationIssue[] = [];

  if (!draft.hotel_name.trim()) {
    issues.push({
      fieldKey: "hotel_name",
      label: "Hotel or property name",
      message: "Enter the hotel or property name from your confirmation.",
    });
  }

  if (!draft.property_location.trim()) {
    issues.push({
      fieldKey: "property_location",
      label: "Property address or location",
      message: "Enter the property address or locality in India.",
    });
  }

  if (!draft.city.trim()) {
    issues.push({
      fieldKey: "city",
      label: "City",
      message: "Enter the city for this property.",
    });
  }

  if (!ISO_DATE_RE.test(draft.check_in)) {
    issues.push({
      fieldKey: "check_in",
      label: "Check-in date",
      message: "Enter a valid check-in date (YYYY-MM-DD).",
    });
  }

  if (!ISO_DATE_RE.test(draft.check_out)) {
    issues.push({
      fieldKey: "check_out",
      label: "Check-out date",
      message: "Enter a valid check-out date (YYYY-MM-DD).",
    });
  } else if (ISO_DATE_RE.test(draft.check_in) && draft.check_out <= draft.check_in) {
    issues.push({
      fieldKey: "check_out",
      label: "Check-out date",
      message: "Check-out must be after check-in.",
    });
  }

  if (draft.rooms < 1 || draft.rooms > SEARCH_OCCUPANCY_BOUNDS.MAX_ROOMS) {
    issues.push({
      fieldKey: "rooms",
      label: "Rooms",
      message: `Rooms must be between 1 and ${SEARCH_OCCUPANCY_BOUNDS.MAX_ROOMS}.`,
    });
  }

  if (draft.adults < 1 || draft.adults > SEARCH_OCCUPANCY_BOUNDS.MAX_ADULTS) {
    issues.push({
      fieldKey: "adults",
      label: "Adults",
      message: `Adults must be between 1 and ${SEARCH_OCCUPANCY_BOUNDS.MAX_ADULTS}.`,
    });
  }

  if (draft.children > 0) {
    for (let i = 0; i < draft.children; i += 1) {
      const age = draft.child_ages[i];
      if (
        age === "" ||
        typeof age !== "number" ||
        !Number.isInteger(age) ||
        age < SEARCH_OCCUPANCY_BOUNDS.MIN_CHILD_AGE ||
        age > SEARCH_OCCUPANCY_BOUNDS.MAX_CHILD_AGE
      ) {
        issues.push({
          fieldKey: `child_age_${i}`,
          label: `Child ${i + 1} age`,
          message: `Select age (${SEARCH_OCCUPANCY_BOUNDS.MIN_CHILD_AGE}-${SEARCH_OCCUPANCY_BOUNDS.MAX_CHILD_AGE}) for child ${i + 1}.`,
        });
      }
    }
  }

  if (!draft.room_category.trim()) {
    issues.push({
      fieldKey: "room_category",
      label: "Room category",
      message: "Enter the booked room category.",
    });
  }

  if (draft.price_basis === "ambiguous") {
    issues.push({
      fieldKey: "price_basis",
      label: "Price basis",
      message: "Choose whether the extracted amount is full stay, per night, or a deposit.",
    });
  }

  if (!DECIMAL_MONEY_RE.test(draft.total_amount.trim()) || Number(draft.total_amount) <= 0) {
    issues.push({
      fieldKey: "total_amount",
      label: "Booked amount",
      message: "Enter a valid decimal amount greater than 0 (for example 14200.00).",
    });
  }

  if (draft.taxes_and_fees.trim() && !DECIMAL_MONEY_RE.test(draft.taxes_and_fees.trim())) {
    issues.push({
      fieldKey: "taxes_and_fees",
      label: "Taxes and fees",
      message: "Enter taxes and fees as a valid decimal string or leave blank if unknown.",
    });
  }

  if (!draft.currency.trim()) {
    issues.push({
      fieldKey: "currency",
      label: "Currency",
      message: "Currency is required (default INR).",
    });
  }

  const contradictory = extraction?.contradictory_fields ?? [];
  if (
    contradictory.includes("cancellation_summary") &&
    draft.cancellation_refundable === "unknown" &&
    !draft.cancellation_summary.trim()
  ) {
    issues.push({
      fieldKey: "cancellation_summary",
      label: "Cancellation terms",
      message:
        "Resolve the conflicting cancellation summary or confirm your exact clause.",
    });
  }

  return {
    valid: issues.length === 0,
    issues,
  };
}

export function buildConfirmPayload(
  draft: ReviewDraft,
  editedFields: string[],
  confirmedAccurate: boolean,
): BookingConfirmInput {
  const refundable: boolean | null =
    draft.cancellation_refundable === "refundable"
      ? true
      : draft.cancellation_refundable === "non_refundable"
        ? false
        : null;

  return {
    hotel_name: draft.hotel_name.trim(),
    property_location: draft.property_location.trim(),
    city: draft.city.trim(),
    check_in: draft.check_in.trim(),
    check_out: draft.check_out.trim(),
    occupancy: {
      rooms: draft.rooms,
      adults: draft.adults,
      children: draft.children,
      child_ages:
        draft.children > 0
          ? draft.child_ages.slice(0, draft.children).map((age) => Number(age))
          : [],
    },
    room_category: draft.room_category.trim(),
    bed_configuration: draft.bed_configuration.trim()
      ? draft.bed_configuration.trim()
      : null,
    meal_plan:
      draft.meal_plan === "unknown" || !draft.meal_plan.trim()
        ? null
        : draft.meal_plan.trim(),
    cancellation: {
      refundable,
      deadline: null,
      penalty_amount: null,
      policy_text: draft.cancellation_summary.trim()
        ? draft.cancellation_summary.trim()
        : null,
      timezone: "Asia/Kolkata",
    },
    payment: {
      type: draft.payment_type,
      description: draft.payment_type === "unknown" ? null : draft.payment_type,
    },
    taxes_and_fees: draft.taxes_and_fees.trim()
      ? draft.taxes_and_fees.trim()
      : null,
    original_total: draft.total_amount.trim(),
    price_basis:
      draft.price_basis === "ambiguous" ? "full_stay" : draft.price_basis,
    currency: draft.currency.trim().toUpperCase(),
    edited_fields: editedFields,
    confirmed_accurate: confirmedAccurate,
  };
}

function ConfidenceIndicator({
  confidence,
  isContradictory,
  isEdited,
}: {
  confidence?: FieldConfidence;
  isContradictory?: boolean;
  isEdited?: boolean;
}) {
  if (!confidence && !isContradictory && !isEdited) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {isContradictory ? (
        <Badge
          tone="warning"
          icon={<AlertTriangle className="h-3 w-3" aria-hidden="true" />}
        >
          Conflicting text — verify
        </Badge>
      ) : confidence === "high" ? (
        <Badge
          tone="verified"
          icon={<CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
        >
          High confidence
        </Badge>
      ) : confidence === "medium" ? (
        <Badge
          tone="warning"
          icon={<AlertTriangle className="h-3 w-3" aria-hidden="true" />}
        >
          Review suggested
        </Badge>
      ) : confidence === "low" ? (
        <Badge
          tone="error"
          icon={<ShieldAlert className="h-3 w-3" aria-hidden="true" />}
        >
          Manual entry required
        </Badge>
      ) : null}

      {isEdited ? (
        <Badge
          tone="teal"
          icon={<PencilLine className="h-3 w-3" aria-hidden="true" />}
        >
          Edited
        </Badge>
      ) : null}
    </div>
  );
}

export interface ExtractionReviewFormProps {
  extraction: ExtractionResult | null;
  sourceMode: "url" | "pdf" | "manual" | null;
  isSubmitting?: boolean;
  submitError?: string | null;
  onConfirm: (payload: BookingConfirmInput) => Promise<void> | void;
  onBackToIntake?: () => void;
}

const MEAL_PLAN_OPTIONS = [
  { value: "unknown", label: "Unknown — keep unconfirmed" },
  { value: "Room only", label: "Room only (explicit on booking)" },
  { value: "Breakfast included", label: "Breakfast included" },
  { value: "Half board", label: "Half board (breakfast + dinner)" },
  { value: "Full board", label: "Full board" },
  { value: "All inclusive", label: "All inclusive" },
];

const CANCELLATION_OPTIONS = [
  { value: "unknown", label: "Unknown — keep cancellation status unconfirmed" },
  { value: "refundable", label: "Refundable (free cancellation before deadline)" },
  { value: "non_refundable", label: "Non-refundable" },
];

const PAYMENT_OPTIONS = [
  { value: "unknown", label: "Unknown — keep payment timing unconfirmed" },
  { value: "pay_now", label: "Paid online / Pay now" },
  { value: "pay_later", label: "Pay at hotel / Pay later" },
  { value: "deposit", label: "Partial prepayment / deposit" },
];

const PRICE_BASIS_OPTIONS = [
  { value: "full_stay", label: "Full-stay total payable" },
  { value: "per_night", label: "Per-night rate" },
  { value: "deposit", label: "Deposit or partial amount only" },
];

export function ExtractionReviewForm({
  extraction,
  sourceMode,
  isSubmitting = false,
  submitError = null,
  onConfirm,
  onBackToIntake,
}: ExtractionReviewFormProps) {
  const [draft, setDraft] = useState<ReviewDraft>(() =>
    createInitialReviewDraft(extraction),
  );
  const [editedSet, setEditedSet] = useState<Set<string>>(() => new Set());
  const [confirmedAccurate, setConfirmedAccurate] = useState(false);
  const [evidenceOpen, setEvidenceOpen] = useState(Boolean(extraction));
  const [activeEvidenceKey, setActiveEvidenceKey] = useState<string | null>(null);

  const prefersReducedMotion = Boolean(useReducedMotion());
  const { transition: groupTransition } = useReducedMotionTransition("fast", "enter");

  const validation = useMemo(
    () => validateReviewDraft(draft, extraction),
    [draft, extraction],
  );

  const issueByField = useMemo(() => {
    const map = new Map<string, string>();
    for (const issue of validation.issues) {
      if (!map.has(issue.fieldKey)) {
        map.set(issue.fieldKey, issue.message);
      }
    }
    return map;
  }, [validation.issues]);

  const contradictorySet = useMemo(
    () => new Set(extraction?.contradictory_fields ?? []),
    [extraction?.contradictory_fields],
  );

  const nights = useMemo(() => {
    if (!ISO_DATE_RE.test(draft.check_in) || !ISO_DATE_RE.test(draft.check_out)) {
      return null;
    }
    const n = getNightsCount(draft.check_in, draft.check_out);
    return n !== null && n > 0 ? n : null;
  }, [draft.check_in, draft.check_out]);

  function updateField<K extends keyof ReviewDraft>(
    key: K,
    value: ReviewDraft[K],
    evidenceFieldKey?: string,
  ) {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setEditedSet((prev) => {
      const next = new Set(prev);
      next.add(String(key));
      return next;
    });
    if (evidenceFieldKey) {
      setActiveEvidenceKey(evidenceFieldKey);
    }
  }

  function updateChildrenCount(nextCount: number) {
    setDraft((prev) => {
      const bounded = Math.max(
        0,
        Math.min(SEARCH_OCCUPANCY_BOUNDS.MAX_CHILDREN, nextCount),
      );
      const nextAges = Array.from({ length: bounded }, (_, idx) =>
        prev.child_ages[idx] !== undefined ? prev.child_ages[idx] : "",
      );
      return {
        ...prev,
        children: bounded,
        child_ages: nextAges,
      };
    });
    setEditedSet((prev) => {
      const next = new Set(prev);
      next.add("occupancy");
      return next;
    });
  }

  function updateChildAge(index: number, rawAge: string) {
    setDraft((prev) => {
      const nextAges = [...prev.child_ages];
      nextAges[index] = rawAge === "" ? "" : Number(rawAge);
      return { ...prev, child_ages: nextAges };
    });
    setEditedSet((prev) => {
      const next = new Set(prev);
      next.add("child_ages");
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validation.valid || !confirmedAccurate || isSubmitting) {
      return;
    }
    const payload = buildConfirmPayload(
      draft,
      Array.from(editedSet),
      confirmedAccurate,
    );
    await onConfirm(payload);
  }

  const evidenceEntries: Array<{
    key: string;
    label: string;
    field?: ExtractedField<unknown>;
  }> = extraction
    ? [
        { key: "hotel_name", label: "Property name", field: extraction.fields.hotel_name },
        {
          key: "property_location",
          label: "Location",
          field: extraction.fields.property_location,
        },
        { key: "check_in", label: "Check-in", field: extraction.fields.check_in },
        { key: "check_out", label: "Check-out", field: extraction.fields.check_out },
        { key: "occupancy", label: "Guests & rooms", field: extraction.fields.occupancy },
        { key: "room_name", label: "Room category", field: extraction.fields.room_name },
        {
          key: "bed_configuration",
          label: "Bed configuration",
          field: extraction.fields.bed_configuration,
        },
        { key: "meal_plan", label: "Meal plan", field: extraction.fields.meal_plan },
        {
          key: "cancellation_summary",
          label: "Cancellation terms",
          field: extraction.fields.cancellation_summary,
        },
        {
          key: "payment_type",
          label: "Payment terms",
          field: extraction.fields.payment_type,
        },
        {
          key: "taxes_and_fees",
          label: "Taxes & fees",
          field: extraction.fields.taxes_and_fees,
        },
        {
          key: "price_basis",
          label: "Price basis",
          field: extraction.fields.price_basis,
        },
        {
          key: "total_amount",
          label: "Total amount",
          field: extraction.fields.total_amount,
        },
      ]
    : [];

  const fields = extraction?.fields;
  const confirmDisabled = !validation.valid || !confirmedAccurate || isSubmitting;

  const isLowOrContradictory = (key: string, conf?: FieldConfidence) =>
    conf === "low" || contradictorySet.has(key);

  const mealOptions =
    draft.meal_plan &&
    !MEAL_PLAN_OPTIONS.some((opt) => opt.value === draft.meal_plan)
      ? [
          ...MEAL_PLAN_OPTIONS,
          { value: draft.meal_plan, label: `${draft.meal_plan} (extracted)` },
        ]
      : MEAL_PLAN_OPTIONS;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-4 py-3">
        <div>
          <h2 className="font-serif text-xl font-normal text-[var(--sd-ink)]">
            {sourceMode === "manual"
              ? "Enter and confirm your reservation"
              : "Review extracted reservation details"}
          </h2>
          <p className="text-xs text-[var(--sd-muted)]">
            Unknown meal, cancellation, or payment terms remain explicitly unknown unless
            you confirm them. Monitoring only starts after confirmation if an authorised
            source is available.
          </p>
        </div>
        {onBackToIntake ? (
          <Button type="button" variant="ghost" size="sm" onClick={onBackToIntake}>
            Start over
          </Button>
        ) : null}
      </div>

      {extraction && extraction.warnings.length > 0 ? (
        <div
          role="status"
          className="space-y-1.5 rounded-[var(--sd-radius-md)] border border-[var(--sd-warning-border)] bg-[var(--sd-warning-bg)] px-4 py-3 text-sm text-[var(--sd-warning-fg)]"
        >
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Verification notes from extraction</span>
          </div>
          <ul className="list-disc space-y-1 pl-5 text-xs">
            {extraction.warnings.map((warning, i) => (
              <li key={i}>{warning}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {!validation.valid ? (
        <div
          role="alert"
          className="space-y-2 rounded-[var(--sd-radius-md)] border border-[var(--sd-warning-border)] bg-[var(--sd-warning-bg)] px-4 py-3 text-sm text-[var(--sd-warning-fg)]"
        >
          <div className="flex items-center gap-2 font-medium">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Complete {validation.issues.length} required{" "}
              {validation.issues.length === 1 ? "item" : "items"} before confirming:
            </span>
          </div>
          <ul className="list-disc space-y-0.5 pl-5 text-xs">
            {validation.issues.map((issue) => (
              <li key={issue.fieldKey}>
                <span className="font-medium">{issue.label}:</span> {issue.message}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-6">
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* 1. Property */}
          <motion.fieldset
            initial={prefersReducedMotion || !extraction ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={groupTransition}
            className="space-y-4 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5"
          >
            <legend className="px-1 text-sm font-semibold text-[var(--sd-ink)]">
              1. Property
            </legend>

            <div className="space-y-1.5">
              <ConfidenceIndicator
                confidence={fields?.hotel_name.confidence}
                isContradictory={contradictorySet.has("hotel_name")}
                isEdited={editedSet.has("hotel_name")}
              />
              <FormField
                id="review-hotel-name"
                label="Hotel or property name"
                error={issueByField.get("hotel_name")}
                required
              >
                {({ id, describedBy, invalid }) => (
                  <Input
                    id={id}
                    value={draft.hotel_name}
                    aria-describedby={describedBy}
                    state={invalid ? "error" : "default"}
                    className={
                      !invalid &&
                      isLowOrContradictory("hotel_name", fields?.hotel_name.confidence)
                        ? "border-[var(--sd-warning-border)]"
                        : undefined
                    }
                    onFocus={() => setActiveEvidenceKey("hotel_name")}
                    onChange={(e) =>
                      updateField("hotel_name", e.target.value, "hotel_name")
                    }
                  />
                )}
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <ConfidenceIndicator
                  confidence={fields?.property_location?.confidence}
                  isContradictory={contradictorySet.has("property_location")}
                  isEdited={editedSet.has("property_location")}
                />
                <FormField
                  id="review-property-location"
                  label="Address or locality"
                  error={issueByField.get("property_location")}
                  required
                >
                  {({ id, describedBy, invalid }) => (
                    <Input
                      id={id}
                      value={draft.property_location}
                      placeholder="Street, area, state"
                      aria-describedby={describedBy}
                      state={invalid ? "error" : "default"}
                      onFocus={() => setActiveEvidenceKey("property_location")}
                      onChange={(e) =>
                        updateField(
                          "property_location",
                          e.target.value,
                          "property_location",
                        )
                      }
                    />
                  )}
                </FormField>
              </div>

              <div className="space-y-1.5">
                <ConfidenceIndicator isEdited={editedSet.has("city")} />
                <FormField
                  id="review-city"
                  label="City (India)"
                  error={issueByField.get("city")}
                  required
                >
                  {({ id, describedBy, invalid }) => (
                    <Input
                      id={id}
                      value={draft.city}
                      placeholder="e.g. Jaipur"
                      aria-describedby={describedBy}
                      state={invalid ? "error" : "default"}
                      onChange={(e) => updateField("city", e.target.value)}
                    />
                  )}
                </FormField>
              </div>
            </div>
          </motion.fieldset>

          {/* 2. Stay Dates */}
          <motion.fieldset
            initial={prefersReducedMotion || !extraction ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={getMotionTransition("fast", "enter", prefersReducedMotion, extraction ? MOTION_DELAYS.staggerStep : 0)}
            className="space-y-4 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5"
          >
            <legend className="px-1 text-sm font-semibold text-[var(--sd-ink)]">
              2. Stay dates
            </legend>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <ConfidenceIndicator
                  confidence={fields?.check_in.confidence}
                  isEdited={editedSet.has("check_in")}
                />
                <FormField
                  id="review-check-in"
                  label="Check-in date"
                  error={issueByField.get("check_in")}
                  required
                >
                  {({ id, describedBy, invalid }) => (
                    <Input
                      id={id}
                      type="date"
                      value={draft.check_in}
                      aria-describedby={describedBy}
                      state={invalid ? "error" : "default"}
                      className="font-mono tabular-nums"
                      onFocus={() => setActiveEvidenceKey("check_in")}
                      onChange={(e) =>
                        updateField("check_in", e.target.value, "check_in")
                      }
                    />
                  )}
                </FormField>
              </div>

              <div className="space-y-1.5">
                <ConfidenceIndicator
                  confidence={fields?.check_out.confidence}
                  isEdited={editedSet.has("check_out")}
                />
                <FormField
                  id="review-check-out"
                  label="Check-out date"
                  hint={nights ? `${nights} ${nights === 1 ? "night" : "nights"}` : undefined}
                  error={issueByField.get("check_out")}
                  required
                >
                  {({ id, describedBy, invalid }) => (
                    <Input
                      id={id}
                      type="date"
                      value={draft.check_out}
                      aria-describedby={describedBy}
                      state={invalid ? "error" : "default"}
                      className="font-mono tabular-nums"
                      onFocus={() => setActiveEvidenceKey("check_out")}
                      onChange={(e) =>
                        updateField("check_out", e.target.value, "check_out")
                      }
                    />
                  )}
                </FormField>
              </div>
            </div>
          </motion.fieldset>

          {/* 3. Guests & Rooms */}
          <motion.fieldset
            initial={prefersReducedMotion || !extraction ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={getMotionTransition("fast", "enter", prefersReducedMotion, extraction ? MOTION_DELAYS.staggerStep * 2 : 0)}
            className="space-y-4 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5"
          >
            <legend className="px-1 text-sm font-semibold text-[var(--sd-ink)]">
              3. Guests and rooms
            </legend>

            <ConfidenceIndicator
              confidence={fields?.occupancy.confidence}
              isEdited={editedSet.has("occupancy") || editedSet.has("child_ages")}
            />

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                id="review-rooms"
                label="Rooms"
                error={issueByField.get("rooms")}
                required
              >
                {({ id, describedBy, invalid }) => (
                  <Input
                    id={id}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={SEARCH_OCCUPANCY_BOUNDS.MAX_ROOMS}
                    value={draft.rooms}
                    aria-describedby={describedBy}
                    state={invalid ? "error" : "default"}
                    className="font-mono tabular-nums"
                    onFocus={() => setActiveEvidenceKey("occupancy")}
                    onChange={(e) =>
                      updateField("rooms", Number(e.target.value) || 1, "occupancy")
                    }
                  />
                )}
              </FormField>

              <FormField
                id="review-adults"
                label="Adults"
                error={issueByField.get("adults")}
                required
              >
                {({ id, describedBy, invalid }) => (
                  <Input
                    id={id}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={SEARCH_OCCUPANCY_BOUNDS.MAX_ADULTS}
                    value={draft.adults}
                    aria-describedby={describedBy}
                    state={invalid ? "error" : "default"}
                    className="font-mono tabular-nums"
                    onFocus={() => setActiveEvidenceKey("occupancy")}
                    onChange={(e) =>
                      updateField("adults", Number(e.target.value) || 1, "occupancy")
                    }
                  />
                )}
              </FormField>

              <FormField id="review-children" label="Children (0-17)">
                {({ id, describedBy }) => (
                  <Input
                    id={id}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={SEARCH_OCCUPANCY_BOUNDS.MAX_CHILDREN}
                    value={draft.children}
                    aria-describedby={describedBy}
                    className="font-mono tabular-nums"
                    onFocus={() => setActiveEvidenceKey("occupancy")}
                    onChange={(e) => updateChildrenCount(Number(e.target.value) || 0)}
                  />
                )}
              </FormField>
            </div>

            {draft.children > 0 ? (
              <div className="space-y-3 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-3.5">
                <p className="text-xs font-medium text-[var(--sd-ink)]">
                  Child ages at check-in (required for accurate hotel rate checks)
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {Array.from({ length: draft.children }, (_, idx) => {
                    const ageVal = draft.child_ages[idx];
                    return (
                      <FormField
                        key={idx}
                        id={`review-child-age-${idx}`}
                        label={`Child ${idx + 1} age`}
                        error={issueByField.get(`child_age_${idx}`)}
                        required
                      >
                        {({ id, describedBy, invalid }) => (
                          <Select
                            id={id}
                            value={ageVal === "" || ageVal === undefined ? "" : String(ageVal)}
                            onValueChange={(val) => updateChildAge(idx, val)}
                            ariaDescribedBy={describedBy}
                            state={invalid ? "error" : "default"}
                            placeholder="Select age"
                            options={Array.from(
                              {
                                length:
                                  SEARCH_OCCUPANCY_BOUNDS.MAX_CHILD_AGE -
                                  SEARCH_OCCUPANCY_BOUNDS.MIN_CHILD_AGE +
                                  1,
                              },
                              (_, age) => ({
                                value: String(age),
                                label: age === 0 ? "Under 1 year (0)" : `${age} years`,
                              }),
                            )}
                          />
                        )}
                      </FormField>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </motion.fieldset>

          {/* 4. Room & Meal */}
          <motion.fieldset
            initial={prefersReducedMotion || !extraction ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={getMotionTransition("fast", "enter", prefersReducedMotion, extraction ? MOTION_DELAYS.staggerStep * 3 : 0)}
            className="space-y-4 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5"
          >
            <legend className="px-1 text-sm font-semibold text-[var(--sd-ink)]">
              4. Room, bedding, and meal plan
            </legend>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <ConfidenceIndicator
                  confidence={fields?.room_name.confidence}
                  isEdited={editedSet.has("room_category")}
                />
                <FormField
                  id="review-room-category"
                  label="Room category"
                  error={issueByField.get("room_category")}
                  required
                >
                  {({ id, describedBy, invalid }) => (
                    <Input
                      id={id}
                      value={draft.room_category}
                      aria-describedby={describedBy}
                      state={invalid ? "error" : "default"}
                      onFocus={() => setActiveEvidenceKey("room_name")}
                      onChange={(e) =>
                        updateField("room_category", e.target.value, "room_name")
                      }
                    />
                  )}
                </FormField>
              </div>

              <div className="space-y-1.5">
                <ConfidenceIndicator
                  confidence={fields?.bed_configuration?.confidence}
                  isEdited={editedSet.has("bed_configuration")}
                />
                <FormField
                  id="review-bed-configuration"
                  label="Bed configuration (leave blank if unknown)"
                >
                  {({ id, describedBy }) => (
                    <Input
                      id={id}
                      value={draft.bed_configuration}
                      placeholder="Unknown — e.g. 1 King Bed"
                      aria-describedby={describedBy}
                      onFocus={() => setActiveEvidenceKey("bed_configuration")}
                      onChange={(e) =>
                        updateField(
                          "bed_configuration",
                          e.target.value,
                          "bed_configuration",
                        )
                      }
                    />
                  )}
                </FormField>
              </div>
            </div>

            <div className="space-y-1.5">
              <ConfidenceIndicator
                confidence={fields?.meal_plan.confidence}
                isEdited={editedSet.has("meal_plan")}
              />
              <FormField
                id="review-meal-plan"
                label="Meal plan"
                hint="Keep as Unknown if your voucher does not explicitly confirm meals."
              >
                {({ id, describedBy }) => (
                  <Select
                    id={id}
                    value={draft.meal_plan}
                    onValueChange={(val) => updateField("meal_plan", val, "meal_plan")}
                    ariaDescribedBy={describedBy}
                    options={mealOptions}
                  />
                )}
              </FormField>
            </div>
          </motion.fieldset>

          {/* 5. Cancellation & Payment */}
          <motion.fieldset
            initial={prefersReducedMotion || !extraction ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={getMotionTransition("fast", "enter", prefersReducedMotion, extraction ? MOTION_DELAYS.staggerStep * 4 : 0)}
            className={cn(
              "space-y-4 rounded-[var(--sd-radius-lg)] border bg-[var(--sd-surface)] p-5",
              contradictorySet.has("cancellation_summary")
                ? "border-[var(--sd-warning-border)]"
                : "border-[var(--sd-border)]",
            )}
          >
            <legend className="px-1 text-sm font-semibold text-[var(--sd-ink)]">
              5. Cancellation and payment conditions
            </legend>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <ConfidenceIndicator
                  confidence={fields?.cancellation_refundable?.confidence}
                  isContradictory={contradictorySet.has("cancellation_summary")}
                  isEdited={editedSet.has("cancellation_refundable")}
                />
                <FormField
                  id="review-cancellation-refundable"
                  label="Refundability"
                  hint="Unknown stays null — never assumed non-refundable or free."
                >
                  {({ id, describedBy }) => (
                    <Select
                      id={id}
                      value={draft.cancellation_refundable}
                      onValueChange={(val) =>
                        updateField(
                          "cancellation_refundable",
                          val as ReviewDraft["cancellation_refundable"],
                          "cancellation_summary",
                        )
                      }
                      ariaDescribedBy={describedBy}
                      options={CANCELLATION_OPTIONS}
                    />
                  )}
                </FormField>
              </div>

              <div className="space-y-1.5">
                <ConfidenceIndicator
                  confidence={fields?.payment_type.confidence}
                  isEdited={editedSet.has("payment_type")}
                />
                <FormField id="review-payment-type" label="Payment timing">
                  {({ id, describedBy }) => (
                    <Select
                      id={id}
                      value={draft.payment_type}
                      onValueChange={(val) =>
                        updateField(
                          "payment_type",
                          val as OfferPaymentType,
                          "payment_type",
                        )
                      }
                      ariaDescribedBy={describedBy}
                      options={PAYMENT_OPTIONS}
                    />
                  )}
                </FormField>
              </div>
            </div>

            <div className="space-y-1.5">
              <ConfidenceIndicator
                confidence={fields?.cancellation_summary.confidence}
                isContradictory={contradictorySet.has("cancellation_summary")}
                isEdited={editedSet.has("cancellation_summary")}
              />
              <FormField
                id="review-cancellation-summary"
                label="Cancellation policy summary (leave blank if unknown)"
                error={issueByField.get("cancellation_summary")}
              >
                {({ id, describedBy, invalid }) => (
                  <Input
                    id={id}
                    value={draft.cancellation_summary}
                    placeholder="Unknown — paste exact deadline or retention terms if known"
                    aria-describedby={describedBy}
                    state={invalid ? "error" : "default"}
                    onFocus={() => setActiveEvidenceKey("cancellation_summary")}
                    onChange={(e) =>
                      updateField(
                        "cancellation_summary",
                        e.target.value,
                        "cancellation_summary",
                      )
                    }
                  />
                )}
              </FormField>
            </div>
          </motion.fieldset>

          {/* 6. Taxes, Price Basis & Total */}
          <motion.fieldset
            initial={prefersReducedMotion || !extraction ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={getMotionTransition("fast", "enter", prefersReducedMotion, extraction ? MOTION_DELAYS.staggerStep * 5 : 0)}
            className={cn(
              "space-y-4 rounded-[var(--sd-radius-lg)] border bg-[var(--sd-surface)] p-5",
              draft.price_basis === "ambiguous"
                ? "border-[var(--sd-warning-border)]"
                : "border-[var(--sd-border)]",
            )}
          >
            <legend className="px-1 text-sm font-semibold text-[var(--sd-ink)]">
              6. Taxes, fees, and total paid
            </legend>

            {draft.price_basis === "ambiguous" ? (
              <div
                role="status"
                className="space-y-2 rounded-[var(--sd-radius-md)] border border-[var(--sd-warning-border)] bg-[var(--sd-warning-bg)] p-3.5 text-sm text-[var(--sd-warning-fg)]"
              >
                <div className="flex items-center gap-2 font-medium">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Clarify ambiguous price basis</span>
                </div>
                <p className="text-xs">
                  Your voucher shows an amount without clearly stating whether it covers the
                  full stay, one night, or a deposit. Choose what the amount represents:
                </p>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <ConfidenceIndicator
                confidence={fields?.price_basis?.confidence}
                isEdited={editedSet.has("price_basis")}
              />
              <p className="text-sm font-medium text-[var(--sd-ink)]">
                What does the extracted amount represent?
              </p>
              <RadioGroup
                ariaLabel="Extracted price basis"
                value={draft.price_basis === "ambiguous" ? "" : draft.price_basis}
                onValueChange={(val) =>
                  updateField("price_basis", val as BookingPriceBasis, "price_basis")
                }
                options={PRICE_BASIS_OPTIONS}
              />
              {issueByField.get("price_basis") ? (
                <p role="alert" className="text-xs font-medium text-[var(--sd-error-fg)]">
                  {issueByField.get("price_basis")}
                </p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <ConfidenceIndicator
                  confidence={fields?.taxes_and_fees?.confidence}
                  isEdited={editedSet.has("taxes_and_fees")}
                />
                <FormField
                  id="review-taxes-fees"
                  label="Taxes & fees (blank if unknown)"
                  error={issueByField.get("taxes_and_fees")}
                >
                  {({ id, describedBy, invalid }) => (
                    <Input
                      id={id}
                      inputMode="decimal"
                      value={draft.taxes_and_fees}
                      placeholder="Unknown"
                      aria-describedby={describedBy}
                      state={invalid ? "error" : "default"}
                      className="font-mono tabular-nums"
                      onFocus={() => setActiveEvidenceKey("taxes_and_fees")}
                      onChange={(e) =>
                        updateField("taxes_and_fees", e.target.value, "taxes_and_fees")
                      }
                    />
                  )}
                </FormField>
              </div>

              <div className="space-y-1.5">
                <ConfidenceIndicator
                  confidence={fields?.total_amount.confidence}
                  isEdited={editedSet.has("total_amount")}
                />
                <FormField
                  id="review-total-amount"
                  label="Booked amount"
                  error={issueByField.get("total_amount")}
                  required
                >
                  {({ id, describedBy, invalid }) => (
                    <Input
                      id={id}
                      inputMode="decimal"
                      value={draft.total_amount}
                      placeholder="14200.00"
                      aria-describedby={describedBy}
                      state={invalid ? "error" : "default"}
                      className="font-mono tabular-nums"
                      onFocus={() => setActiveEvidenceKey("total_amount")}
                      onChange={(e) =>
                        updateField("total_amount", e.target.value, "total_amount")
                      }
                    />
                  )}
                </FormField>
              </div>

              <div className="space-y-1.5">
                <ConfidenceIndicator
                  confidence={fields?.currency.confidence}
                  isEdited={editedSet.has("currency")}
                />
                <FormField
                  id="review-currency"
                  label="Currency"
                  error={issueByField.get("currency")}
                  required
                >
                  {({ id, describedBy, invalid }) => (
                    <Input
                      id={id}
                      value={draft.currency}
                      aria-describedby={describedBy}
                      state={invalid ? "error" : "default"}
                      className="font-mono uppercase"
                      onChange={(e) =>
                        updateField("currency", e.target.value.toUpperCase())
                      }
                    />
                  )}
                </FormField>
              </div>
            </div>
          </motion.fieldset>

          {submitError ? (
            <ErrorState
              title="Could not confirm reservation"
              message={submitError}
            />
          ) : null}

          {/* Sticky Confirm Bar */}
          <div className="sticky bottom-0 z-10 space-y-3 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-4 shadow-[var(--sd-shadow-sm)]">
            <Checkbox
              id="confirm-reservation-accurate"
              checked={confirmedAccurate}
              onCheckedChange={setConfirmedAccurate}
              label="I confirm these details match my hotel reservation and understand unknown fields stay unconfirmed."
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[var(--sd-muted)]">
                {validation.valid
                  ? confirmedAccurate
                    ? "Ready to confirm reservation."
                    : "Tick the confirmation checkbox to enable saving."
                  : `${validation.issues.length} required ${validation.issues.length === 1 ? "field" : "fields"} must be completed before confirmation.`}
              </p>
              <Button
                type="submit"
                variant="primary"
                loading={isSubmitting}
                disabled={confirmDisabled}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Confirm booking details
              </Button>
            </div>
          </div>
        </form>

        {/* Collapsible Evidence Panel */}
        <aside className="mt-6 lg:sticky lg:top-6 lg:mt-0">
          <div className="rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)]">
            <button
              type="button"
              aria-expanded={evidenceOpen}
              onClick={() => setEvidenceOpen((open) => !open)}
              className="flex min-h-11 w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-semibold text-[var(--sd-ink)]"
            >
              <span className="inline-flex items-center gap-2">
                <FileSearch className="h-4 w-4 text-[var(--sd-teal)]" aria-hidden="true" />
                Extracted document evidence
              </span>
              {evidenceOpen ? (
                <ChevronUp className="h-4 w-4 text-[var(--sd-muted)]" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[var(--sd-muted)]" aria-hidden="true" />
              )}
            </button>

            {evidenceOpen ? (
              <div className="border-t border-[var(--sd-border)] px-4 py-3">
                {!extraction ? (
                  <p className="text-xs text-[var(--sd-muted)]">
                    Manual entry mode: no extracted PDF snippets attached. Check your own
                    confirmation voucher before confirming.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {evidenceEntries.map(({ key, label, field }) => {
                      const isActive = activeEvidenceKey === key;
                      return (
                        <li
                          key={key}
                          className={cn(
                            "rounded-[var(--sd-radius-sm)] border p-2.5 text-xs",
                            isActive
                              ? "border-[var(--sd-teal)] bg-[var(--sd-sage)]"
                              : "border-[var(--sd-border)] bg-[var(--sd-paper)]",
                          )}
                        >
                          <div className="flex items-center justify-between gap-2 font-medium text-[var(--sd-ink)]">
                            <span>{label}</span>
                            {field?.page_number ? (
                              <span className="font-mono text-[11px] text-[var(--sd-muted)]">
                                Page {field.page_number}
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 text-[var(--sd-muted)]">
                            {field?.evidence
                              ? field.evidence
                              : "No text evidence found in document."}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
