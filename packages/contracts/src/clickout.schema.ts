export interface ClickoutRequest {
  offer_id: string;
  search_id: string;
  idempotency_key: string;
}

export interface ClickoutResponse {
  offer_id: string;
  provider: string;
  redirect_url: string;
  disclosure_text: string | null;
  recorded_at: string;
  is_preview?: boolean;
}
