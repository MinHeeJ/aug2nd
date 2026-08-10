import { describe, expect, it, vi } from "vitest";
import { api } from "../api/client";

describe("api client", () => {
  it("uses only relative /api paths and rejects localhost or service names", async () => {
    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({ success: true, data: { ok: true }, meta: {} }),
    })) as any;
    await api("/api/health");
    expect(globalThis.fetch).toHaveBeenCalledWith(
      "/api/health",
      expect.any(Object),
    );
    await expect(
      api(`http://localhost${":8080/api/health"}`),
    ).rejects.toThrow();
    await expect(api("/backend:8080/api/health")).rejects.toThrow();
  });
});
