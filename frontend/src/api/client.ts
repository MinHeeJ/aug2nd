export type ApiEnvelope<T> = {
  success: true;
  data: T;
  meta: Record<string, unknown>;
};
export type ApiError = {
  success: false;
  message: string;
  fields?: Record<string, string>;
  meta?: Record<string, unknown>;
};

const assertRelativeApiPath = (path: string) => {
  if (!path.startsWith("/api/"))
    throw new Error("API path must start with /api/");
  if (
    /^https?:\/\//.test(path) ||
    path.includes("localhost") ||
    path.includes("backend:")
  )
    throw new Error("Absolute API URL is not allowed");
};

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  assertRelativeApiPath(path);
  const response = await fetch(path, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
    ...options,
  });
  const payload = await response
    .json()
    .catch(() => ({ success: false, message: "응답을 읽을 수 없습니다." }));
  if (!response.ok || payload.success === false) throw payload as ApiError;
  return (payload as ApiEnvelope<T>).data;
}

export const toQuery = (params: Record<string, string | undefined>) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) q.set(key, value);
  });
  const text = q.toString();
  return text ? `?${text}` : "";
};
