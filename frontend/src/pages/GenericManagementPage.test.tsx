import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { GenericManagementPage } from "./GenericManagementPage";
import { CommonSettingsPage } from "./common-settings/CommonSettingsPage";

describe("GenericManagementPage UI Contract", () => {
  it("does not call listDetailCodes with a hard-coded groupId before group_id is supplied", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ success: true, data: [], meta: {} }),
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    render(
      <MemoryRouter initialEntries={["/admin/detail-codes/by-group"]}>
        <GenericManagementPage configKey="detailCodes" />
      </MemoryRouter>,
    );

    expect(
      (await screen.findAllByText(/코드그룹을 먼저 입력하거나 선택하세요/))
        .length,
    ).toBeGreaterThan(0);
    await waitFor(() => expect(fetchMock).not.toHaveBeenCalled());
  });

  it("uses supplied groupId as the detail-code path parameter", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ success: true, data: [], meta: {} }),
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    render(
      <MemoryRouter
        initialEntries={["/admin/detail-codes/by-group?groupId=EVAL_AREA"]}
      >
        <GenericManagementPage configKey="detailCodes" />
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/code-groups/EVAL_AREA/codes",
        expect.any(Object),
      ),
    );
  });

  it("opens a modal to edit a common setting and displays validation failure reason", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: [
            {
              settingKey: "PAGE_SIZE",
              settingName: "페이지당 조회건수",
              settingValue: "20",
              unit: "건",
              description: "목록 화면 기본 페이지 크기",
              minValue: 10,
              maxValue: 100,
            },
          ],
          meta: {},
        }),
      })
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          success: false,
          message: "환경설정 값을 확인하세요.",
          fields: { settingValue: "10 이상 100 이하 숫자여야 합니다." },
        }),
      });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    render(
      <MemoryRouter initialEntries={["/admin/common-settings"]}>
        <CommonSettingsPage />
      </MemoryRouter>,
    );

    fireEvent.click(
      await screen.findByRole("button", { name: /페이지당 조회건수/ }),
    );
    expect(
      screen.getByRole("dialog", { name: /환경설정 상세/ }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("설정값"), {
      target: { value: "999" },
    });
    fireEvent.click(screen.getByRole("button", { name: "저장" }));

    expect(
      await screen.findByText("10 이상 100 이하 숫자여야 합니다."),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/common-settings/PAGE_SIZE",
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify({ settingValue: "999" }),
      }),
    );
  });
});
