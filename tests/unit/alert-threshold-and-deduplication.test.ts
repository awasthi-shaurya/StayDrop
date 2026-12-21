import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ALERTS_UPDATED_EVENT,
  deduplicateAlerts,
  executeMarkAlertRead,
  notifyAlertsUpdated,
} from "@staydrop/api-client/alerts";
import { StayDropApiError } from "@staydrop/api-client/errors";
import {
  createFixtureAlertsListResponse,
  createFixtureAlertsScenarioList,
} from "@staydrop/testkit/booking-factory";
import { AlertDetailRouteWorkspace } from "@/features/alerts/alert-detail";
import { AlertCentreWorkspace } from "@/features/alerts/alert-list";

vi.mock("next/navigation", () => ({
  usePathname: () => "/alerts",
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

describe("Prompt 14 alerts, deduplication, notification centre, and read state", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("deduplicates repeated alerts sharing the same dedup_key or alert_id", () => {
    const items = createFixtureAlertsScenarioList();
    const duplicated = [
      items[0]!,
      { ...items[0]!, alert_id: "alert-dup-copy" },
      items[1]!,
    ];

    const deduped = deduplicateAlerts(duplicated);
    expect(deduped).toHaveLength(2);
    expect(deduped.map((a) => a.alert_id)).toEqual([
      "alert-preview-unread",
      "alert-preview-read",
    ]);
  });

  it("renders unread/read states, stale & failed channel warnings, unknown net cost, and Notification activity tab", async () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    vi.stubEnv("NEXT_PUBLIC_PREVIEW_FIXTURES", "true");

    render(
      createElement(AlertCentreWorkspace, {
        adapters: {
          listAlerts: async (q) => createFixtureAlertsListResponse(q),
        },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText("2 unread")).toBeTruthy();
    });

    // Selected first unread alert shows unknown net cost explanation + non-reservation caveat
    expect(
      screen.getByText(/Cancellation penalty cannot be calculated yet from your voucher terms/i),
    ).toBeTruthy();
    expect(
      screen.getByText(/This price is not reserved or held by StayDrop/i),
    ).toBeTruthy();

    // Select stale + failed delivery alert
    fireEvent.click(
      screen.getByRole("button", { name: /₹14,200.*12,100/i }),
    );
    expect(
      screen.getByText(/marked unavailable/i),
    ).toBeTruthy();
    expect(screen.getByText(/SMTP 451/i)).toBeTruthy();

    // Switch to Notification activity view via Radix pointer/mouseDown + click
    const activityTab = screen.getByRole("tab", { name: "Notification activity" });
    fireEvent.mouseDown(activityTab, { button: 0 });
    fireEvent.click(activityTab);
    await waitFor(() => {
      expect(
        screen.getByText(
          "Delivery failure: Mailbox temporarily unreachable (SMTP 451).",
        ),
      ).toBeTruthy();
    });
    expect(screen.getByText("Sending")).toBeTruthy();
    expect(screen.getAllByText("Delivered").length).toBeGreaterThanOrEqual(1);
  });

  it("marks alerts read cleanly, dispatches unread-count sync event, and surfaces retryable error on failure", async () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );

    const readOverrides = new Map<string, string>();
    const dispatchSpy = vi.spyOn(window, "dispatchEvent");
    const markSpy = vi.fn(async (alertId: string) => {
      const ts = "2026-12-20T10:15:00Z";
      readOverrides.set(alertId, ts);
      const item = createFixtureAlertsScenarioList().find((a) => a.alert_id === alertId)!;
      return { ...item, read_at: ts };
    });

    render(
      createElement(AlertCentreWorkspace, {
        adapters: {
          listAlerts: async (q) => createFixtureAlertsListResponse(q, readOverrides),
          markAlertRead: markSpy,
        },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText("2 unread")).toBeTruthy();
    });

    // Click Mark as read on the active unread alert
    fireEvent.click(screen.getByRole("button", { name: "Mark as read" }));
    await waitFor(() => {
      expect(markSpy).toHaveBeenCalledWith("alert-preview-unread");
    });
    expect(screen.getByText("1 unread")).toBeTruthy();
    expect(
      dispatchSpy.mock.calls.some(
        (call) => (call[0] as CustomEvent).type === ALERTS_UPDATED_EVENT,
      ),
    ).toBe(true);

    // Retryable failure check
    const failResult = await executeMarkAlertRead("alert-1", async () => {
      throw new StayDropApiError(
        {
          code: "TEMP_ERROR",
          message: "Could not mark alert read.",
          retryable: true,
          correlation_id: "corr-read-fail",
        },
        503,
      );
    });
    expect(failResult.status).toBe("error");
    if (failResult.status === "error") {
      expect(failResult.retryable).toBe(true);
    }

    notifyAlertsUpdated(1);
  });

  it("filters by unread only and renders honest empty state explaining Comparable Alternatives do not alert", async () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );

    const listSpy = vi.fn(async (q) => createFixtureAlertsListResponse(q));
    render(
      createElement(AlertCentreWorkspace, {
        adapters: {
          listAlerts: listSpy,
        },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText("2 unread")).toBeTruthy();
    });

    fireEvent.click(screen.getByRole("checkbox", { name: /Unread alerts only/i }));
    await waitFor(() => {
      expect(
        listSpy.mock.calls.some((c) => Boolean(c[0]?.unread_only)),
      ).toBe(true);
    });

    cleanup();

    render(
      createElement(AlertCentreWorkspace, {
        adapters: {
          listAlerts: async () => ({ alerts: [], unread_count: 0 }),
        },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText("No verified price-drop alerts yet")).toBeTruthy();
    });
    expect(
      screen.getByText(/Comparable Alternatives never trigger verified price-drop alerts/i),
    ).toBeTruthy();
  });

  it("falls back to list data when single-alert detail is BACKEND CONTRACT PENDING and uses server clickout URL", async () => {
    const windowOpenSpy = vi.fn();
    vi.stubGlobal("open", windowOpenSpy);

    const markSpy = vi.fn(async (id: string) => {
      const a = createFixtureAlertsScenarioList()[0]!;
      return { ...a, alert_id: id, read_at: "2026-12-20T11:00:00Z" };
    });
    const clickoutSpy = vi.fn(async (req) => ({
      offer_id: req.offer_id,
      provider: "provider_a",
      redirect_url: "https://provider-a.example.com/safe-checkout",
      disclosure_text: "External provider checkout",
      recorded_at: "2026-12-20T11:01:00Z",
    }));

    render(
      createElement(AlertDetailRouteWorkspace, {
        alertId: "alert-preview-unread",
        adapters: {
          getAlertDetail: async () => ({
            status: "unavailable",
            isPreview: false,
            reason: "BACKEND CONTRACT PENDING",
          }),
          listAlerts: async () => createFixtureAlertsListResponse(),
          markAlertRead: markSpy,
          createOfferClickout: clickoutSpy,
        },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText("Sample Courtyard Jaipur")).toBeTruthy();
    });
    // Automatically marked unread alert read on open
    await waitFor(() => {
      expect(markSpy).toHaveBeenCalledWith("alert-preview-unread");
    });

    fireEvent.click(screen.getByRole("button", { name: "Open provider offer" }));
    await waitFor(() => {
      expect(clickoutSpy).toHaveBeenCalledTimes(1);
    });
    expect(windowOpenSpy).toHaveBeenCalledWith(
      "https://provider-a.example.com/safe-checkout",
      "_blank",
      "noopener,noreferrer",
    );
  });
});
