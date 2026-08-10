import { createElement } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { LoginPage } from "../src/pages/LoginPage";

const requiredRoutes = [
  "/admin/users/search",
  "/admin/organizations/search",
  "/admin/roles/catalog",
  "/admin/user-roles/current",
  "/admin/menu-permissions/matrix",
  "/admin/menu-structure/tree",
  "/admin/menu-info/catalog",
  "/admin/code-groups/catalog",
  "/admin/detail-codes/by-group",
  "/admin/common-configurations",
];

describe("admin login navigation contract", () => {
  it("admin can login and see ten management routes", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const path = String(input);
      if (path === "/api/auth/login") {
        return {
          ok: true,
          json: async () => ({
            success: true,
            data: { session: "ok" },
            meta: {},
          }),
        };
      }
      if (path === "/api/auth/me") {
        return {
          ok: true,
          json: async () => ({
            success: true,
            data: { userId: "admin", username: "admin", roleCodes: ["R09"] },
            meta: {},
          }),
        };
      }
      if (path === "/api/navigation/menus") {
        return {
          ok: true,
          json: async () => ({
            success: true,
            data: requiredRoutes.map((url, index) => ({
              menuId: `M${index}`,
              menuName: `관리 메뉴 ${index + 1}`,
              menuType: "SCREEN",
              url,
            })),
            meta: {},
          }),
        };
      }
      return {
        ok: false,
        json: async () => ({
          success: false,
          message: `unexpected API path: ${path}`,
        }),
      };
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    render(
      createElement(
        MemoryRouter,
        { initialEntries: ["/login"] },
        createElement(LoginPage),
      ),
    );

    fireEvent.change(screen.getByLabelText("아이디"), {
      target: { value: "admin" },
    });
    fireEvent.change(screen.getByLabelText("비밀번호"), {
      target: { value: "admin" },
    });
    fireEvent.click(screen.getByRole("button", { name: "로그인" }));

    expect(
      await screen.findByText("R09 시스템관리자 세션 생성 성공"),
    ).toBeInTheDocument();
    for (const route of requiredRoutes) {
      expect(
        screen.getAllByText((content) => content.includes(route)).length,
      ).toBeGreaterThan(0);
    }
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "/api/auth/login",
      expect.objectContaining({ method: "POST" }),
    );
  });
});
