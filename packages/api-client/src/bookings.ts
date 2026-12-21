"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ResourceState } from "@staydrop/contracts/api-errors.schema";
import type {
  Booking,
  BookingConfirmInput,
  BookingConfirmResponse,
  BookingListQuery,
  BookingListResponse,
  BookingUpdateInput,
  BookingUrlResponse,
  BookingUrlSubmission,
} from "@staydrop/contracts/booking.schema";
import type {
  ExtractionResult,
  UploadUrlResponse,
} from "@staydrop/contracts/document-extraction.schema";
import type {
  PriceHistoryQuery,
  PriceHistoryResponse,
} from "@staydrop/contracts/monitoring.schema";
import { apiRequest, mapErrorToResourceState } from "./client";
import { toApiError } from "./errors";

export async function submitBookingUrl(
  payload: BookingUrlSubmission,
  signal?: AbortSignal,
): Promise<BookingUrlResponse> {
  return apiRequest<BookingUrlResponse>("/bookings/url", {
    method: "POST",
    body: payload,
    signal,
  });
}

export async function createBookingUploadUrl(
  signal?: AbortSignal,
): Promise<UploadUrlResponse> {
  return apiRequest<UploadUrlResponse>("/bookings/documents/upload-url", {
    method: "POST",
    signal,
  });
}

export async function processBookingDocument(
  documentId: string,
  signal?: AbortSignal,
): Promise<{ status: string; booking_id?: string }> {
  return apiRequest<{ status: string; booking_id?: string }>(
    `/bookings/documents/${encodeURIComponent(documentId)}/process`,
    { method: "POST", signal },
  );
}

export async function getBookingExtraction(
  bookingId: string,
  signal?: AbortSignal,
): Promise<ExtractionResult> {
  return apiRequest<ExtractionResult>(
    `/bookings/${encodeURIComponent(bookingId)}/extraction`,
    { signal },
  );
}

export async function confirmBooking(
  bookingId: string,
  payload: BookingConfirmInput,
  signal?: AbortSignal,
): Promise<BookingConfirmResponse> {
  return apiRequest<BookingConfirmResponse>(
    `/bookings/${encodeURIComponent(bookingId)}/confirm`,
    { method: "POST", body: payload, signal },
  );
}

export async function listBookingsPage(
  query: BookingListQuery = {},
  signal?: AbortSignal,
): Promise<BookingListResponse> {
  const params = new URLSearchParams();
  if (query.status && query.status !== "all") {
    params.set("status", query.status);
  }
  if (query.sort) {
    params.set("sort", query.sort);
  }
  if (typeof query.page === "number") {
    params.set("page", String(query.page));
  }
  if (typeof query.page_size === "number") {
    params.set("page_size", String(query.page_size));
  }
  const qs = params.toString();
  const path = qs ? `/bookings?${qs}` : "/bookings";
  const raw = await apiRequest<Booking[] | BookingListResponse>(path, { signal });
  if (Array.isArray(raw)) {
    return {
      items: raw,
      total: raw.length,
      page: query.page ?? 1,
      page_size: query.page_size ?? (raw.length > 0 ? raw.length : 10),
      summary: null,
      is_preview: raw.some((b) => Boolean(b.is_preview)),
    };
  }
  return raw;
}

export async function listBookings(signal?: AbortSignal): Promise<Booking[]> {
  const res = await listBookingsPage({}, signal);
  return res.items;
}

export async function getBooking(
  bookingId: string,
  signal?: AbortSignal,
): Promise<Booking> {
  return apiRequest<Booking>(`/bookings/${encodeURIComponent(bookingId)}`, {
    signal,
  });
}

export async function updateBooking(
  bookingId: string,
  payload: BookingUpdateInput,
  signal?: AbortSignal,
): Promise<Booking> {
  return apiRequest<Booking>(`/bookings/${encodeURIComponent(bookingId)}`, {
    method: "PATCH",
    body: payload,
    signal,
  });
}

export async function pauseBooking(
  bookingId: string,
  signal?: AbortSignal,
): Promise<Booking> {
  return apiRequest<Booking>(`/bookings/${encodeURIComponent(bookingId)}/pause`, {
    method: "POST",
    signal,
  });
}

export async function resumeBooking(
  bookingId: string,
  signal?: AbortSignal,
): Promise<Booking> {
  return apiRequest<Booking>(`/bookings/${encodeURIComponent(bookingId)}/resume`, {
    method: "POST",
    signal,
  });
}

export async function deleteBooking(
  bookingId: string,
  signal?: AbortSignal,
): Promise<void> {
  await apiRequest<unknown>(`/bookings/${encodeURIComponent(bookingId)}`, {
    method: "DELETE",
    signal,
  });
}

/**
 * BACKEND CONTRACT PENDING: SRD v4.0 §13 defines /pause, /resume, and DELETE /bookings/{id},
 * but does not specify a dedicated POST /bookings/{id}/stop endpoint.
 */
export async function stopBooking(
  bookingId: string,
  signal?: AbortSignal,
): Promise<ResourceState<Booking>> {
  try {
    const booking = await apiRequest<Booking>(
      `/bookings/${encodeURIComponent(bookingId)}/stop`,
      { method: "POST", signal },
    );
    return { status: "success", data: booking, isPreview: Boolean(booking.is_preview) };
  } catch (err) {
    return mapErrorToResourceState<Booking>(err, { contractPending: true });
  }
}

export type BookingMutationResult<T> =
  | { status: "success"; data: T }
  | { status: "conflict"; message: string }
  | { status: "unavailable"; message: string }
  | { status: "error"; message: string };

export async function executeBookingMutation<T>(
  operation: () => Promise<T>,
  options: { contractPending?: boolean } = {},
): Promise<BookingMutationResult<T>> {
  try {
    const data = await operation();
    return { status: "success", data };
  } catch (err) {
    const apiErr = toApiError(err);
    if (apiErr.status === 409 || apiErr.code === "CONFLICT") {
      return { status: "conflict", message: apiErr.message };
    }
    if (apiErr.isUnavailableStatus) {
      return {
        status: "unavailable",
        message: options.contractPending
          ? "Stop endpoint pending backend support (BACKEND CONTRACT PENDING)."
          : apiErr.message,
      };
    }
    return { status: "error", message: apiErr.message };
  }
}

export async function getBookingPriceHistory(
  bookingId: string,
  queryOrSignal?: PriceHistoryQuery | AbortSignal,
  maybeSignal?: AbortSignal,
): Promise<PriceHistoryResponse> {
  const isAbortSignal =
    queryOrSignal !== undefined &&
    typeof (queryOrSignal as AbortSignal).aborted === "boolean";
  const query = isAbortSignal ? undefined : (queryOrSignal as PriceHistoryQuery | undefined);
  const signal = isAbortSignal ? (queryOrSignal as AbortSignal) : maybeSignal;

  const params = new URLSearchParams();
  if (query?.from) params.set("from", query.from);
  if (query?.to) params.set("to", query.to);
  if (query?.cursor) params.set("cursor", query.cursor);
  const qs = params.toString();

  return apiRequest<PriceHistoryResponse>(
    `/bookings/${encodeURIComponent(bookingId)}/price-history${qs ? `?${qs}` : ""}`,
    { signal },
  );
}

export function useBookings(
  fetcher: (signal?: AbortSignal) => Promise<Booking[]> = listBookings,
): ResourceState<Booking[]> {
  const [state, setState] = useState<ResourceState<Booking[]>>({
    status: "loading",
    isPreview: false,
  });

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: "loading", isPreview: false });

    fetcher(controller.signal)
      .then((bookings) => {
        if (controller.signal.aborted) return;
        const isPreview = bookings.some((b) => Boolean(b.is_preview));
        if (bookings.length === 0) {
          setState({ status: "empty", isPreview, reason: "No reservations added yet." });
          return;
        }
        setState({ status: "success", data: bookings, isPreview });
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setState(mapErrorToResourceState<Booking[]>(err));
        }
      });

    return () => controller.abort();
  }, [fetcher]);

  return state;
}

export function useBookingsPage(
  query: BookingListQuery,
  fetcher: (q: BookingListQuery, signal?: AbortSignal) => Promise<BookingListResponse> = listBookingsPage,
): ResourceState<BookingListResponse> {
  const [state, setState] = useState<ResourceState<BookingListResponse>>({
    status: "loading",
    isPreview: false,
  });

  const statusFilter = query.status ?? "all";
  const sortOption = query.sort ?? "check_in_asc";
  const pageNum = query.page ?? 1;
  const pageSizeNum = query.page_size ?? 10;

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: "loading", isPreview: false });

    fetcher(
      {
        status: statusFilter,
        sort: sortOption,
        page: pageNum,
        page_size: pageSizeNum,
      },
      controller.signal,
    )
      .then((response) => {
        if (controller.signal.aborted) return;
        const isPreview = Boolean(
          response.is_preview || response.items.some((b) => Boolean(b.is_preview)),
        );
        if (response.items.length === 0) {
          setState({
            status: "empty",
            isPreview,
            reason:
              statusFilter === "all"
                ? "No reservations added yet."
                : "No reservations match the selected filter.",
          });
          return;
        }
        setState({ status: "success", data: response, isPreview });
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setState(mapErrorToResourceState<BookingListResponse>(err));
        }
      });

    return () => controller.abort();
  }, [statusFilter, sortOption, pageNum, pageSizeNum, fetcher]);

  return state;
}

export function useBookingDetail(
  bookingId: string | null,
  fetcher: (id: string, signal?: AbortSignal) => Promise<Booking> = getBooking,
): ResourceState<Booking> {
  const [state, setState] = useState<ResourceState<Booking>>({
    status: "idle",
    isPreview: false,
  });

  useEffect(() => {
    if (!bookingId) {
      setState({ status: "idle", isPreview: false });
      return;
    }
    const controller = new AbortController();
    setState({ status: "loading", isPreview: false });

    fetcher(bookingId, controller.signal)
      .then((booking) => {
        if (!controller.signal.aborted) {
          setState({
            status: "success",
            data: booking,
            isPreview: Boolean(booking.is_preview),
          });
        }
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setState(mapErrorToResourceState<Booking>(err));
        }
      });

    return () => controller.abort();
  }, [bookingId, fetcher]);

  return state;
}

export type BookingImportStatus =
  | "Initial"
  | "Uploading"
  | "Uploaded"
  | "Extracting"
  | "Review required"
  | "Confirmed"
  | "Failed";

export interface BookingImportState {
  status: BookingImportStatus;
  sourceMode: "url" | "pdf" | "manual" | null;
  uploadProgress: number;
  bookingId: string | null;
  documentId: string | null;
  urlResult: BookingUrlResponse | null;
  extraction: ExtractionResult | null;
  extractionStage: string | null;
  confirmResult: BookingConfirmResponse | null;
  errorMessage: string | null;
}

export function validateBookingUrlFormat(rawUrl: string): {
  valid: boolean;
  error?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: "Paste your booking confirmation URL." };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: "Enter a valid URL starting with https://.",
    };
  }
  if (parsed.protocol !== "https:") {
    return {
      valid: false,
      error: "Only HTTPS booking URLs are permitted.",
    };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host.endsWith(".local")
  ) {
    return {
      valid: false,
      error: "Local or private hostnames are not allowed.",
    };
  }
  return { valid: true };
}

export function uploadPdfWithProgress(
  signedUploadUrl: string,
  file: File,
  onProgress: (percent: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", signedUploadUrl);
    xhr.setRequestHeader("Content-Type", "application/pdf");

    const onAbort = () => {
      xhr.abort();
      reject(new DOMException("Upload cancelled", "AbortError"));
    };
    if (signal) {
      if (signal.aborted) {
        onAbort();
        return;
      }
      signal.addEventListener("abort", onAbort, { once: true });
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
      }
    };

    xhr.onload = () => {
      signal?.removeEventListener("abort", onAbort);
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        reject(new Error(`Private storage upload failed (${xhr.status}).`));
      }
    };

    xhr.onerror = () => {
      signal?.removeEventListener("abort", onAbort);
      reject(new Error("Network error while uploading PDF confirmation."));
    };

    xhr.send(file);
  });
}

export interface BookingImportAdapters {
  submitUrl?: (
    payload: BookingUrlSubmission,
    signal?: AbortSignal,
  ) => Promise<BookingUrlResponse>;
  createUploadUrl?: (signal?: AbortSignal) => Promise<UploadUrlResponse>;
  uploadPdf?: (
    signedUrl: string,
    file: File,
    onProgress: (pct: number) => void,
    signal?: AbortSignal,
  ) => Promise<void>;
  processDocument?: (
    documentId: string,
    signal?: AbortSignal,
  ) => Promise<{ status: string; booking_id?: string }>;
  getExtraction?: (
    bookingId: string,
    signal?: AbortSignal,
  ) => Promise<ExtractionResult>;
  confirm?: (
    bookingId: string,
    payload: BookingConfirmInput,
    signal?: AbortSignal,
  ) => Promise<BookingConfirmResponse>;
}

const INITIAL_IMPORT_STATE: BookingImportState = {
  status: "Initial",
  sourceMode: null,
  uploadProgress: 0,
  bookingId: null,
  documentId: null,
  urlResult: null,
  extraction: null,
  extractionStage: null,
  confirmResult: null,
  errorMessage: null,
};

export function useBookingImportMachine(adapters: BookingImportAdapters = {}) {
  const [state, setState] = useState<BookingImportState>(INITIAL_IMPORT_STATE);
  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<number | null>(null);
  const lastPdfFileRef = useRef<File | null>(null);

  const clearAsync = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  useEffect(() => {
    return () => clearAsync();
  }, [clearAsync]);

  const pollExtraction = useCallback(
    async (bookingId: string, controller: AbortController) => {
      const fetchExtraction = adapters.getExtraction ?? getBookingExtraction;
      const runPoll = async () => {
        if (controller.signal.aborted) return;
        try {
          const ext = await fetchExtraction(bookingId, controller.signal);
          if (controller.signal.aborted) return;

          if (ext.status === "pending") {
            setState((prev) => ({
              ...prev,
              status: "Extracting",
              extraction: ext,
              extractionStage: ext.stage_label ?? "Extracting booking details...",
            }));
            timerRef.current = window.setTimeout(() => {
              void runPoll();
            }, 1200);
            return;
          }

          if (ext.status === "failed") {
            setState((prev) => ({
              ...prev,
              status: "Failed",
              extraction: ext,
              extractionStage: null,
              errorMessage:
                ext.warnings[0] ??
                "Automatic extraction failed. You can enter your booking details manually.",
            }));
            return;
          }

          setState((prev) => ({
            ...prev,
            status: "Review required",
            extraction: ext,
            extractionStage: null,
            errorMessage: null,
          }));
        } catch (err) {
          if (controller.signal.aborted) return;
          const apiErr = toApiError(err);
          setState((prev) => ({
            ...prev,
            status: "Failed",
            extractionStage: null,
            errorMessage: apiErr.message,
          }));
        }
      };

      await runPoll();
    },
    [adapters.getExtraction],
  );

  const importUrl = useCallback(
    async (rawUrl: string) => {
      clearAsync();
      const controller = new AbortController();
      abortRef.current = controller;

      setState({
        ...INITIAL_IMPORT_STATE,
        status: "Extracting",
        sourceMode: "url",
        extractionStage: "Validating booking URL...",
      });

      try {
        const submitFn = adapters.submitUrl ?? submitBookingUrl;
        const urlRes = await submitFn({ booking_url: rawUrl.trim() }, controller.signal);
        if (controller.signal.aborted) return;

        if (
          urlRes.resolution_state === "UNSAFE_URL" ||
          urlRes.resolution_state === "UNSUPPORTED_DOMAIN" ||
          urlRes.resolution_state === "FAILED"
        ) {
          setState((prev) => ({
            ...prev,
            status: "Failed",
            bookingId: urlRes.booking_id || null,
            urlResult: urlRes,
            extractionStage: null,
            errorMessage:
              urlRes.message ??
              (urlRes.resolution_state === "UNSAFE_URL"
                ? "This URL was rejected by security checks."
                : urlRes.resolution_state === "UNSUPPORTED_DOMAIN"
                  ? "This provider domain is not currently supported for URL import."
                  : "Could not resolve reservation details from this URL."),
          }));
          return;
        }

        if (urlRes.resolution_state === "NEEDS_PDF") {
          setState((prev) => ({
            ...prev,
            status: "Initial",
            bookingId: urlRes.booking_id,
            urlResult: urlRes,
            extractionStage: null,
          }));
          return;
        }

        if (urlRes.extraction_state === "completed") {
          const fetchExtraction = adapters.getExtraction ?? getBookingExtraction;
          const ext = await fetchExtraction(urlRes.booking_id, controller.signal).catch(
            () => null,
          );
          if (controller.signal.aborted) return;
          setState((prev) => ({
            ...prev,
            status: "Review required",
            bookingId: urlRes.booking_id,
            urlResult: urlRes,
            extraction: ext,
            extractionStage: null,
          }));
          return;
        }

        setState((prev) => ({
          ...prev,
          status: "Review required",
          bookingId: urlRes.booking_id,
          urlResult: urlRes,
          extractionStage: null,
        }));
      } catch (err) {
        if (controller.signal.aborted) return;
        const apiErr = toApiError(err);
        setState((prev) => ({
          ...prev,
          status: "Failed",
          extractionStage: null,
          errorMessage: apiErr.message,
        }));
      }
    },
    [adapters.getExtraction, adapters.submitUrl, clearAsync],
  );

  const importPdf = useCallback(
    async (file: File) => {
      clearAsync();
      lastPdfFileRef.current = file;
      const controller = new AbortController();
      abortRef.current = controller;

      setState({
        ...INITIAL_IMPORT_STATE,
        status: "Uploading",
        sourceMode: "pdf",
        uploadProgress: 0,
      });

      try {
        const getUploadUrl = adapters.createUploadUrl ?? createBookingUploadUrl;
        const uploadFn = adapters.uploadPdf ?? uploadPdfWithProgress;
        const processFn = adapters.processDocument ?? processBookingDocument;

        const session = await getUploadUrl(controller.signal);
        if (controller.signal.aborted) return;

        const targetUrl = session.signed_upload_url ?? session.upload_url;
        await uploadFn(
          targetUrl,
          file,
          (pct) => {
            if (!controller.signal.aborted) {
              setState((prev) => ({ ...prev, uploadProgress: pct }));
            }
          },
          controller.signal,
        );
        if (controller.signal.aborted) return;

        setState((prev) => ({
          ...prev,
          status: "Uploaded",
          uploadProgress: 100,
          documentId: session.document_id,
          bookingId: session.booking_id ?? prev.bookingId,
        }));

        const procRes = await processFn(session.document_id, controller.signal);
        if (controller.signal.aborted) return;

        const targetBookingId = procRes.booking_id ?? session.booking_id ?? session.document_id;
        setState((prev) => ({
          ...prev,
          status: "Extracting",
          bookingId: targetBookingId,
          extractionStage: "Processing PDF text and structured fields...",
        }));

        await pollExtraction(targetBookingId, controller);
      } catch (err) {
        if (controller.signal.aborted) return;
        const message =
          err instanceof Error ? err.message : "PDF upload or extraction failed.";
        setState((prev) => ({
          ...prev,
          status: "Failed",
          extractionStage: null,
          errorMessage: message,
        }));
      }
    },
    [
      adapters.createUploadUrl,
      adapters.processDocument,
      adapters.uploadPdf,
      clearAsync,
      pollExtraction,
    ],
  );

  const retryPdf = useCallback(() => {
    if (lastPdfFileRef.current) {
      void importPdf(lastPdfFileRef.current);
    }
  }, [importPdf]);

  const enterManualReview = useCallback(() => {
    clearAsync();
    setState((prev) => ({
      ...prev,
      status: "Review required",
      sourceMode: prev.sourceMode ?? "manual",
      bookingId: prev.bookingId ?? "manual-draft",
      errorMessage: null,
    }));
  }, [clearAsync]);

  const submitConfirmation = useCallback(
    async (payload: BookingConfirmInput) => {
      const targetBookingId = state.bookingId ?? "manual-draft";
      const confirmFn = adapters.confirm ?? confirmBooking;
      try {
        const res = await confirmFn(targetBookingId, payload);
        setState((prev) => ({
          ...prev,
          status: "Confirmed",
          confirmResult: res,
          errorMessage: null,
        }));
        return res;
      } catch (err) {
        const apiErr = toApiError(err);
        setState((prev) => ({
          ...prev,
          errorMessage: apiErr.message,
        }));
        return null;
      }
    },
    [adapters.confirm, state.bookingId],
  );

  const cancel = useCallback(() => {
    clearAsync();
    setState(INITIAL_IMPORT_STATE);
  }, [clearAsync]);

  return {
    ...state,
    importUrl,
    importPdf,
    retryPdf,
    enterManualReview,
    submitConfirmation,
    cancel,
  };
}

export function useBookingPriceHistory(
  bookingId: string | null,
  fetcher: (id: string, signal?: AbortSignal) => Promise<PriceHistoryResponse> = getBookingPriceHistory,
): ResourceState<PriceHistoryResponse> {
  const [state, setState] = useState<ResourceState<PriceHistoryResponse>>({
    status: "idle",
    isPreview: false,
  });

  useEffect(() => {
    if (!bookingId) {
      setState({ status: "idle", isPreview: false });
      return;
    }
    const controller = new AbortController();
    setState({ status: "loading", isPreview: false });

    fetcher(bookingId, controller.signal)
      .then((history) => {
        if (controller.signal.aborted) return;
        const isPreview = Boolean(history.is_preview);
        if (history.checks.length === 0 && history.observations.length === 0) {
          setState({
            status: "empty",
            isPreview,
            reason: "No monitoring checks recorded yet.",
          });
          return;
        }
        const hasFailedCheck = history.checks.some((c) => c.outcome !== "Success");
        if (hasFailedCheck) {
          setState({
            status: "partial",
            data: history,
            isPreview,
            warning: "One or more monitoring checks did not complete.",
          });
          return;
        }
        setState({ status: "success", data: history, isPreview });
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setState(mapErrorToResourceState<PriceHistoryResponse>(err));
        }
      });

    return () => controller.abort();
  }, [bookingId, fetcher]);

  return state;
}

export function useBookingPriceHistoryQuery(
  bookingId: string | null,
  query: PriceHistoryQuery,
  fetcher: (
    id: string,
    query: PriceHistoryQuery,
    signal?: AbortSignal,
  ) => Promise<PriceHistoryResponse> = getBookingPriceHistory,
): ResourceState<PriceHistoryResponse> {
  const [state, setState] = useState<ResourceState<PriceHistoryResponse>>({
    status: "idle",
    isPreview: false,
  });

  const fromVal = query.from ?? "";
  const toVal = query.to ?? "";
  const cursorVal = query.cursor ?? "";

  useEffect(() => {
    if (!bookingId) {
      setState({ status: "idle", isPreview: false });
      return;
    }
    const controller = new AbortController();
    setState({ status: "loading", isPreview: false });

    fetcher(
      bookingId,
      {
        from: fromVal || undefined,
        to: toVal || undefined,
        cursor: cursorVal || undefined,
      },
      controller.signal,
    )
      .then((history) => {
        if (controller.signal.aborted) return;
        const isPreview = Boolean(history.is_preview);
        if (history.checks.length === 0 && history.observations.length === 0) {
          setState({
            status: "empty",
            isPreview,
            reason: "No monitoring checks recorded yet.",
          });
          return;
        }
        const hasFailedCheck = history.checks.some((c) => c.outcome !== "Success");
        if (hasFailedCheck) {
          setState({
            status: "partial",
            data: history,
            isPreview,
            warning: "One or more monitoring checks did not complete.",
          });
          return;
        }
        setState({ status: "success", data: history, isPreview });
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setState(mapErrorToResourceState<PriceHistoryResponse>(err));
        }
      });

    return () => controller.abort();
  }, [bookingId, fromVal, toVal, cursorVal, fetcher]);

  return state;
}
