export interface NotificationPreferences {
  email_enabled: boolean;
  in_app_enabled: boolean;
  whatsapp_enabled: boolean;
  email_updated_at: string | null;
  in_app_updated_at: string | null;
  whatsapp_opt_in_at: string | null;
  whatsapp_opt_out_at: string | null;
  whatsapp_route_configured?: boolean;
  whatsapp_unavailable_reason?: string | null;
  phone_e164?: string | null;
  consent_policy_version?: string | null;
  consent_text?: string | null;
  updated_at: string;
  is_preview?: boolean;
}

export interface UpdateNotificationPreferencesInput {
  email_enabled?: boolean;
  in_app_enabled?: boolean;
  whatsapp_enabled?: boolean;
  whatsapp_consent_confirmed?: boolean;
  whatsapp_consent_policy_version?: string | null;
  phone_e164?: string | null;
}
