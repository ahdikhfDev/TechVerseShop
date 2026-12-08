export class ApiError extends Error {
  code: string;
  details?: Array<{ field: string; message: string }>;
  status: number;

  constructor(message: string, options: { code?: string; details?: Array<{ field: string; message: string }>; status?: number } = {}) {
    super(message);
    this.name = "ApiError";
    this.code = options.code ?? "INTERNAL_ERROR";
    this.details = options.details;
    this.status = options.status ?? 500;
  }
}

function csrfToken(): string {
  return decodeURIComponent(
    document.cookie
      .split("; ")
      .find((row) => row.startsWith("tv_csrf="))
      ?.split("=")[1] ?? "",
  );
}

export async function apiFetch<T>(
  url: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    headers?: Record<string, string>;
  } = {},
): Promise<T> {
  const headers: Record<string, string> = { ...options.headers };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  const csrf = csrfToken();
  if (csrf) headers["x-csrf-token"] = csrf;

  const response = await fetch(url, {
    method: options.method ?? (options.body ? "POST" : "GET"),
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(payload?.error?.message ?? "Terjadi kesalahan. Coba lagi.", {
      code: payload?.error?.code,
      details: payload?.error?.details,
      status: response.status,
    });
  }
  return (payload?.data ?? payload) as T;
}
