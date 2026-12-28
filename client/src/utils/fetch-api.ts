type NextFetchRequestConfig = {
  revalidate?: number | false;
  tags?: string[];
};

interface FetchAPIOptions {
  method: "GET" | "POST" | "PUT" | "DELETE";
  authToken?: string;
  headers?: Record<string, string>;
  body?: Record<string, unknown>;
  next?: NextFetchRequestConfig;
  cache?: RequestCache;
}

export async function fetchAPI(url: string, options: FetchAPIOptions) {
  const { method, authToken, headers, body, next, cache } = options;

  const init: RequestInit & { next?: NextFetchRequestConfig } = {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(authToken && { Authorization: `Bearer ${authToken}` }),
      ...headers,
    },
    ...(body && { body: JSON.stringify(body) }),
    ...(next && { next }),
    ...(cache && { cache }),
  };

  try {
    const response = await fetch(url, init);
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      const json = await response.json();
      if (response.ok) return json;
      // include parsed body for better diagnostics
      return { status: response.status, statusText: response.statusText, body: json };
    } else {
      const text = await response.text();
      if (response.ok) {
        // return raw text for non-JSON successful responses
        return { body: text };
      }
      return { status: response.status, statusText: response.statusText, body: text };
    }
  } catch (error) {
    // undici hides the network error in `cause` ("fetch failed" alone says nothing)
    console.error(`Error ${method} ${url}:`, error, (error as { cause?: unknown }).cause);
    return null;
  }
}
