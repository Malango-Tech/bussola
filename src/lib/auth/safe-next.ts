const HERE = "http://here.invalid";

/**
 * Where to go after signing in, if it is on this site.
 *
 * `next` arrives in a URL, so anyone can choose it, and it is followed right
 * after a password was typed. Parsed the way a browser would, because
 * `//evil.example` and `/\evil.example` both leave the site.
 */
export function safeNext(value: string | string[] | null | undefined): string | null {
  if (typeof value !== "string" || !value.startsWith("/")) return null;
  try {
    const url = new URL(value, HERE);
    return url.origin === HERE ? url.pathname + url.search + url.hash : null;
  } catch {
    return null;
  }
}
