export interface AssistantStatusResponse {
  enabled: boolean;
  disabled_reason?: string | null;
}

export interface AssistantSessionResponse {
  session_id: string;
  created_at: string;
}

export interface AssistantSourceReference {
  record_type: "booking" | "search" | "offer" | "observation";
  record_id: string;
  observed_at: string;
  provider?: string;
}

export interface AssistantMessageRequest {
  message: string;
}

export interface AssistantMessageResponse {
  message_id: string;
  session_id: string;
  answer: string;
  grounded_sources: AssistantSourceReference[];
  created_at: string;
  is_preview?: boolean;
}
