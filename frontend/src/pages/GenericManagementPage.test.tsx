import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { GenericManagementPage } from "./GenericManagementPage";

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

  it("defines second-wave management screens with relative API paths and default page size filter", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ success: true, data: [], meta: {} }),
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    render(
      <MemoryRouter initialEntries={["/admin/position-assignments/manage"]}>
        <GenericManagementPage configKey="positionAssignments" />
      </MemoryRouter>,
    );

    expect((await screen.findAllByText(/보직 관리/)).length).toBeGreaterThan(0);
    expect(screen.getByText(/목록 표시 건수/)).toBeInTheDocument();
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/position-assignments?pageSize=20",
        expect.any(Object),
      ),
    );
  });
});
