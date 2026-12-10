import { useEffect, useState } from "react";
import { ApiError, apiFetch } from "../../lib/api-client";
import type { QueryValue } from "../../lib/api-client";

export function useVisitorRequest<T>(
  path: string,
  query: Record<string, QueryValue> = {},
) {
  const queryKey = JSON.stringify(query);
  const [attempt, setAttempt] = useState(0);
  const [response, setResponse] = useState<{
    path: string;
    queryKey: string;
    attempt: number;
    data?: T;
    error?: string;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<T>(path, {
      query: JSON.parse(queryKey),
      signal: controller.signal,
    })
      .then((data) => {
        if (!controller.signal.aborted)
          setResponse({ path, queryKey, attempt, data });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setResponse({
            path,
            queryKey,
            attempt,
            error:
              error instanceof ApiError
                ? error.message
                : "The request could not be completed.",
          });
        }
      });
    return () => controller.abort();
  }, [path, queryKey, attempt]);

  const current =
    response?.path === path &&
    response.queryKey === queryKey &&
    response.attempt === attempt
      ? response
      : null;
  return [current, () => setAttempt((value) => value + 1)] as const;
}
