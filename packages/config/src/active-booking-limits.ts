export const PDF_UPLOAD_LIMITS = {
  MAX_FILE_SIZE_BYTES: 10 * 1024 * 1024, // 10 MiB
  MAX_PAGE_COUNT: 20,
  ALLOWED_MIME_TYPES: ["application/pdf"] as const,
  ALLOWED_EXTENSIONS: [".pdf"] as const,
} as const;

export const ACTIVE_BOOKING_LIMITS = {
  DEFAULT_PER_USER_CAP: 10,
} as const;
