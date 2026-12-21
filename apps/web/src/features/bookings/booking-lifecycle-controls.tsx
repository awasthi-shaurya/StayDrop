"use client";

import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  Pause,
  PencilLine,
  Play,
  Square,
  Trash2,
} from "lucide-react";
import type {
  Booking,
  BookingUpdateInput,
  MonitoringDisplayState,
} from "@staydrop/contracts/booking.schema";
import {
  deleteBooking,
  executeBookingMutation,
  pauseBooking,
  resumeBooking,
  stopBooking,
  updateBooking,
} from "@staydrop/api-client/bookings";
import { Button } from "@staydrop/ui/button";
import { Dialog } from "@staydrop/ui/dialog";
import { ErrorState } from "@staydrop/ui/empty-state";
import { Checkbox, FormField, Input, Select } from "@staydrop/ui/form-field";
import { Badge } from "@staydrop/ui/status-badge";

export interface BookingLifecycleMutationAdapters {
  pauseBooking?: (bookingId: string) => Promise<Booking>;
  resumeBooking?: (bookingId: string) => Promise<Booking>;
  stopBooking?: (bookingId: string) => Promise<Booking>;
  deleteBooking?: (bookingId: string) => Promise<void>;
  updateBooking?: (bookingId: string, payload: BookingUpdateInput) => Promise<Booking>;
}

export interface BookingLifecycleControlsProps {
  booking: Booking;
  monitoringState: MonitoringDisplayState;
  onBookingUpdated: (updated: Booking) => void;
  onBookingDeleted: () => void;
  mutations?: BookingLifecycleMutationAdapters;
}

const MEAL_OPTIONS = [
  { value: "unknown", label: "Unknown — keep unconfirmed" },
  { value: "Room only", label: "Room only" },
  { value: "Breakfast included", label: "Breakfast included" },
  { value: "Half board", label: "Half board" },
  { value: "Full board", label: "Full board" },
  { value: "All inclusive", label: "All inclusive" },
];

export function BookingLifecycleControls({
  booking,
  monitoringState,
  onBookingUpdated,
  onBookingDeleted,
  mutations,
}: BookingLifecycleControlsProps) {
  const [busyAction, setBusyAction] = useState<
    "pause" | "resume" | "stop" | "delete" | "edit" | null
  >(null);
  const [feedback, setFeedback] = useState<{
    tone: "error" | "warning" | "info";
    title: string;
    message: string;
  } | null>(null);

  const [stopDialogOpen, setStopDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  // Edit form state
  const [roomCategory, setRoomCategory] = useState(
    booking.room_category ?? booking.room_name ?? "",
  );
  const [checkIn, setCheckIn] = useState(booking.check_in);
  const [checkOut, setCheckOut] = useState(booking.check_out);
  const [mealPlan, setMealPlan] = useState(booking.meal_plan ?? "unknown");
  const [originalTotal, setOriginalTotal] = useState(booking.original_total ?? "");
  const [reconfirmChecked, setReconfirmChecked] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const isInFlight = busyAction !== null;
  const canPause =
    monitoringState === "Active" ||
    monitoringState === "Scheduled" ||
    monitoringState === "Processing" ||
    monitoringState === "Partial" ||
    monitoringState === "Failed";
  const canResume =
    monitoringState === "Paused" || monitoringState === "NoAuthorizedSource";
  const canStop =
    monitoringState !== "Stopped" && monitoringState !== "Completed";

  async function handlePause() {
    if (isInFlight) return;
    setBusyAction("pause");
    setFeedback(null);
    const fn = mutations?.pauseBooking ?? ((id: string) => pauseBooking(id));
    const res = await executeBookingMutation(() => fn(booking.booking_id));
    setBusyAction(null);

    if (res.status === "success") {
      onBookingUpdated(res.data);
      return;
    }
    setFeedback({
      tone: res.status === "conflict" ? "warning" : "error",
      title:
        res.status === "conflict"
          ? "Monitoring state changed on server (409 Conflict)"
          : "Could not pause monitoring",
      message: res.message,
    });
  }

  async function handleResume() {
    if (isInFlight) return;
    setBusyAction("resume");
    setFeedback(null);
    const fn = mutations?.resumeBooking ?? ((id: string) => resumeBooking(id));
    const res = await executeBookingMutation(() => fn(booking.booking_id));
    setBusyAction(null);

    if (res.status === "success") {
      onBookingUpdated(res.data);
      if (
        res.data.monitoring_state === "NoAuthorizedSource" ||
        res.data.resume_ineligible_reason
      ) {
        setFeedback({
          tone: "warning",
          title: "Reservation is not eligible to resume monitoring",
          message:
            res.data.resume_ineligible_reason ??
            "No authorised India rate source is currently available for this reservation.",
        });
      }
      return;
    }
    setFeedback({
      tone: res.status === "conflict" ? "warning" : "error",
      title:
        res.status === "conflict"
          ? "Cannot resume monitoring (409 Conflict)"
          : "Could not resume monitoring",
      message: res.message,
    });
  }

  async function handleConfirmStop() {
    if (isInFlight) return;
    setBusyAction("stop");
    setFeedback(null);

    if (mutations?.stopBooking) {
      const customRes = await executeBookingMutation(
        () => mutations.stopBooking!(booking.booking_id),
        { contractPending: true },
      );
      setBusyAction(null);
      setStopDialogOpen(false);
      if (customRes.status === "success") {
        onBookingUpdated(customRes.data);
        return;
      }
      setFeedback({
        tone: customRes.status === "unavailable" ? "warning" : "error",
        title:
          customRes.status === "unavailable"
            ? "Stop action unavailable"
            : "Could not stop monitoring",
        message: customRes.message,
      });
      return;
    }

    const stubRes = await stopBooking(booking.booking_id);
    setBusyAction(null);
    setStopDialogOpen(false);
    if (stubRes.status === "success") {
      onBookingUpdated(stubRes.data);
      return;
    }
    setFeedback({
      tone: "warning",
      title: "Stop action unavailable",
      message:
        stubRes.status === "unavailable"
          ? stubRes.reason
          : stubRes.status === "error"
            ? stubRes.error.message
            : "Stop endpoint did not complete.",
    });
  }

  async function handleConfirmDelete() {
    if (isInFlight) return;
    setBusyAction("delete");
    setFeedback(null);
    const fn = mutations?.deleteBooking ?? ((id: string) => deleteBooking(id));
    const res = await executeBookingMutation(() => fn(booking.booking_id));
    setBusyAction(null);

    if (res.status === "success") {
      setDeleteDialogOpen(false);
      onBookingDeleted();
      return;
    }
    setDeleteDialogOpen(false);
    setFeedback({
      tone: res.status === "conflict" ? "warning" : "error",
      title: "Could not remove reservation",
      message: res.message,
    });
  }

  function openEditDialog() {
    setRoomCategory(booking.room_category ?? booking.room_name ?? "");
    setCheckIn(booking.check_in);
    setCheckOut(booking.check_out);
    setMealPlan(booking.meal_plan ?? "unknown");
    setOriginalTotal(booking.original_total ?? "");
    setReconfirmChecked(false);
    setEditError(null);
    setEditDialogOpen(true);
  }

  async function handleEditSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isInFlight) return;
    if (!roomCategory.trim()) {
      setEditError("Room category is required.");
      return;
    }
    if (!checkIn || !checkOut || checkOut <= checkIn) {
      setEditError("Check-out must be after check-in.");
      return;
    }
    if (!/^\d+(?:\.\d{1,2})?$/.test(originalTotal.trim()) || Number(originalTotal) <= 0) {
      setEditError("Enter a valid decimal total paid greater than 0.");
      return;
    }
    if (!reconfirmChecked) {
      setEditError("Acknowledge that material changes reset comparisons before saving.");
      return;
    }

    setBusyAction("edit");
    setEditError(null);
    const payload: BookingUpdateInput = {
      room_name: roomCategory.trim(),
      room_category: roomCategory.trim(),
      check_in: checkIn,
      check_out: checkOut,
      meal_plan: mealPlan === "unknown" ? null : mealPlan,
      original_total: originalTotal.trim(),
      confirmed_accurate: true,
      material_change_acknowledged: true,
    };
    const fn =
      mutations?.updateBooking ??
      ((id: string, body: BookingUpdateInput) => updateBooking(id, body));
    const res = await executeBookingMutation(() => fn(booking.booking_id, payload));
    setBusyAction(null);

    if (res.status === "success") {
      setEditDialogOpen(false);
      onBookingUpdated(res.data);
      return;
    }
    setEditError(res.message);
  }

  const controlsButtons = (
    <div className="flex flex-wrap items-center gap-2.5">
      {canPause ? (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          loading={busyAction === "pause"}
          disabled={isInFlight}
          onClick={() => void handlePause()}
        >
          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
          Pause monitoring
        </Button>
      ) : null}

      {canResume ? (
        <Button
          type="button"
          variant="primary"
          size="sm"
          loading={busyAction === "resume"}
          disabled={isInFlight}
          onClick={() => void handleResume()}
        >
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          Resume monitoring
        </Button>
      ) : null}

      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isInFlight}
        onClick={openEditDialog}
      >
        <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
        Edit details
      </Button>

      {canStop ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isInFlight}
          onClick={() => setStopDialogOpen(true)}
        >
          <Square className="h-3.5 w-3.5" aria-hidden="true" />
          Stop monitoring
        </Button>
      ) : null}

      <Button
        type="button"
        variant="destructive"
        size="sm"
        disabled={isInFlight}
        onClick={() => setDeleteDialogOpen(true)}
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        Remove booking
      </Button>
    </div>
  );

  return (
    <div className="space-y-3">
      {/* Desktop inline toolbar */}
      <div className="hidden md:block">{controlsButtons}</div>

      {/* Mobile sticky bottom action bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--sd-border)] bg-[var(--sd-surface)] px-4 py-3 shadow-[var(--sd-shadow-sm)] md:hidden">
        {controlsButtons}
      </div>

      {feedback ? (
        <ErrorState title={feedback.title} message={feedback.message} />
      ) : null}

      {/* Stop Confirmation Dialog */}
      <Dialog
        open={stopDialogOpen}
        onOpenChange={setStopDialogOpen}
        title="Stop monitoring this reservation?"
        description="Stopping ends all future scheduled price checks for this stay. Past rate observations and savings records remain in your account history, and this action cannot be undone."
      >
        <div className="flex flex-wrap justify-end gap-2.5 pt-2">
          <Button
            type="button"
            variant="ghost"
            disabled={isInFlight}
            onClick={() => setStopDialogOpen(false)}
          >
            Keep current state
          </Button>
          <Button
            type="button"
            variant="primary"
            loading={busyAction === "stop"}
            disabled={isInFlight}
            onClick={() => void handleConfirmStop()}
          >
            Confirm permanent stop
          </Button>
        </div>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Remove this reservation from StayDrop?"
        description="Removing permanently deletes your imported reservation record, comparison offers, and history from StayDrop. It never cancels or changes your actual hotel booking with the provider."
      >
        <div className="flex flex-wrap justify-end gap-2.5 pt-2">
          <Button
            type="button"
            variant="ghost"
            disabled={isInFlight}
            onClick={() => setDeleteDialogOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            loading={busyAction === "delete"}
            disabled={isInFlight}
            onClick={() => void handleConfirmDelete()}
          >
            Remove reservation permanently
          </Button>
        </div>
      </Dialog>

      {/* Edit Booking Details Dialog */}
      <Dialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        title="Edit confirmed booking details"
        description="Material changes require reconfirmation and reset your comparison baseline."
      >
        <form onSubmit={handleEditSubmit} noValidate className="space-y-4">
          <div className="flex items-start gap-2 rounded-[var(--sd-radius-md)] border border-[var(--sd-warning-border)] bg-[var(--sd-warning-bg)] p-3 text-xs text-[var(--sd-warning-fg)]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              Changing dates, room category, meal plan, or booked total invalidates older
              comparisons until the server re-evaluates future checks.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField id="edit-check-in" label="Check-in" required>
              {({ id }) => (
                <Input
                  id={id}
                  type="date"
                  value={checkIn}
                  className="font-mono tabular-nums"
                  onChange={(e) => setCheckIn(e.target.value)}
                />
              )}
            </FormField>
            <FormField id="edit-check-out" label="Check-out" required>
              {({ id }) => (
                <Input
                  id={id}
                  type="date"
                  value={checkOut}
                  className="font-mono tabular-nums"
                  onChange={(e) => setCheckOut(e.target.value)}
                />
              )}
            </FormField>
          </div>

          <FormField id="edit-room-category" label="Room category" required>
            {({ id }) => (
              <Input
                id={id}
                value={roomCategory}
                onChange={(e) => setRoomCategory(e.target.value)}
              />
            )}
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField id="edit-meal-plan" label="Meal plan">
              {({ id }) => (
                <Select
                  id={id}
                  value={mealPlan}
                  onValueChange={setMealPlan}
                  options={MEAL_OPTIONS}
                />
              )}
            </FormField>
            <FormField id="edit-original-total" label="Original total paid" required>
              {({ id }) => (
                <Input
                  id={id}
                  inputMode="decimal"
                  value={originalTotal}
                  className="font-mono tabular-nums"
                  onChange={(e) => setOriginalTotal(e.target.value)}
                />
              )}
            </FormField>
          </div>

          <Checkbox
            id="edit-reconfirm-checkbox"
            checked={reconfirmChecked}
            onCheckedChange={setReconfirmChecked}
            label="I confirm these updated details match my reservation and understand previous comparisons reset."
          />

          {editError ? (
            <Badge tone="error">{editError}</Badge>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="ghost"
              disabled={isInFlight}
              onClick={() => setEditDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={busyAction === "edit"}
              disabled={isInFlight}
            >
              Save & reconfirm details
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
