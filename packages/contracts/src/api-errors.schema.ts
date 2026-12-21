export interface ApiErrorPayload {
  code: string;
  message: string;
  retryable: boolean;
  correlation_id: string;
}

export interface ApiErrorEnvelope {
  error: ApiErrorPayload;
}

export type ResourceStatus =
  | "idle"
  | "loading"
  | "success"
  | "partial"
  | "empty"
  | "unavailable"
  | "error";

export interface NoLiveSourceState {
  kind: "NO_LIVE_SOURCE";
  reason: string;
}

export type ResourceState<T> =
  | { status: "idle"; isPreview: false }
  | { status: "loading"; isPreview: boolean }
  | { status: "success"; data: T; isPreview: boolean }
  | { status: "partial"; data: T; isPreview: boolean; warning: string }
  | { status: "empty"; isPreview: boolean; reason?: string }
  | {
      status: "unavailable";
      isPreview: false;
      reason: string;
      noLiveSource?: NoLiveSourceState;
      contractPending?: boolean;
    }
  | {
      status: "error";
      isPreview: false;
      error: ApiErrorPayload & { httpStatus?: number };
    };
