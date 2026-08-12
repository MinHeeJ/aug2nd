import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EnvironmentSettingsPage } from "./EnvironmentSettingsPage";

const current = {
  settingId: "COMMON",
  sessionIdleMinutes: 30,
  pageSize: 20,
  defaultSearchPeriodDays: 30,
  bulkQueryThresholdCount: 1000,
  longTaskNoticeThresholdMinutes: 10,
};

describe("EnvironmentSettingsPage", () => {
  it("opens SCR-CMN-CONFIG-MODAL when a setting row is selected and keeps edit controls inside the modal", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ success: true, data: current, meta: {} }),
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    render(<EnvironmentSettingsPage />);

    const row = await screen.findByTestId("environment-setting-row-page-size");
    expect(
      within(row).queryByRole("button", { name: /저장/ }),
    ).not.toBeInTheDocument();
    fireEvent.click(row);

    const modal = await screen.findByTestId("SCR-CMN-CONFIG-MODAL");
    expect(modal).toHaveTextContent("페이지당 조회건수");
    expect(
      within(modal).getByTestId("environment-setting-value-input"),
    ).toBeInTheDocument();
    expect(
      within(modal).getByRole("button", { name: "저장" }),
    ).toBeInTheDocument();
  });

  it("saves changed values from the modal and refreshes from the read API", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: current, meta: {} }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: { ...current, pageSize: 35 },
          meta: {},
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: { ...current, pageSize: 35 },
          meta: {},
        }),
      });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    render(<EnvironmentSettingsPage />);
    fireEvent.click(
      await screen.findByTestId("environment-setting-row-page-size"),
    );
    fireEvent.change(screen.getByTestId("environment-setting-value-input"), {
      target: { value: "35" },
    });
    fireEvent.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/common/environment-settings",
        expect.objectContaining({ method: "PUT" }),
      ),
    );
    expect(
      await screen.findByText(/success: 저장 완료 후 재조회했습니다/),
    ).toBeInTheDocument();
  });
});
