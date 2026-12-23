import { toast } from "sonner";

type Body<T> = Partial<T> & { error?: string };

/**
 * Read a response body without letting a bad one throw. Routes answer JSON,
 * `{ error }` included, but a proxy's HTML page or an empty 204 has none.
 */
async function readJson<T extends object>(res: Response): Promise<Body<T>> {
  try {
    const body: unknown = await res.json();
    return body && typeof body === "object" ? (body as Body<T>) : {};
  } catch {
    return {};
  }
}

/**
 * Call one of our routes. A failure is explained in a toast, in the server's
 * own words when it has some, and answered with null; `fail: null` is silent.
 */
export async function api<T extends object = object>(
  url: string,
  { method, body, fail = "Something went wrong. Try again." }: {
    method?: "POST" | "PUT" | "PATCH" | "DELETE";
    body?: unknown;
    fail?: string | null;
  } = {},
): Promise<Body<T> | null> {
  const init = body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
  try {
    const res = await fetch(url, method && { method, ...init });
    const json = await readJson<T>(res);
    if (res.ok) return json;
    if (fail !== null) toast.error(json.error || fail);
  } catch {
    // Offline, or the request was cut off.
    if (fail !== null) toast.error(fail);
  }
  return null;
}

/** "1 widget", "3 widgets". */
export const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;
