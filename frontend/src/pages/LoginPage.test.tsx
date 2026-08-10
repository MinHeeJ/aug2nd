import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LoginPage } from "./LoginPage";

describe("LoginPage", () => {
  it("renders Korean login form and hides admin links before authentication", () => {
    render(<LoginPage />);
    expect(screen.getByText("로그인")).toBeInTheDocument();
    expect(
      screen.queryByText(/사용자 관리 \/admin\/users\/search/),
    ).not.toBeInTheDocument();
  });
});
