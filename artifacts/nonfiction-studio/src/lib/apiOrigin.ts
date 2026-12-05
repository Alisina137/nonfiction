const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() ?? "";

function normalizeApiBaseUrl(value: string): string {
  if (!value) return "";
  const normalized = value.replace(/\/+$/, "");
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      throw new Error("unsupported protocol");
    }
    return normalized;
  } catch {
    console.error(
      `Invalid VITE_API_BASE_URL "${value}". Falling back to same-origin /api requests.`,
    );
    return "";
  }
}

const apiBaseUrl = normalizeApiBaseUrl(rawApiBaseUrl);

function withApiBase(input: RequestInfo | URL): RequestInfo | URL {
  if (!apiBaseUrl) return input;

  if (typeof input === "string") {
    if (input === "/api" || input.startsWith("/api/")) {
      return `${apiBaseUrl}${input}`;
    }
    return input;
  }

  if (input instanceof URL) {
    if (
      typeof window !== "undefined" &&
      input.origin === window.location.origin &&
      (input.pathname === "/api" || input.pathname.startsWith("/api/"))
    ) {
      return new URL(
        `${apiBaseUrl}${input.pathname}${input.search}${input.hash}`,
      );
    }
    return input;
  }

  return input;
}

/**
 * Production uses a dedicated API origin (Render) so large PDF/reference
 * payloads do not pass through Netlify Functions or proxy rewrites.
 *
 * Local development leaves VITE_API_BASE_URL unset and continues using the
 * existing Vite /api proxy to localhost:8080.
 */
export function installApiFetchBase(): void {
  if (!apiBaseUrl || typeof window === "undefined") return;

  const nativeFetch = window.fetch.bind(window);

  window.fetch = ((input: RequestInfo | URL, init?: RequestInit) =>
    nativeFetch(withApiBase(input), init)) as typeof window.fetch;
}
