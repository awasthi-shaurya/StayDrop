"use client";

import { useEffect, useState } from "react";
import type { ResourceState } from "@staydrop/contracts/api-errors.schema";
import type {
  AccountDeletionRequest,
  AccountDeletionResponse,
  ConsentHistoryEntry,
  DataExportRequestResponse,
  SupportRequestInput,
  SupportRequestResponse,
  UpdateUserProfileInput,
  UserProfile,
} from "@staydrop/contracts/privacy-request.schema";
import { apiRequest, mapErrorToResourceState } from "./client";

const E164_PHONE_RE = /^\+[1-9]\d{7,14}$/;

export function validatePhoneE164(raw: string): {
  valid: boolean;
  normalized: string | null;
  error?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, normalized: null };
  }
  const compact = trimmed.replace(/[\s()-]/g, "");
  if (!E164_PHONE_RE.test(compact)) {
    return {
      valid: false,
      normalized: null,
      error:
        "Enter a valid E.164 phone number starting with + and country code (e.g. +919876543210), or leave blank.",
    };
  }
  return { valid: true, normalized: compact };
}

/**
 * BACKEND CONTRACT PENDING: Profile read endpoint is present as a repo scaffold (/api/v1/profile)
 * but omitted from the SRD v4.0 §13 endpoint summary.
 */
export async function getProfile(
  signal?: AbortSignal,
): Promise<ResourceState<UserProfile>> {
  try {
    const profile = await apiRequest<UserProfile>("/profile", { signal });
    return { status: "success", data: profile, isPreview: Boolean(profile.is_preview) };
  } catch (err) {
    return mapErrorToResourceState<UserProfile>(err, { contractPending: true });
  }
}

/**
 * BACKEND CONTRACT PENDING: Profile update endpoint (/api/v1/profile).
 */
export async function updateProfile(
  input: UpdateUserProfileInput,
  signal?: AbortSignal,
): Promise<ResourceState<UserProfile>> {
  try {
    const profile = await apiRequest<UserProfile>("/profile", {
      method: "PATCH",
      body: input,
      signal,
    });
    return { status: "success", data: profile, isPreview: Boolean(profile.is_preview) };
  } catch (err) {
    return mapErrorToResourceState<UserProfile>(err, { contractPending: true });
  }
}

/**
 * BACKEND CONTRACT PENDING: Account deletion request endpoint (/api/v1/privacy/deletion-requests),
 * omitted from SRD v4.0 §13 table but required by PR-ACC-05 / FR-PRIV-01.
 */
export async function requestAccountDeletion(
  input: AccountDeletionRequest,
  signal?: AbortSignal,
): Promise<ResourceState<AccountDeletionResponse>> {
  try {
    const res = await apiRequest<AccountDeletionResponse>(
      "/privacy/deletion-requests",
      {
        method: "POST",
        body: input,
        signal,
      },
    );
    return { status: "success", data: res, isPreview: false };
  } catch (err) {
    return mapErrorToResourceState<AccountDeletionResponse>(err, {
      contractPending: true,
    });
  }
}

/**
 * BACKEND CONTRACT PENDING: Privacy data export request (/api/v1/privacy/exports).
 */
export async function requestDataExport(
  signal?: AbortSignal,
): Promise<ResourceState<DataExportRequestResponse>> {
  try {
    const res = await apiRequest<DataExportRequestResponse>("/privacy/exports", {
      method: "POST",
      signal,
    });
    return { status: "success", data: res, isPreview: Boolean(res.is_preview) };
  } catch (err) {
    return mapErrorToResourceState<DataExportRequestResponse>(err, {
      contractPending: true,
    });
  }
}

/**
 * BACKEND CONTRACT PENDING: Consent history endpoint (/api/v1/consents).
 */
export async function getConsentHistory(
  signal?: AbortSignal,
): Promise<ResourceState<ConsentHistoryEntry[]>> {
  try {
    const res = await apiRequest<ConsentHistoryEntry[]>("/consents", { signal });
    const isPreview = res.some((entry) => Boolean(entry.is_preview));
    if (res.length === 0) {
      return {
        status: "empty",
        isPreview,
        reason: "No recorded consent transitions yet.",
      };
    }
    return { status: "success", data: res, isPreview };
  } catch (err) {
    return mapErrorToResourceState<ConsentHistoryEntry[]>(err, {
      contractPending: true,
    });
  }
}

/**
 * BACKEND CONTRACT PENDING: Support request submission (/api/v1/support/requests).
 */
export async function submitSupportRequest(
  input: SupportRequestInput,
  signal?: AbortSignal,
): Promise<ResourceState<SupportRequestResponse>> {
  try {
    const res = await apiRequest<SupportRequestResponse>("/support/requests", {
      method: "POST",
      body: input,
      signal,
    });
    return { status: "success", data: res, isPreview: false };
  } catch (err) {
    return mapErrorToResourceState<SupportRequestResponse>(err, {
      contractPending: true,
    });
  }
}

export function useProfile(
  fetcher: (signal?: AbortSignal) => Promise<ResourceState<UserProfile>> = getProfile,
): ResourceState<UserProfile> {
  const [state, setState] = useState<ResourceState<UserProfile>>({
    status: "loading",
    isPreview: false,
  });

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: "loading", isPreview: false });

    fetcher(controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setState(res);
        }
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setState(mapErrorToResourceState<UserProfile>(err, { contractPending: true }));
        }
      });

    return () => controller.abort();
  }, [fetcher]);

  return state;
}
