import { createElement } from "react";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { CommonConfigurationPage } from "../src/pages/common-configurations/CommonConfigurationPage";

describe("common configuration route smoke", () => {
  it("renders list, opens modal, and saves through relative API calls", async () => {
    const row = {
      configKey: "세션 유휴시간",
      configName: "세션 유휴시간",
      configValue: "30",
      valueUnit: "분",
      updatedAt: "2026-08-10T00:00:00Z",
    };
    const updated = {
      ...row,
      configValue: "45",
      updatedAt: "2026-08-10T00:10:00Z",
    };
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const path = decodeURI(String(input));
        if (
          path.startsWith("/api/common-configurations/세션 유휴시간") &&
          init?.method === "PATCH"
        ) {
          return {
            ok: true,
            json: async () => ({ success: true, data: updated, meta: {} }),
          };
        }
        if (path.startsWith("/api/common-configurations/세션 유휴시간")) {
          return {
            ok: true,
            json: async () => ({ success: true, data: row, meta: {} }),
          };
        }
        return {
          ok: true,
          json: async () => ({
            success: true,
            data: [row],
            meta: {
              pagination: {
                page: 0,
                size: 20,
                totalElements: 1,
                totalPages: 1,
              },
            },
          }),
        };
      },
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    render(
      createElement(MemoryRouter, {}, createElement(CommonConfigurationPage)),
    );

    fireEvent.click(
      await screen.findByTestId("common-configuration-row-세션-유휴시간"),
    );
    const modal = await screen.findByTestId(
      "common-configuration-detail-modal",
    );
    expect(within(modal).getByText("설정 상세정보")).toBeInTheDocument();
    await waitFor(() =>
      expect(
        within(modal).getByTestId("common-configuration-value-input"),
      ).not.toBeDisabled(),
    );
    fireEvent.change(
      within(modal).getByTestId("common-configuration-value-input"),
      { target: { value: "45" } },
    );
    fireEvent.click(
      within(modal).getByTestId("common-configuration-save-button"),
    );

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/common-configurations/%EC%84%B8%EC%85%98%20%EC%9C%A0%ED%9C%B4%EC%8B%9C%EA%B0%84",
        expect.objectContaining({ method: "PATCH" }),
      ),
    );
  });
});
