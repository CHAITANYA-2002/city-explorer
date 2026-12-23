import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    // Prefer the API's JSON error message, fall back to raw text.
    const text = (await res.text()) || res.statusText;
    let message = text;
    try {
      const parsed = JSON.parse(text);
      message = parsed?.error || parsed?.message || text;
    } catch {
      // Not JSON — keep the raw text.
    }
    throw new Error(`${res.status}: ${message}`);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  const res = await fetch(url, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return res;
}

/**
 * Builds the request URL from the query key. The first segment is the path;
 * a trailing plain object becomes the query string, so keys like
 * ["/api/locations", { cityId }] stay cacheable without a custom queryFn.
 */
function urlFromQueryKey(queryKey: readonly unknown[]): string {
  const segments: string[] = [];
  let search = "";

  for (const part of queryKey) {
    if (typeof part === "string" || typeof part === "number") {
      segments.push(String(part));
    } else if (part && typeof part === "object") {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(part as Record<string, unknown>)) {
        if (value !== undefined && value !== null && value !== "") {
          params.set(key, String(value));
        }
      }
      const qs = params.toString();
      if (qs) search = `?${qs}`;
    }
  }

  return segments.join("/").replace(/(?<!:)\/{2,}/g, "/") + search;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey, signal }) => {
    const res = await fetch(urlFromQueryKey(queryKey), {
      credentials: "include",
      signal,
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      // Catalogue data is static per deploy, but not forever — a stale-forever
      // cache means a hard reload is the only way to pick up new content.
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      // One retry covers a transient network blip without stalling the UI.
      retry: 1,
      retryDelay: 1000,
    },
    mutations: {
      retry: false,
    },
  },
});
