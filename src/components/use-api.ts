"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/components/api-client";

/** Load a route and hold its answer: undefined while loading, null if it failed. */
export function useApi<T extends object>(url: string, fail?: string | null): [Partial<T> | null | undefined, () => Promise<void>] {
  const [data, setData] = useState<Partial<T> | null>();
  const reload = useCallback(() => api<T>(url, { fail }).then(setData), [url, fail]);
  useEffect(() => void reload(), [reload]);
  return [data, reload];
}
