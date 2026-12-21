import { createElement } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { formatINR, formatMoney } from "@staydrop/i18n/currency-format";
import { Price } from "@staydrop/ui/price-display";
import {
  PostBookingClassBadge,
  PreBookingClassBadge,
  PreviewBadge,
} from "@staydrop/ui/status-badge";

describe("formatINR", () => {
  it("formats Indian digit grouping without floating-point arithmetic", () => {
    expect(formatINR("105000")).toBe("₹1,05,000");
    expect(formatINR("1234567.5")).toBe("₹12,34,567.50");
    expect(formatINR("1234567.55")).toBe("₹12,34,567.55");
    expect(formatINR("1234567.00")).toBe("₹12,34,567");
    expect(formatINR("1234567.00", { showZeroDecimals: true })).toBe("₹12,34,567.00");
    expect(formatINR("999")).toBe("₹999");
    expect(formatINR("1000")).toBe("₹1,000");
    expect(formatINR("-105000.5")).toBe("-₹1,05,000.50");
    expect(formatINR("999999999999999.99")).toBe("₹99,99,99,99,99,99,999.99");
  });

  it("handles null, undefined, and invalid values gracefully", () => {
    expect(formatINR(null)).toBe("—");
    expect(formatINR(undefined)).toBe("—");
    expect(formatINR("not-a-number")).toBe("—");
    expect(formatMoney("105000", "INR")).toBe("₹1,05,000");
    expect(formatMoney("250.00", "USD")).toBe("USD 250.00");
  });
});

describe("Price and separated classification badges", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders Price with reference total and incomplete total state", () => {
    const { rerender } = render(
      createElement(Price, {
        total: "12400.00",
        referenceTotal: "14200.00",
        currency: "INR",
        totalComplete: true,
      }),
    );
    expect(screen.getByText("₹12,400")).toBeTruthy();
    expect(screen.getByText("₹14,200")).toBeTruthy();
    expect(screen.getByText("Full-stay total")).toBeTruthy();

    rerender(
      createElement(Price, {
        total: null,
        currency: "INR",
        totalComplete: false,
      }),
    );
    expect(screen.getByText("Incomplete total")).toBeTruthy();
  });

  it("renders PreBookingClassBadge, PostBookingClassBadge, and PreviewBadge", () => {
    render(
      createElement(
        "div",
        null,
        createElement(PreBookingClassBadge, { classification: "EQUIVALENT_RATE" }),
        createElement(PreBookingClassBadge, {
          classification: "DIFFERENT_COMPARABLE_RATE",
        }),
        createElement(PostBookingClassBadge, { classification: "EXACT_MATCH" }),
        createElement(PreviewBadge, { isPreview: true }),
      ),
    );

    expect(screen.getByText("Equivalent rate")).toBeTruthy();
    expect(screen.getByText("Different / comparable rate")).toBeTruthy();
    expect(screen.getByText("Exact Match")).toBeTruthy();
    expect(screen.getByText("Illustrative Preview: not live data")).toBeTruthy();
  });
});
