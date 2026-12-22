import { NoApiKeyError, SembleApiError } from "./semble";

/**
 * True when the API rejected our credentials, so retrying is pointless and the
 * key has to be replaced. A PDS_SCOPE_MISSING 403 is excluded: the key is
 * fine, the user's server-side session just predates a scope.
 */
export function isAuthError(error: unknown): boolean {
  return (
    error instanceof SembleApiError &&
    (error.status === 401 ||
      (error.status === 403 && !isScopeMissingError(error)))
  );
}

/**
 * True when the PDS refused the write because the user's server-side session
 * predates a newly required OAuth scope (scopes are only granted at sign-in).
 * Recovery is re-running OAuth, not replacing the API key.
 */
export function isScopeMissingError(error: unknown): boolean {
  return (
    error instanceof SembleApiError &&
    error.status === 403 &&
    isRecord(error.body) &&
    error.body.code === "PDS_SCOPE_MISSING"
  );
}

/** For a PDS_SCOPE_MISSING error: the scope the PDS demanded, when known. */
export function getMissingScope(error: unknown): string | undefined {
  const body = error instanceof SembleApiError ? error.body : undefined;
  if (!isScopeMissingError(error) || !isRecord(body)) return undefined;
  const scope = body.scope;
  return typeof scope === "string" && scope ? scope : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Turns any thrown value into human, actionable copy for the UI. Keeps raw
 * `SembleApiError (500)`-style messages out of the interface and gives the user
 * a hint at what to do (reconnect, wait, check the connection).
 *
 * Returns undefined for a PDS_SCOPE_MISSING rejection: the reconnect notice at
 * the top of the UI owns that error, so inline error text renders nothing.
 */
export function describeError(error: unknown): string | undefined {
  if (isOffline(error)) {
    return "You appear to be offline. Check your connection and try again.";
  }

  if (error instanceof NoApiKeyError) {
    return "Sign in to Semble to continue.";
  }

  // Handled by the reconnect notice at the top of the UI, not inline text.
  if (isScopeMissingError(error)) {
    return undefined;
  }

  if (isAuthError(error)) {
    return "Your API key was rejected — reconnect in settings.";
  }

  if (error instanceof SembleApiError) {
    if (error.status === 429) {
      return "You're going a bit fast — wait a moment and try again.";
    }
    if (error.status >= 500) {
      return "Semble is having trouble right now. Try again shortly.";
    }
    // Other 4xx (e.g. a validation rejection): the server's own message is
    // usually specific and actionable, so prefer it over the generic copy.
    const serverMessage = apiErrorMessage(error.body);
    if (serverMessage) return serverMessage;
  }

  return "Something went wrong. Please try again.";
}

/**
 * Copy for a failed API key check. Blames the key only when the server refused
 * it; an outage or a dropped connection says so instead.
 */
export function describeApiKeyError(error: unknown, key: string): string {
  const rejected = "That API key didn't work. Check it and try again.";
  // Characters a header can't carry make fetch() throw a TypeError, which would
  // otherwise read as being offline.
  if (/[^\x21-\x7e]/.test(key)) return rejected;
  if (
    error instanceof SembleApiError &&
    error.status < 500 &&
    error.status !== 429
  ) {
    return rejected;
  }
  return describeError(error) ?? rejected;
}

/** Pulls a `{ message }` string out of an API error body, when present. */
function apiErrorMessage(body: unknown): string | undefined {
  if (body && typeof body === "object" && "message" in body) {
    const message = (body as { message: unknown }).message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return undefined;
}

/** Detects a dropped connection: the browser flag or a fetch network failure. */
function isOffline(error: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return true;
  }
  // fetch() rejects with a TypeError ("Failed to fetch") when the network is
  // unreachable — distinct from the API returning an error status.
  return error instanceof TypeError && /fetch|network/i.test(error.message);
}
