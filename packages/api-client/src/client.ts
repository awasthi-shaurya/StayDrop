import type { NoLiveSourceState, ResourceState } from "@staydrop/contracts/api-errors.schema";
import { parseErrorEnvelope, StayDropApiError, toApiError } from "./errors";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.trim() || "/api/v1";

export function isPreviewFixturesEnabled(): boolean {
  return process.env.NEXT_PUBLIC_PREVIEW_FIXTURES === "true";
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
  idempotencyKey?: string;
  headers?: Record<string, string>;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { method = "GET", body, signal, idempotencyKey, headers = {} } = options;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${API_BASE_URL.replace(/\/$/, "")}${normalizedPath}`;

  const requestHeaders: Record<string, string> = {
    Accept: "application/json",
    ...headers,
  };

  if (body !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
  }

  if (idempotencyKey) {
    requestHeaders["Idempotency-Key"] = idempotencyKey;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    throw toApiError(err);
  }

  const text = await response.text();
  let parsed: unknown = null;
  if (text.length > 0) {
    try {
      parsed = JSON.parse(text) as unknown;
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const correlationId = response.headers.get("x-correlation-id") ?? "unknown";
    throw parseErrorEnvelope(parsed, response.status, correlationId);
  }

  return parsed as T;
}

export function mapErrorToResourceState<T>(
  err: unknown,
  options?: { contractPending?: boolean; noLiveSource?: NoLiveSourceState },
): ResourceState<T> {
  const apiError = toApiError(err);
  if (apiError.isUnavailableStatus || options?.noLiveSource) {
    return {
      status: "unavailable",
      isPreview: false,
      reason: apiError.message,
      contractPending: options?.contractPending,
      noLiveSource: options?.noLiveSource,
    };
  }
  return {
    status: "error",
    isPreview: false,
    error: {
      code: apiError.code,
      message: apiError.message,
      retryable: apiError.retryable,
      correlation_id: apiError.correlation_id,
      httpStatus: apiError.status,
    },
  };
}

export { StayDropApiError };
