import { createElement } from "react";
import { AccessibleTable } from "@staydrop/ui/accessible-table";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildLoginRedirectUrl,
  isProtectedAppPath,
  isTravellerWorkspacePath,
} from "@staydrop/api-client/auth-session";
import { validateBookingUrlFormat } from "@staydrop/api-client/bookings";
import { apiRequest, mapErrorToResourceState } from "@staydrop/api-client/client";
import { StayDropApiError } from "@staydrop/api-client/errors";
import { validatePhoneE164 } from "@staydrop/api-client/privacy";
import { PDF_UPLOAD_LIMITS } from "@staydrop/config/active-booking-limits";
import {
  createFixtureAssistantResponse,
  createFixtureBookingDetailScenario,
  createFixtureBookingsPageResponse,
  createFixtureConfirmResponse,
  createFixtureDeletionResponse,
  createFixtureExtractionScenario,
  createFixtureMultiProviderHistoryScenario,
  createFixtureNotificationPreferences,
  createFixturePriceHistory,
  createFixtureUrlIntakeResponse,
  createFixtureUserProfile,
} from "@staydrop/testkit/booking-factory";
import { previewFixtureAdapter } from "@staydrop/testkit/provider-mock";
import PublicLandingPage from "@/app/(public)/page";
import HowItWorksPage from "@/app/(public)/how-it-works/page";
import { Breadcrumbs, TravellerRouteShell } from "@/components/app-navigation";
import { SiteFooter } from "@/components/site-footer";
import { RootShellRouter, SiteHeader } from "@/components/site-header";
import { RecoveryForm } from "@/features/account/recovery-form";
import { ProfileAndSecurityWorkspace } from "@/features/account/profile-form";
import {
  classifySupabaseAuthError,
  SignInForm,
} from "@/features/account/sign-in-form";
import { SignUpForm } from "@/features/account/sign-up-form";
import { AssistantPanel } from "@/features/assistant/assistant-panel";
import { NotificationPreferencesWorkspace } from "@/features/notifications/notification-preferences-form";
import { AccountDeletionRequest } from "@/features/privacy/account-deletion-request";
import { RetentionPolicyOverview } from "@/features/privacy/data-export-request";
import { BookingImportWorkspace } from "@/features/booking-intake/booking-confirmation-summary";
import { BookingUrlForm } from "@/features/booking-intake/booking-url-form";
import { PrivatePdfUpload } from "@/features/booking-intake/private-pdf-upload";
import {
  buildConfirmPayload,
  createInitialReviewDraft,
  validateReviewDraft,
} from "@/features/booking-intake/extraction-review-form";
import { BookingDetailWorkspace } from "@/features/bookings/booking-card";
import { BookingList } from "@/features/bookings/booking-list";
import {
  mapBookingToMonitoringDisplayState,
  maskBookingReference,
} from "@/features/bookings/booking-status";
import { DashboardOverview } from "@/features/monitoring/monitoring-status";
import { BookingPriceHistoryWorkspace } from "@/features/price-history/observation-table";
import {
  buildPriceHistoryChartSeries,
  PriceHistoryPreviewChart,
} from "@/features/price-history/price-history-chart";
import {
  buildDefaultFutureSearchHref,
  SearchForm,
} from "@/features/search/search-form";
import {
  PostBookingClassBadge,
  PreBookingClassBadge,
  StatusDot,
} from "@staydrop/ui/status-badge";
import {
  getMotionTransition,
  MOTION_DELAYS,
  MOTION_DURATIONS,
  STATUS_PULSE_TRANSITION,
} from "@staydrop/ui/typography";

const mockReplace = vi.fn();
const mockPush = vi.fn();
let currentMockPathname = "/";
let currentAuthSearchParams = "";

vi.mock("next/navigation", () => ({
  usePathname: () => currentMockPathname,
  useSearchParams: () => new URLSearchParams(currentAuthSearchParams),
  useRouter: () => ({ push: mockPush, replace: mockReplace, refresh: vi.fn() }),
}));

describe("Navigation guards, shells, breadcrumbs, and footer", () => {
  afterEach(() => {
    cleanup();
    currentMockPathname = "/";
    mockReplace.mockReset();
    mockPush.mockReset();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("identifies protected application routes and builds safe returnTo login redirects", () => {
    expect(isProtectedAppPath("/dashboard")).toBe(true);
    expect(isProtectedAppPath("/bookings/bkg-1")).toBe(true);
    expect(isProtectedAppPath("/alerts")).toBe(true);
    expect(isProtectedAppPath("/settings/notifications")).toBe(true);
    expect(isProtectedAppPath("/searches")).toBe(false);
    expect(isTravellerWorkspacePath("/searches")).toBe(true);
    expect(isTravellerWorkspacePath("/agency")).toBe(false);

    expect(buildLoginRedirectUrl("/bookings")).toBe(
      "/sign-in?returnTo=%2Fbookings",
    );
    expect(buildLoginRedirectUrl("//evil.example.com")).toBe(
      "/sign-in?returnTo=%2Fdashboard",
    );
  });

  it("gates My bookings in public header when logged out and shows user menu when logged in", () => {
    const { rerender } = render(
      createElement(SiteHeader, {
        initialSession: {
          status: "unauthenticated",
          authenticated: false,
          user_id: null,
          email: null,
          display_name: null,
        },
      }),
    );

    const bookingsLink = screen.getByRole("link", { name: "My bookings" });
    expect(bookingsLink.getAttribute("href")).toBe("/sign-in?returnTo=%2Fbookings");
    expect(screen.getByRole("link", { name: "Login" })).toBeTruthy();

    rerender(
      createElement(SiteHeader, {
        initialSession: {
          status: "authenticated",
          authenticated: true,
          user_id: "user-1",
          email: "traveller@example.com",
          display_name: "Asha",
        },
      }),
    );

    expect(screen.getByRole("link", { name: "My bookings" }).getAttribute("href")).toBe(
      "/bookings",
    );
    expect(screen.getByText("Asha")).toBeTruthy();
  });

  it("protects application routes from unauthenticated visitors and omits unread badge when alerts API is unavailable", async () => {
    currentMockPathname = "/dashboard";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: {
              code: "NOT_IMPLEMENTED",
              message: "Unavailable",
              retryable: false,
              correlation_id: "c1",
            },
          }),
          { status: 501 },
        ),
      ),
    );

    const { rerender } = render(
      createElement(
        TravellerRouteShell,
        {
          initialSession: {
            status: "unauthenticated",
            authenticated: false,
            user_id: null,
            email: null,
            display_name: null,
          },
        },
        createElement("div", null, "Protected dashboard body"),
      ),
    );

    expect(screen.queryByText("Protected dashboard body")).toBeNull();
    expect(screen.getByText("Redirecting to sign in...")).toBeTruthy();
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/sign-in?returnTo=%2Fdashboard");
    });

    rerender(
      createElement(
        TravellerRouteShell,
        {
          initialSession: {
            status: "authenticated",
            authenticated: true,
            user_id: "user-1",
            email: "traveller@example.com",
            display_name: "Asha",
          },
        },
        createElement("div", null, "Protected dashboard body"),
      ),
    );

    expect(screen.getByText("Protected dashboard body")).toBeTruthy();
    expect(screen.queryByLabelText(/unread alerts/i)).toBeNull();
  });

  it("renders Breadcrumbs with aria-current on the final item and honest SiteFooter", () => {
    render(
      createElement(
        "div",
        null,
        createElement(Breadcrumbs, {
          items: [
            { label: "Dashboard", href: "/dashboard" },
            { label: "My bookings", href: "/bookings" },
            { label: "Booking detail" },
          ],
        }),
        createElement(SiteFooter),
      ),
    );

    expect(screen.getByText("Booking detail").getAttribute("aria-current")).toBe(
      "page",
    );
    expect(
      screen.getByText(/StayDrop does not sell hotels, collect payment/i),
    ).toBeTruthy();
  });
});

describe("Public landing page and hero search slot", () => {
  afterEach(() => {
    cleanup();
    mockPush.mockReset();
  });

  it("renders editorial landing copy without banned clichés or connected-provider claims", () => {
    const { container } = render(createElement(PublicLandingPage));
    const text = container.textContent ?? "";

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "A better stay. A smarter price.",
    );
    expect(text).toContain("Illustrative Preview: not live data");
    expect(text).toContain("Provider A");
    expect(text).toContain("Provider B");
    expect(text).not.toMatch(
      /Booking\.com|Expedia|MakeMyTrip|Agoda|Cleartrip|Goibibo/i,
    );
    expect(text).not.toMatch(
      /Unlock your next adventure|Experience the future of travel|AI-powered travel revolution|Save more\. Travel more\.|Discover endless possibilities\./i,
    );
  });

  it("generates future search criteria at click time and validates hero search input", () => {
    const href = buildDefaultFutureSearchHref("Jaipur");
    expect(href).toMatch(
      /^\/searches\?q=Jaipur&type=destination&checkIn=\d{4}-\d{2}-\d{2}&checkOut=\d{4}-\d{2}-\d{2}&rooms=1&adults=2&children=0$/,
    );

    render(createElement(SearchForm, { variant: "hero-slot" }));
    fireEvent.click(screen.getByRole("button", { name: "Search stays" }));
    const alerts = screen.getAllByRole("alert");
    expect(alerts.some((el) => (el.textContent ?? "").includes("Enter at least"))).toBe(true);
  });
});

describe("How It Works & Auth forms (Prompt 09)", () => {
  afterEach(() => {
    cleanup();
    currentAuthSearchParams = "";
    currentMockPathname = "/";
  });

  it("renders How It Works vertical sequence, 4-check monitoring explanation, and never-does list", () => {
    render(createElement(HowItWorksPage));
    expect(screen.getByText("Discover")).toBeTruthy();
    expect(screen.getByText("Compare")).toBeTruthy();
    expect(screen.getByText("Book externally")).toBeTruthy();
    expect(screen.getByText("Monitor")).toBeTruthy();
    expect(screen.getByText("Decide")).toBeTruthy();
    expect(screen.getByText(/Up to four scheduled checks per day/i)).toBeTruthy();
    expect(screen.getByText(/What StayDrop never does/i)).toBeTruthy();
  });

  it("classifies Supabase auth errors and supports password visibility toggle on SignInForm", () => {
    expect(classifySupabaseAuthError("Invalid login credentials").status).toBe(
      "invalid_credentials",
    );
    expect(classifySupabaseAuthError("Email not confirmed").status).toBe(
      "unverified_email",
    );
    expect(classifySupabaseAuthError("Rate limit exceeded", 429).status).toBe(
      "rate_limited",
    );

    render(createElement(SignInForm));
    const pwInput = screen.getByLabelText(/^Password/i) as HTMLInputElement;
    expect(pwInput.type).toBe("password");
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(pwInput.type).toBe("text");

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByText("Enter a valid email address.")).toBeTruthy();
  });

  it("renders free-pilot context and unchecked privacy consent gate on SignUpForm", () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    render(createElement(SignUpForm));
    expect(
      screen.getAllByText(/up to 100 registered users/i).length,
    ).toBeGreaterThanOrEqual(1);
    const privacyBox = screen.getByRole("checkbox") as HTMLInputElement;
    expect(privacyBox.getAttribute("aria-checked")).toBe("false");

    fireEvent.click(screen.getByRole("button", { name: "Create free account" }));
    expect(
      screen.getByText(/Please acknowledge the privacy notice to create an account/i),
    ).toBeTruthy();
  });

  it("renders RecoveryForm in request and reset modes and shows session-expired prompt preserving return route", () => {
    const { rerender } = render(createElement(RecoveryForm));
    expect(
      screen.getByRole("heading", { level: 1, name: "Recover account access." }),
    ).toBeTruthy();

    currentAuthSearchParams = "mode=reset";
    rerender(createElement(RecoveryForm));
    expect(
      screen.getByRole("heading", { level: 1, name: "Set a new password." }),
    ).toBeTruthy();

    cleanup();
    currentMockPathname = "/dashboard";
    render(
      createElement(
        TravellerRouteShell,
        {
          initialSession: {
            status: "unauthenticated",
            authenticated: false,
            user_id: null,
            email: null,
            display_name: null,
            expired: true,
          },
        },
        createElement("div", null, "Hidden dashboard"),
      ),
    );
    expect(screen.getByText("Your session expired")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Sign in again" }).getAttribute("href")).toBe(
      "/sign-in?returnTo=%2Fdashboard",
    );
  });
});

describe("Prompt 10 booking import, extraction review, and confirmation gate", () => {
  afterEach(() => {
    cleanup();
  });

  it("validates URL format and HTTPS boundary client-side", () => {
    expect(validateBookingUrlFormat("").valid).toBe(false);
    expect(validateBookingUrlFormat("http://example.com/booking").valid).toBe(false);
    expect(validateBookingUrlFormat("https://localhost/booking").valid).toBe(false);
    expect(validateBookingUrlFormat("https://hotel.example.local/123").valid).toBe(false);
    expect(validateBookingUrlFormat("https://provider.example/bookings/abc").valid).toBe(true);
  });

  it("preserves unknown cancellation, meal plan, and payment as unknown/null and blocks unresolved fields", () => {
    const missingChildren = createFixtureExtractionScenario("missing_child_ages");
    const draftChildren = createInitialReviewDraft(missingChildren);
    const checkMissingAges = validateReviewDraft(draftChildren, missingChildren);
    expect(checkMissingAges.valid).toBe(false);
    expect(checkMissingAges.issues.some((i) => i.fieldKey === "child_age_0")).toBe(true);
    expect(checkMissingAges.issues.some((i) => i.fieldKey === "child_age_1")).toBe(true);

    // Resolving child ages while leaving cancellation, payment, and meal plan unknown preserves null/"unknown"
    const resolvedChildrenDraft = {
      ...draftChildren,
      city: "Kumarakom",
      child_ages: [6, 9],
      meal_plan: "unknown",
    };
    expect(validateReviewDraft(resolvedChildrenDraft, missingChildren).valid).toBe(true);
    const childrenPayload = buildConfirmPayload(resolvedChildrenDraft, ["child_ages"], true);
    expect(childrenPayload.meal_plan).toBeNull();
    expect(childrenPayload.cancellation.refundable).toBeNull();
    expect(childrenPayload.cancellation.policy_text).toBeNull();
    expect(childrenPayload.payment.type).toBe("unknown");
    expect(childrenPayload.bed_configuration).toBeNull();
    expect(childrenPayload.edited_fields).toEqual(["child_ages"]);

    const mixed = createFixtureExtractionScenario("mixed_confidence");
    const draftMixed = createInitialReviewDraft(mixed);
    const checkMixed = validateReviewDraft(draftMixed, mixed);
    expect(checkMixed.valid).toBe(false);
    expect(checkMixed.issues.some((i) => i.fieldKey === "price_basis")).toBe(true);

    // Conflicting cancellation summary still blocks confirmation if cleared without choosing refundability
    const unresolvedContradiction = {
      ...draftMixed,
      city: "Udaipur",
      price_basis: "full_stay" as const,
      cancellation_summary: "",
    };
    expect(validateReviewDraft(unresolvedContradiction, mixed).valid).toBe(false);

    // Resolving price_basis and keeping confirmed clause passes validation
    const resolvedMixed = {
      ...draftMixed,
      city: "Udaipur",
      price_basis: "full_stay" as const,
    };
    expect(validateReviewDraft(resolvedMixed, mixed).valid).toBe(true);
    const mixedPayload = buildConfirmPayload(resolvedMixed, ["price_basis"], true);
    expect(mixedPayload.meal_plan).toBeNull();
    expect(mixedPayload.taxes_and_fees).toBeNull();
    expect(mixedPayload.edited_fields).toEqual(["price_basis"]);
  });

  it("rejects oversized PDF files before upload and lets users switch to manual entry", async () => {
    const uploadSpy = vi.fn();
    render(
      createElement(BookingImportWorkspace, {
        initialTab: "pdf",
        adapters: {
          uploadPdf: uploadSpy,
        },
      }),
    );

    const fileInput = document.getElementById("booking-pdf-file-input") as HTMLInputElement;
    const oversizedFile = new File(["%PDF-1.4"], "huge-voucher.pdf", {
      type: "application/pdf",
    });
    Object.defineProperty(oversizedFile, "size", {
      value: PDF_UPLOAD_LIMITS.MAX_FILE_SIZE_BYTES + 1024,
    });

    fireEvent.change(fileInput, { target: { files: [oversizedFile] } });

    await waitFor(() => {
      expect(screen.getByText(/exceeds the 10 MB file size limit/i)).toBeTruthy();
    });
    expect(uploadSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getAllByRole("button", { name: "Enter details manually" })[0]!);
    expect(
      screen.getByRole("heading", { name: /Enter and confirm your reservation/i }),
    ).toBeTruthy();
  });

  it("walks PDF upload progress, extraction review, checkbox gate, and honest non-eligible confirmation", async () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );

    const highExt = createFixtureExtractionScenario("high_confidence");
    render(
      createElement(BookingImportWorkspace, {
        initialTab: "pdf",
        adapters: {
          createUploadUrl: async () => ({
            document_id: "doc-preview-high",
            booking_id: "bkg-preview-high",
            signed_upload_url: "https://storage.example/upload",
            upload_url: "https://storage.example/upload",
            expires_at: "2027-01-01T00:00:00Z",
          }),
          uploadPdf: async (_url, _file, onProgress) => {
            onProgress(45);
            onProgress(100);
          },
          processDocument: async () => ({
            booking_id: "bkg-preview-high",
            document_id: "doc-preview-high",
            status: "processing",
          }),
          getExtraction: async () => highExt,
          confirm: async (bookingId, payload) =>
            createFixtureConfirmResponse(bookingId, payload, false),
        },
      }),
    );

    const fileInput = document.getElementById("booking-pdf-file-input") as HTMLInputElement;
    const validFile = new File(["%PDF-1.4\n/Type /Page\n"], "voucher.pdf", {
      type: "application/pdf",
    });
    fireEvent.change(fileInput, { target: { files: [validFile] } });

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Review extracted reservation details/i }),
      ).toBeTruthy();
    });

    expect(screen.getByText("Illustrative Preview: not live data")).toBeTruthy();
    const confirmBtn = screen.getByRole("button", {
      name: /Confirm booking details/i,
    }) as HTMLButtonElement;
    expect(confirmBtn.disabled).toBe(true);

    const confirmCheck = screen.getByRole("checkbox") as HTMLInputElement;
    fireEvent.click(confirmCheck);
    expect(confirmBtn.disabled).toBe(false);

    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(screen.getByText("Monitoring not started")).toBeTruthy();
    });
    expect(
      screen.getByText(/no authorised source currently matches this property/i),
    ).toBeTruthy();
  });

  it("handles NEEDS_PDF and failed extraction with explicit recovery actions", async () => {
    const failedExt = createFixtureExtractionScenario("failed_extraction");
    render(
      createElement(BookingImportWorkspace, {
        initialTab: "url",
        adapters: {
          submitUrl: async ({ booking_url }) =>
            createFixtureUrlIntakeResponse(booking_url),
          createUploadUrl: async () => ({
            document_id: "doc-preview-failed",
            booking_id: "bkg-preview-failed",
            signed_upload_url: "https://storage.example/upload",
            upload_url: "https://storage.example/upload",
            expires_at: "2027-01-01T00:00:00Z",
          }),
          uploadPdf: async (_u, _f, onProgress) => onProgress(100),
          processDocument: async () => ({
            booking_id: "bkg-preview-failed",
            document_id: "doc-preview-failed",
            status: "failed",
          }),
          getExtraction: async () => failedExt,
        },
      }),
    );

    const urlInput = screen.getByLabelText(/Reservation confirmation URL/i);
    fireEvent.change(urlInput, {
      target: { value: "https://provider.example/pdf-needed/123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Inspect booking link/i }));

    await waitFor(() => {
      expect(screen.getByText("Confirmation PDF needed")).toBeTruthy();
    });

    fireEvent.click(screen.getByRole("button", { name: /Upload confirmation PDF/i }));
    const fileInput = document.getElementById("booking-pdf-file-input") as HTMLInputElement;
    const samplePdf = new File(["%PDF-1.4\n/Type /Page\n"], "scan.pdf", {
      type: "application/pdf",
    });
    fireEvent.change(fileInput, { target: { files: [samplePdf] } });

    await waitFor(() => {
      expect(screen.getByText("Could not process confirmation PDF")).toBeTruthy();
    });
    expect(screen.getAllByRole("button", { name: "Enter details manually" }).length).toBeGreaterThanOrEqual(1);
  });
});

describe("Prompt 11 dashboard and bookings list", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
  });

  it("masks booking references in booking lists", () => {
    expect(maskBookingReference("BK-CONF-994821")).toBe("••••4821");
    expect(maskBookingReference("SD-••••4821")).toBe("SD-••••4821");
    expect(maskBookingReference(null, "bkg-preview-001")).toBe("••••-001");
  });

  it("renders a useful first-use dashboard when user has zero bookings and avoids fake zeros for unavailable metrics", async () => {
    render(
      createElement(DashboardOverview, {
        adapters: {
          listBookingsPage: async () => ({
            items: [],
            total: 0,
            page: 1,
            page_size: 4,
            summary: null,
          }),
          listAlerts: async () => ({
            alerts: [],
            unread_count: 0,
          }),
        },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText("Start monitoring an India hotel stay")).toBeTruthy();
    });
    expect(
      screen.getByText(/No authorised source available for recent monitoring checks/i),
    ).toBeTruthy();
    expect(screen.getAllByText("Not available").length).toBeGreaterThanOrEqual(3);
    expect(screen.getAllByRole("link", { name: /Add reservation/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole("link", { name: /Explore hotels/i }).length).toBeGreaterThanOrEqual(1);
  });

  it("separates Potential, Verified, and Realised savings and isolates a failing alerts region", async () => {
    vi.stubEnv("NEXT_PUBLIC_PREVIEW_FIXTURES", "true");
    const history = createFixturePriceHistory();

    render(
      createElement(DashboardOverview, {
        adapters: {
          listBookingsPage: async (q) => createFixtureBookingsPageResponse(q, true),
          listAlerts: async () => {
            throw new StayDropApiError(
              {
                code: "BAD_GATEWAY",
                message: "Alerts service timed out",
                retryable: true,
                correlation_id: "corr-test-1",
              },
              502,
            );
          },
          getPriceHistory: async () => history,
        },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText("Sample Courtyard Jaipur")).toBeTruthy();
    });

    expect(screen.getByText("Potential savings")).toBeTruthy();
    expect(screen.getByText("Verified opportunity")).toBeTruthy();
    expect(screen.getByText("Realised savings")).toBeTruthy();
    expect(screen.getAllByText(/Cannot be calculated yet/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Not reported yet")).toBeTruthy();

    // Alerts region fails cleanly while dashboard savings & bookings continue rendering
    await waitFor(() => {
      expect(screen.getByText("Alerts temporarily unavailable")).toBeTruthy();
    });
    expect(screen.getByText("Alerts service timed out")).toBeTruthy();
    expect(screen.getAllByText(/SD-••••4821/).length).toBeGreaterThanOrEqual(1);
  });

  it("plots only completed observations and keeps failed checks strictly operational in PriceHistoryPreviewChart", () => {
    vi.stubEnv("NEXT_PUBLIC_PREVIEW_FIXTURES", "true");
    const history = createFixturePriceHistory();
    const { container } = render(
      createElement(PriceHistoryPreviewChart, {
        history,
        originalTotal: "14200.00",
        currency: "INR",
        hotelName: "Sample Courtyard Jaipur",
      }),
    );

    // 1 valid observation in preview fixture -> 1 circle marker in chart SVG; failed check chk-002 is NOT plotted
    expect(container.querySelectorAll("svg[role='img'] circle").length).toBe(1);
    expect(screen.getByText(/1 non-successful check attempt logged separately/i)).toBeTruthy();
  });

  it("supports status filtering, pagination, and accordion coverage disclosure on BookingList", async () => {
    vi.stubEnv("NEXT_PUBLIC_PREVIEW_FIXTURES", "true");
    render(
      createElement(BookingList, {
        fetcher: (q) => previewFixtureAdapter.listBookingsPage(q),
        pageSize: 2,
      }),
    );

    await waitFor(() => {
      expect(screen.getByText("Sample Courtyard Jaipur")).toBeTruthy();
    });
    expect(screen.getByText("Page 1 of 2")).toBeTruthy();

    // Expand coverage & terms accordion on first booking card
    const toggleButtons = screen.getAllByRole("button", {
      name: /Show coverage & terms/i,
    });
    fireEvent.click(toggleButtons[0]!);
    expect(screen.getByText("Provider check status")).toBeTruthy();

    // Paginate to page 2
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByText("Sample Backwater Resort Kumarakom")).toBeTruthy();
    });
    expect(screen.getByText("Page 2 of 2")).toBeTruthy();
  });
});

describe("Prompt 12 booking detail, comparison classification, and lifecycle controls", () => {
  afterEach(() => {
    cleanup();
    mockPush.mockReset();
    vi.unstubAllEnvs();
  });

  it("maps booking status, monitoring_state, and check outcomes consistently in one mapper", () => {
    const known = createFixtureBookingDetailScenario("verified_known_fee");
    expect(mapBookingToMonitoringDisplayState(known.booking, null)).toBe("Active");
    expect(mapBookingToMonitoringDisplayState(known.booking, known.history)).toBe("Partial");

    const paused = createFixtureBookingDetailScenario("paused_booking");
    expect(mapBookingToMonitoringDisplayState(paused.booking, paused.history)).toBe("Paused");

    const failed = createFixtureBookingDetailScenario("failed_check");
    expect(mapBookingToMonitoringDisplayState(failed.booking, failed.history)).toBe("Failed");

    expect(
      mapBookingToMonitoringDisplayState({
        ...known.booking,
        status: "NeedsConfirmation",
      }),
    ).toBe("PendingConfirmation");

    expect(
      mapBookingToMonitoringDisplayState(
        { ...known.booking, status: "Monitoring", monitoring_state: "Active" },
        failed.history,
      ),
    ).toBe("Failed");
  });

  it("renders itemized known switching costs, Exact Match grouping, and 9-field inspection", async () => {
    const { booking, history } = createFixtureBookingDetailScenario("verified_known_fee");
    render(
      createElement(BookingDetailWorkspace, {
        bookingId: booking.booking_id,
        adapters: {
          getBooking: async () => booking,
          getBookingPriceHistory: async () => history,
        },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText("Savings & switching cost breakdown")).toBeTruthy();
    });
    expect(screen.getByText("Verified opportunity")).toBeTruthy();
    expect(screen.getByText("Cancellation fee")).toBeTruthy();
    expect(screen.getByText("New booking fees")).toBeTruthy();
    expect(screen.getByText("₹2,300")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Exact Match offers" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Comparable Alternatives" })).toBeTruthy();

    // Expand 9-field breakdown on first observation
    const inspectButtons = screen.getAllByRole("button", { name: /Inspect/i });
    fireEvent.click(inspectButtons[0]!);
    expect(
      screen.getAllByText("Same check-in and check-out dates.").length,
    ).toBeGreaterThanOrEqual(1);
  });

  it("keeps unknown switching costs explicitly unknown and separates stale non-refundable alternatives", async () => {
    const unknownScenario = createFixtureBookingDetailScenario("verified_unknown_fee");
    render(
      createElement(BookingDetailWorkspace, {
        bookingId: unknownScenario.booking.booking_id,
        adapters: {
          getBooking: async () => unknownScenario.booking,
          getBookingPriceHistory: async () => unknownScenario.history,
        },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText("Cannot be calculated yet")).toBeTruthy();
    });
    expect(
      screen.getByText(/Supplier cancellation penalty after midnight IST cannot be determined/i),
    ).toBeTruthy();

    cleanup();

    const nonRefScenario = createFixtureBookingDetailScenario("non_refundable_alternative");
    render(
      createElement(BookingDetailWorkspace, {
        bookingId: nonRefScenario.booking.booking_id,
        adapters: {
          getBooking: async () => nonRefScenario.booking,
          getBookingPriceHistory: async () => nonRefScenario.history,
        },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText("Potential savings (terms differ)")).toBeTruthy();
    });
    expect(screen.getAllByText(/Stale — verify on provider/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Needs Evidence").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Not Comparable").length).toBeGreaterThanOrEqual(1);
  });

  it("renders failed check cycles as operational status and supports Pause, Resume, Stop, Edit, and Remove controls", async () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );

    const failed = createFixtureBookingDetailScenario("failed_check");
    const { container } = render(
      createElement(BookingDetailWorkspace, {
        bookingId: failed.booking.booking_id,
        adapters: {
          getBooking: async () => failed.booking,
          getBookingPriceHistory: async () => failed.history,
        },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText("Check failed")).toBeTruthy();
    });
    expect(container.querySelectorAll("svg[role='img'] circle").length).toBe(0);
    expect(screen.getAllByText(/PROVIDER_TIMEOUT/).length).toBeGreaterThanOrEqual(1);

    cleanup();

    // Verify 409 Conflict handling on active booking Pause
    const activeKnown = createFixtureBookingDetailScenario("verified_known_fee");
    const pauseSpy = vi.fn(async () => {
      throw new StayDropApiError(
        {
          code: "CONFLICT",
          message: "Booking already updated by worker.",
          retryable: false,
          correlation_id: "corr-409",
        },
        409,
      );
    });
    render(
      createElement(BookingDetailWorkspace, {
        bookingId: activeKnown.booking.booking_id,
        adapters: {
          getBooking: async () => activeKnown.booking,
          getBookingPriceHistory: async () => activeKnown.history,
          mutations: {
            pauseBooking: pauseSpy,
          },
        },
      }),
    );
    await waitFor(() => {
      expect(screen.getAllByRole("button", { name: /Pause monitoring/i }).length).toBeGreaterThanOrEqual(1);
    });
    fireEvent.click(screen.getAllByRole("button", { name: /Pause monitoring/i })[0]!);
    await waitFor(() => {
      expect(screen.getByText(/409 Conflict/i)).toBeTruthy();
    });

    cleanup();

    const paused = createFixtureBookingDetailScenario("paused_booking");
    const resumeSpy = vi.fn(async () => ({
      ...paused.booking,
      status: "Monitoring" as const,
      monitoring_state: "NoAuthorizedSource" as const,
      resume_ineligible_reason: "No authorised India rate source matches this hotel.",
    }));
    const stopSpy = vi.fn(async () => {
      throw new StayDropApiError(
        {
          code: "NOT_IMPLEMENTED",
          message: "Not implemented",
          retryable: false,
          correlation_id: "corr-501",
        },
        501,
      );
    });
    const deleteSpy = vi.fn(async () => undefined);
    const updateSpy = vi.fn(async (_id, payload) => ({
      ...paused.booking,
      room_category: payload.room_category ?? paused.booking.room_category,
      room_name: payload.room_name ?? paused.booking.room_name,
    }));

    render(
      createElement(BookingDetailWorkspace, {
        bookingId: paused.booking.booking_id,
        adapters: {
          getBooking: async () => paused.booking,
          getBookingPriceHistory: async () => paused.history,
          mutations: {
            resumeBooking: resumeSpy,
            stopBooking: stopSpy,
            deleteBooking: deleteSpy,
            updateBooking: updateSpy,
          },
        },
      }),
    );

    await waitFor(() => {
      expect(screen.getAllByRole("button", { name: /Resume monitoring/i }).length).toBeGreaterThanOrEqual(1);
    });

    // Resume returns NoAuthorizedSource with explicit reason
    fireEvent.click(screen.getAllByRole("button", { name: /Resume monitoring/i })[0]!);
    await waitFor(() => {
      expect(
        screen.getByText(/Reservation is not eligible to resume monitoring/i),
      ).toBeTruthy();
    });
    expect(
      screen.getByText(/No authorised India rate source matches this hotel/i),
    ).toBeTruthy();

    // Stop opens confirmation dialog & surfaces BACKEND CONTRACT PENDING gracefully
    fireEvent.click(screen.getAllByRole("button", { name: /Stop monitoring/i })[0]!);
    fireEvent.click(screen.getByRole("button", { name: "Confirm permanent stop" }));
    await waitFor(() => {
      expect(screen.getByText("Stop action unavailable")).toBeTruthy();
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    // Edit details opens reconfirmation dialog
    fireEvent.click(screen.getAllByRole("button", { name: /Edit details/i })[0]!);
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: /Save & reconfirm details/i }));
    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    // Remove booking opens confirmation dialog & navigates back to /bookings
    fireEvent.click(screen.getAllByRole("button", { name: /Remove booking/i })[0]!);
    fireEvent.click(
      screen.getByRole("button", { name: "Remove reservation permanently" }),
    );
    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith(paused.booking.booking_id);
    });
    expect(mockPush).toHaveBeenCalledWith("/bookings");
  });
});

describe("Prompt 13 price history chart, gaps, provider filters, and observation log", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
  });

  it("splits provider series cleanly across time gaps and excludes incomplete totals", () => {
    const multi = createFixtureMultiProviderHistoryScenario("bkg-preview-001");
    const incompleteObs = {
      ...multi.observations[0]!,
      observation_id: "obs-incomplete-drop",
      price: {
        ...multi.observations[0]!.price,
        total: null,
        total_complete: false,
      },
    };
    const series = buildPriceHistoryChartSeries(
      [...multi.observations, incompleteObs],
      multi.checks,
      12,
    );

    const provA = series.find((s) => s.provider === "provider_a");
    const provB = series.find((s) => s.provider === "provider_b");
    expect(provA).toBeTruthy();
    expect(provA?.totalPoints).toBe(4);
    expect(provA?.segments.length).toBe(3);
    expect(provA?.gapCount).toBe(2);
    expect(provB?.totalPoints).toBe(2);
    expect(provB?.segments.length).toBe(2);
  });

  it("keeps chart points equal to table rows across provider chips, exposes collapsed failed checks, supports range re-query, focus tooltips, and cursor pagination", async () => {
    vi.stubEnv("NEXT_PUBLIC_PREVIEW_FIXTURES", "true");
    const historySpy = vi.fn(async (id, q) =>
      createFixtureMultiProviderHistoryScenario(id, q),
    );

    const { container } = render(
      createElement(BookingPriceHistoryWorkspace, {
        initialBookingId: "bkg-preview-001",
        adapters: {
          listBookingsPage: async (q) => createFixtureBookingsPageResponse(q, false),
          getBookingPriceHistory: historySpy,
        },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText("6 rows matching filters")).toBeTruthy();
    });
    expect(container.querySelectorAll("svg[role='img'] circle").length).toBe(6);
    expect(container.querySelectorAll("table tbody tr").length).toBe(6);

    // Focus/Enter point reveals tooltip without plotting failed checks
    const points = container.querySelectorAll("svg[role='img'] circle");
    fireEvent.focus(points[0]!);
    expect(screen.getByText(/14,200.*INR/i)).toBeTruthy();

    // Expand failed checks disclosure (never plotted on chart)
    const failedToggle = screen.getByRole("button", {
      name: /Checks that did not produce a price \(2\)/i,
    });
    fireEvent.click(failedToggle);
    expect(screen.getByText(/PROVIDER_TIMEOUT/)).toBeTruthy();
    expect(screen.getByText(/RATE_LIMIT_429/)).toBeTruthy();

    // Provider filter chip updates BOTH chart points and table rows 1:1
    fireEvent.click(screen.getByRole("button", { name: "provider_b" }));
    expect(screen.getByText("2 rows matching filters")).toBeTruthy();
    expect(container.querySelectorAll("svg[role='img'] circle").length).toBe(2);
    expect(container.querySelectorAll("table tbody tr").length).toBe(2);

    // Reset back to All providers and switch date range preset triggers real API query
    fireEvent.click(screen.getByRole("button", { name: "All providers" }));
    fireEvent.click(screen.getByRole("button", { name: "Last 7 days" }));
    await waitFor(() => {
      expect(historySpy.mock.calls.length).toBeGreaterThanOrEqual(2);
    });

    // Cursor pagination appends older observations
    fireEvent.click(screen.getByRole("button", { name: "Load older observations" }));
    await waitFor(() => {
      expect(screen.getByText("7 rows matching filters")).toBeTruthy();
    });
    expect(container.querySelectorAll("svg[role='img'] circle").length).toBe(7);
  });

  it("renders honest 4-checks/day empty state when no observations exist", async () => {
    render(
      createElement(BookingPriceHistoryWorkspace, {
        initialBookingId: "bkg-empty-hist",
        adapters: {
          listBookingsPage: async () => ({
            items: [],
            total: 0,
            page: 1,
            page_size: 25,
          }),
          getBookingPriceHistory: async (id) => ({
            booking_id: id,
            checks: [],
            observations: [],
          }),
        },
      }),
    );

    await waitFor(() => {
      expect(
        screen.getByText("No completed price observations recorded yet"),
      ).toBeTruthy();
    });
    expect(screen.getByText(/up to four times per day/i)).toBeTruthy();
  });
});

describe("Prompt 15 settings, WhatsApp explicit consent, privacy deletion, and support", () => {
  afterEach(() => {
    cleanup();
    mockPush.mockReset();
  });

  it("validates E.164 phone numbers strictly for optional WhatsApp notifications", () => {
    expect(validatePhoneE164("").valid).toBe(true);
    expect(validatePhoneE164("").normalized).toBeNull();
    expect(validatePhoneE164("9876543210").valid).toBe(false);
    expect(validatePhoneE164("+91 98765 43210")).toEqual({
      valid: true,
      normalized: "+919876543210",
    });
    expect(validatePhoneE164("abc").valid).toBe(false);
  });

  it("supports Profile & Security validation, read-only auth email, save feedback, and sign out", async () => {
    const profile = createFixtureUserProfile();
    const updateSpy = vi.fn(async (input) => ({
      status: "success" as const,
      data: { ...profile, ...input },
      isPreview: true,
    }));
    const signOutSpy = vi.fn(async () => undefined);

    render(
      createElement(ProfileAndSecurityWorkspace, {
        adapters: {
          getProfile: async () => ({
            status: "success",
            data: profile,
            isPreview: true,
          }),
          updateProfile: updateSpy,
          signOut: signOutSpy,
        },
      }),
    );

    await waitFor(() => {
      expect(
        (screen.getByLabelText(/Email address/i) as HTMLInputElement).disabled,
      ).toBe(true);
    });

    const phoneInput = screen.getByLabelText(/Phone number for WhatsApp alerts/i);
    fireEvent.change(phoneInput, { target: { value: "not-a-phone" } });
    fireEvent.click(screen.getByRole("button", { name: "Save profile" }));
    expect(screen.getByText(/valid E.164 phone number/i)).toBeTruthy();
    expect(updateSpy).not.toHaveBeenCalled();

    fireEvent.change(phoneInput, { target: { value: "+919811122233" } });
    fireEvent.click(screen.getByRole("button", { name: "Save profile" }));
    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith({
        display_name: "Ananya Verma",
        phone_e164: "+919811122233",
      });
    });
    expect(screen.getByText("Profile changes saved.")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Sign out of this session/i }),
    );
    await waitFor(() => {
      expect(signOutSpy).toHaveBeenCalledTimes(1);
    });
    expect(mockPush).toHaveBeenCalledWith("/");
  });

  it("never enables WhatsApp without explicit dialog confirmation, records opt-out, and respects route unavailable", async () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );

    let currentPrefs = createFixtureNotificationPreferences({
      whatsapp_enabled: false,
      whatsapp_opt_in_at: null,
      whatsapp_opt_out_at: null,
    });
    const updateSpy = vi.fn(async (patch) => {
      currentPrefs = {
        ...currentPrefs,
        ...patch,
        whatsapp_opt_in_at:
          patch.whatsapp_enabled === true
            ? "2026-12-20T12:00:00Z"
            : currentPrefs.whatsapp_opt_in_at,
        whatsapp_opt_out_at:
          patch.whatsapp_enabled === false
            ? "2026-12-20T12:05:00Z"
            : currentPrefs.whatsapp_opt_out_at,
      };
      return currentPrefs;
    });

    render(
      createElement(NotificationPreferencesWorkspace, {
        adapters: {
          getPreferences: async () => ({
            status: "success",
            data: currentPrefs,
            isPreview: true,
          }),
          getProfile: async () => ({
            status: "success",
            data: createFixtureUserProfile(),
            isPreview: true,
          }),
          updatePreferences: updateSpy,
        },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText("WhatsApp verified-drop alerts")).toBeTruthy();
    });

    const waSwitch = document.getElementById("toggle-whatsapp-alerts") as HTMLButtonElement;
    expect(waSwitch.getAttribute("aria-checked")).toBe("false");

    // Clicking WhatsApp switch opens modal — cancelling leaves WhatsApp OFF
    fireEvent.click(waSwitch);
    expect(screen.getByText("Confirm WhatsApp alert consent")).toBeTruthy();
    expect(screen.getByText(/Policy version pilot-wa-v1\.0/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(updateSpy).not.toHaveBeenCalled();

    // Wait for Dialog AnimatePresence unmount then confirm WhatsApp consent
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    fireEvent.click(waSwitch);
    fireEvent.click(
      screen.getByRole("button", { name: "Confirm WhatsApp consent" }),
    );
    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          whatsapp_enabled: true,
          whatsapp_consent_confirmed: true,
        }),
      );
    });
    expect(screen.getByText(/Consent recorded on/i)).toBeTruthy();

    // Wait for dialog unmount then toggle OFF records immediate opt-out
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    fireEvent.click(document.getElementById("toggle-whatsapp-alerts")!);
    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith({ whatsapp_enabled: false });
    });
    expect(
      screen.getAllByText(/Future WhatsApp sends are suppressed immediately/i).length,
    ).toBeGreaterThanOrEqual(1);

    cleanup();

    // Route unavailable disables WhatsApp control with explicit message
    const unavailablePrefs = createFixtureNotificationPreferences({
      whatsapp_route_configured: false,
      whatsapp_unavailable_reason: "WhatsApp template route awaiting provider approval.",
    });
    render(
      createElement(NotificationPreferencesWorkspace, {
        adapters: {
          getPreferences: async () => ({
            status: "success",
            data: unavailablePrefs,
            isPreview: true,
          }),
          getProfile: async () => ({
            status: "success",
            data: createFixtureUserProfile(),
            isPreview: true,
          }),
        },
      }),
    );
    await waitFor(() => {
      expect(
        screen.getByText("WhatsApp template route awaiting provider approval."),
      ).toBeTruthy();
    });
    expect(
      (document.getElementById("toggle-whatsapp-alerts") as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it("blocks account deletion without typed DELETE confirmation and shows all 6 unpublished retention categories", async () => {
    const deleteSpy = vi.fn(async () => ({
      status: "success" as const,
      data: createFixtureDeletionResponse(),
      isPreview: false,
    }));

    render(
      createElement(RetentionPolicyOverview),
    );
    expect(screen.getByText("Confirmation PDFs")).toBeTruthy();
    expect(screen.getByText("Security & audit logs")).toBeTruthy();
    expect(screen.getAllByText("Pending pilot policy").length).toBe(6);

    cleanup();

    render(createElement(AccountDeletionRequest, { deleter: deleteSpy }));
    const submitBtn = screen.getByRole("button", {
      name: /Request account deletion/i,
    }) as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(true);

    const confirmInput = screen.getByLabelText(/Type DELETE to confirm/i);
    fireEvent.change(confirmInput, { target: { value: "delete" } });
    expect(submitBtn.disabled).toBe(true);

    fireEvent.change(confirmInput, { target: { value: "DELETE" } });
    expect(submitBtn.disabled).toBe(false);
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText("Deletion requested")).toBeTruthy();
    });
    expect(deleteSpy).toHaveBeenCalledWith({
      confirmation_text: "DELETE",
      reason: undefined,
    });
  });

  it("hides P1 assistant when disabled and renders timestamp-grounded answers when enabled", async () => {
    const { container } = render(
      createElement(AssistantPanel, { enabled: false, hideWhenDisabled: true }),
    );
    expect(container.firstChild).toBeNull();

    cleanup();

    render(
      createElement(AssistantPanel, {
        enabled: true,
        createSession: async () => ({
          status: "success",
          data: { session_id: "sess-preview-001", created_at: "2026-12-20T10:00:00Z" },
          isPreview: true,
        }),
        sendMessage: async () => createFixtureAssistantResponse(),
      }),
    );

    const promptInput = screen.getByLabelText(/Ask about your imported stays/i);
    fireEvent.change(promptInput, {
      target: { value: "When was my Jaipur booking checked?" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Ask assistant/i }));

    await waitFor(() => {
      expect(screen.getByText(/Sample Courtyard Jaipur reservation/i)).toBeTruthy();
    });
    expect(
      screen.getAllByText(/cannot invent live hotel prices/i).length,
    ).toBeGreaterThanOrEqual(1);
  });
});

describe("Prompt 16 centralized motion tokens, reduced motion, and real-activity rules", () => {
  afterEach(() => {
    cleanup();
  });

  it("enforces documented duration tokens (<= 750ms) and collapses reduced motion transitions", () => {
    expect(MOTION_DURATIONS.micro).toBeGreaterThanOrEqual(0.1);
    expect(MOTION_DURATIONS.micro).toBeLessThanOrEqual(0.14);
    expect(MOTION_DURATIONS.fast).toBeGreaterThanOrEqual(0.15);
    expect(MOTION_DURATIONS.fast).toBeLessThanOrEqual(0.18);
    expect(MOTION_DURATIONS.normal).toBeGreaterThanOrEqual(0.18);
    expect(MOTION_DURATIONS.normal).toBeLessThanOrEqual(0.25);
    expect(MOTION_DURATIONS.medium).toBeGreaterThanOrEqual(0.3);
    expect(MOTION_DURATIONS.medium).toBeLessThanOrEqual(0.45);
    expect(MOTION_DURATIONS.slow).toBeGreaterThanOrEqual(0.5);
    expect(MOTION_DURATIONS.slow).toBeLessThanOrEqual(0.75);
    expect(Number(STATUS_PULSE_TRANSITION.duration)).toBeLessThanOrEqual(0.75);

    const reduced = getMotionTransition("slow", "enter", true, MOTION_DELAYS.heroSearch);
    expect(reduced).toEqual({ duration: 0.001, delay: 0 });
  });

  it("renders StatusDot pulse strictly when active=true and omits pulsing node when idle", () => {
    const { container, rerender } = render(
      createElement(StatusDot, { active: false, label: "Paused" }),
    );
    expect(container.querySelectorAll("span.rounded-full").length).toBe(1);

    rerender(createElement(StatusDot, { active: true, label: "Processing" }));
    expect(container.querySelectorAll("span.rounded-full").length).toBe(2);
  });
});

describe("Prompt 17 responsive, landmark, heading hierarchy, and autofill accessibility", () => {
  afterEach(() => {
    cleanup();
  });

  it("provides focusable main landmark target (#main-content, tabIndex=-1) across RootShellRouter", () => {
    currentMockPathname = "/how-it-works";
    const { container } = render(
      createElement(
        RootShellRouter,
        null,
        createElement("h1", null, "Accessible Page"),
      ),
    );
    const main = container.querySelector("main#main-content");
    expect(main).toBeTruthy();
    expect(main?.getAttribute("tabindex")).toBe("-1");
    expect(container.querySelector("header")).toBeTruthy();
    expect(container.querySelector("footer")).toBeTruthy();
  });

  it("maintains strict non-skipping heading hierarchy on PublicLandingPage and DashboardOverview", async () => {
    const landing = render(createElement(PublicLandingPage));
    const landingHeadings = Array.from(
      landing.container.querySelectorAll("h1, h2, h3, h4"),
    ).map((el) => Number(el.tagName.slice(1)));
    expect(landingHeadings[0]).toBe(1);
    for (let i = 1; i < landingHeadings.length; i += 1) {
      expect(landingHeadings[i]! - landingHeadings[i - 1]!).toBeLessThanOrEqual(1);
    }

    cleanup();

    const dash = render(
      createElement(
        "div",
        null,
        createElement("h1", null, "Overview"),
        createElement(DashboardOverview, {
          adapters: {
            listBookingsPage: async (q) => createFixtureBookingsPageResponse(q, true),
            listAlerts: async () => ({ alerts: [], unread_count: 0 }),
          },
        }),
      ),
    );

    await waitFor(() => {
      expect(screen.getByText("Sample Courtyard Jaipur")).toBeTruthy();
    });
    const dashHeadings = Array.from(
      dash.container.querySelectorAll("h1, h2, h3, h4"),
    ).map((el) => Number(el.tagName.slice(1)));
    expect(dashHeadings[0]).toBe(1);
    for (let i = 1; i < dashHeadings.length; i += 1) {
      expect(dashHeadings[i]! - dashHeadings[i - 1]!).toBeLessThanOrEqual(1);
    }
  });

  it("includes browser autofill autocomplete tokens on Profile form and pairs icons with labels on classification badges", async () => {
    const profile = createFixtureUserProfile();
    render(
      createElement(ProfileAndSecurityWorkspace, {
        adapters: {
          getProfile: async () => ({
            status: "success",
            data: profile,
            isPreview: true,
          }),
        },
      }),
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/Display name/i)).toBeTruthy();
    });
    expect(screen.getByLabelText(/Display name/i).getAttribute("autocomplete")).toBe("name");
    expect(screen.getByLabelText(/Email address/i).getAttribute("autocomplete")).toBe("email");
    expect(
      screen.getByLabelText(/Phone number for WhatsApp alerts/i).getAttribute("autocomplete"),
    ).toBe("tel");

    cleanup();

    const { container } = render(
      createElement(
        "div",
        null,
        createElement(PreBookingClassBadge, { classification: "DIFFERENT_COMPARABLE_RATE" }),
        createElement(PostBookingClassBadge, { classification: "EXACT_MATCH" }),
      ),
    );
    expect(container.querySelectorAll("svg").length).toBe(2);
    expect(screen.getByText("Different / comparable rate")).toBeTruthy();
    expect(screen.getByText("Exact Match")).toBeTruthy();
  });
});

describe("Prompt 18 release verification: API 5xx, offline network, unsafe URL, and rejected PDF checks", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("handles API 5xx and offline TypeError failures cleanly via apiRequest and mapErrorToResourceState", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: "INTERNAL_ERROR",
              message: "Upstream gateway failed.",
              retryable: true,
              correlation_id: "corr-502",
            },
          }),
          { status: 502 },
        ),
      ),
    );

    let captured5xx: unknown;
    try {
      await apiRequest("/searches", { method: "POST", body: {} });
    } catch (err) {
      captured5xx = err;
    }
    const state5xx = mapErrorToResourceState(captured5xx);
    expect(state5xx.status).toBe("error");
    if (state5xx.status === "error") {
      expect(state5xx.error.code).toBe("INTERNAL_ERROR");
      expect(state5xx.error.retryable).toBe(true);
      expect(state5xx.error.httpStatus).toBe(502);
    }

    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValueOnce(new TypeError("Failed to fetch")),
    );

    let capturedOffline: unknown;
    try {
      await apiRequest("/bookings");
    } catch (err) {
      capturedOffline = err;
    }
    const stateOffline = mapErrorToResourceState(capturedOffline);
    expect(stateOffline.status).toBe("unavailable");
    if (stateOffline.status === "unavailable") {
      expect(stateOffline.reason).toBe("Service is currently unreachable.");
    }
  });

  it("rejects non-HTTPS booking URLs and shows server UNSAFE_URL rejection without asking for OTA credentials", () => {
    const onSubmitUrl = vi.fn();
    const { rerender } = render(
      createElement(BookingUrlForm, {
        status: "Initial",
        urlResult: null,
        errorMessage: null,
        onSubmitUrl,
        onSwitchToPdf: vi.fn(),
        onEnterManual: vi.fn(),
      }),
    );

    expect(
      screen.getByText(/never asks for your booking site password, session cookies, or payment card details/i),
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Reservation confirmation URL/i), {
      target: { value: "http://127.0.0.1/booking" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Inspect booking link/i }));
    expect(onSubmitUrl).not.toHaveBeenCalled();

    rerender(
      createElement(BookingUrlForm, {
        status: "Failed",
        urlResult: {
          booking_id: "bkg-unsafe",
          state: "Draft",
          resolution_state: "UNSAFE_URL",
          sanitised_source: "provider.example",
          extraction_state: "Failed",
          missing_fields: [],
          message: "URL host blocked by SSRF policy.",
        },
        errorMessage: "URL host blocked by SSRF policy.",
        onSubmitUrl,
        onSwitchToPdf: vi.fn(),
        onEnterManual: vi.fn(),
      }),
    );

    expect(screen.getAllByText(/URL host blocked by SSRF policy/i).length).toBeGreaterThanOrEqual(1);
  });

  it("rejects non-PDF files and oversized PDFs client-side before requesting an upload URL", async () => {
    const onUploadPdf = vi.fn();
    const { container } = render(
      createElement(PrivatePdfUpload, {
        status: "Initial",
        uploadProgress: 0,
        extractionStage: null,
        errorMessage: null,
        onUploadPdf,
        onRetry: vi.fn(),
        onCancel: vi.fn(),
        onEnterManual: vi.fn(),
      }),
    );

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeTruthy();

    const wrongType = new File(["hello"], "confirmation.txt", { type: "text/plain" });
    fireEvent.change(fileInput, { target: { files: [wrongType] } });
    await waitFor(() => {
      expect(
        screen.getByText(/Only PDF confirmation documents \(\.pdf\) are supported/i),
      ).toBeTruthy();
    });
    expect(onUploadPdf).not.toHaveBeenCalled();

    const oversized = {
      name: "huge-confirmation.pdf",
      type: "application/pdf",
      size: PDF_UPLOAD_LIMITS.MAX_FILE_SIZE_BYTES + 1024,
    } as File;
    fireEvent.change(fileInput, { target: { files: [oversized] } });
    await waitFor(() => {
      expect(screen.getByText(/exceeds the .* file size limit/i)).toBeTruthy();
    });
    expect(onUploadPdf).not.toHaveBeenCalled();
  });
});

describe("Responsive-layout procedure: one-window navigation, 100dvh, and keyboard scroll regions", () => {
  afterEach(() => {
    cleanup();
    currentMockPathname = "/";
  });

  it("keeps internal navigation in the same tab (zero target=_blank on shell/landing) and uses min-h-dvh", () => {
    currentMockPathname = "/";
    const { container } = render(
      createElement(
        RootShellRouter,
        null,
        createElement(PublicLandingPage),
      ),
    );

    expect(container.querySelector(".min-h-dvh")).toBeTruthy();
    const blankLinks = Array.from(container.querySelectorAll('a[target="_blank"]'));
    expect(blankLinks.length).toBe(0);
    expect(screen.getByRole("heading", { level: 1 })).toBeTruthy();
    expect(
      screen.getAllByRole("button", { name: "Search stays" }).length,
    ).toBeGreaterThanOrEqual(1);
  });

  it("exposes labelled, keyboard-focusable horizontal scroll regions on AccessibleTable", () => {
    const { container } = render(
      createElement(AccessibleTable<{ id: string; hotel: string }>, {
        caption: "Responsive test table",
        columns: [
          { key: "id", header: "ID", render: (r) => r.id },
          { key: "hotel", header: "Hotel", render: (r) => r.hotel },
        ],
        rows: [{ id: "1", hotel: "Sample Courtyard Jaipur" }],
        rowKey: (r) => r.id,
      }),
    );

    const scrollRegion = container.querySelector('[role="region"][tabindex="0"]');
    expect(scrollRegion).toBeTruthy();
    expect(scrollRegion?.getAttribute("aria-label")).toContain(
      "Responsive test table",
    );
  });
});
