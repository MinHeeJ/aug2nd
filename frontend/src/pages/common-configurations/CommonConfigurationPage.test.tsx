import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CommonConfigurationPage } from "./CommonConfigurationPage";

const rows = [
  {
    configKey: "세션 유휴시간",
    configName: "세션 유휴시간",
    configValue: "30",
    valueUnit: "분",
    updatedAt: "2026-08-10T00:00:00Z",
  },
  {
    configKey: "페이지당 조회건수",
    configName: "페이지당 조회건수",
    configValue: "20",
    valueUnit: "건",
    updatedAt: "2026-08-10T00:00:00Z",
  },
];

describe("CommonConfigurationPage", () => {
  it("opens a detail modal only for the selected common configuration row", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const path = decodeURI(String(input));
      if (path.startsWith("/api/common-configurations/페이지당 조회건수")) {
        return {
          ok: true,
          json: async () => ({ success: true, data: rows[1], meta: {} }),
        };
      }
      return {
        ok: true,
        json: async () => ({
          success: true,
          data: rows,
          meta: {
            pagination: { page: 0, size: 20, totalElements: 2, totalPages: 1 },
          },
        }),
      };
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    render(<CommonConfigurationPage />);

    fireEvent.click(
      await screen.findByTestId("common-configuration-row-페이지당-조회건수"),
    );

    const modal = await screen.findByTestId(
      "common-configuration-detail-modal",
    );
    await waitFor(() =>
      expect(
        within(modal).getByTestId("common-configuration-key-input"),
      ).toHaveDisplayValue("페이지당 조회건수"),
    );
    expect(
      within(modal).getByTestId("common-configuration-name-input"),
    ).toHaveDisplayValue("페이지당 조회건수");
    expect(
      within(modal).getByTestId("common-configuration-value-input"),
    ).toHaveDisplayValue("20");
    expect(
      within(modal).getByTestId("common-configuration-unit-input"),
    ).toHaveDisplayValue("건");
    expect(
      within(modal).queryByDisplayValue("세션 유휴시간"),
    ).not.toBeInTheDocument();
  });

  it("saves edited configValue through the shared update operation and refreshes the selected row", async () => {
    const updated = {
      ...rows[1],
      configValue: "50",
      updatedAt: "2026-08-10T00:05:00Z",
    };
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const path = decodeURI(String(input));
        if (
          path.startsWith("/api/common-configurations/페이지당 조회건수") &&
          init?.method === "PATCH"
        ) {
          return {
            ok: true,
            json: async () => ({ success: true, data: updated, meta: {} }),
          };
        }
        if (path.startsWith("/api/common-configurations/페이지당 조회건수")) {
          return {
            ok: true,
            json: async () => ({ success: true, data: updated, meta: {} }),
          };
        }
        return {
          ok: true,
          json: async () => ({
            success: true,
            data: [rows[0], updated],
            meta: {
              pagination: {
                page: 0,
                size: 20,
                totalElements: 2,
                totalPages: 1,
              },
            },
          }),
        };
      },
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    render(<CommonConfigurationPage />);

    fireEvent.click(
      await screen.findByTestId("common-configuration-row-페이지당-조회건수"),
    );
    const modal = await screen.findByTestId(
      "common-configuration-detail-modal",
    );
    await waitFor(() =>
      expect(
        within(modal).getByTestId("common-configuration-value-input"),
      ).not.toBeDisabled(),
    );
    fireEvent.change(
      within(modal).getByTestId("common-configuration-value-input"),
      { target: { value: "50" } },
    );
    fireEvent.click(
      within(modal).getByTestId("common-configuration-save-button"),
    );

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/common-configurations/%ED%8E%98%EC%9D%B4%EC%A7%80%EB%8B%B9%20%EC%A1%B0%ED%9A%8C%EA%B1%B4%EC%88%98",
        expect.objectContaining({
          method: "PATCH",
          body: JSON.stringify({ configValue: "50" }),
        }),
      ),
    );
    expect(await screen.findByText(/저장되었습니다/)).toBeInTheDocument();
    expect(screen.getAllByText("50").length).toBeGreaterThan(0);
  });
});
