import { createSembleClient, type SembleClient } from "@semble.so/api";
import { storage } from "wxt/utils/storage";
import { browser } from "wxt/browser";

/**
 * The Semble API key, persisted in extension storage. Users set it at runtime
 * via the popup sign-in form or the options page.
 */
const apiKeyItem = storage.defineItem<string | null>("local:sembleApiKey", {
  fallback: null,
});

/** Thrown when no API key has been configured. */
export class NoApiKeyError extends Error {
  constructor() {
    super("No Semble API key configured.");
    this.name = "NoApiKeyError";
  }
}

/** Thrown when a Semble API call returns a non-200 status. */
export class SembleApiError extends Error {
  status: number;
  body: unknown;
  constructor(status: number, body: unknown) {
    super(`Semble API error (${status})`);
    this.name = "SembleApiError";
    this.status = status;
    this.body = body;
  }
}

/**
 * In-memory copy of the stored key so `getApiKey()` can stay synchronous
 * (it's read in render-time `enabled:` flags). Loaded before React renders
 * via {@link initApiKey} and kept fresh by a storage watcher.
 */
let cachedApiKey: string | undefined;
let client: SembleClient | undefined;
const listeners = new Set<() => void>();

/** Identifies this extension to the API (the SDK's `client` option). */
const CLIENT_ID = "semble-extension-v104";

function setCachedKey(next: string | undefined) {
  if (next === cachedApiKey) return;
  cachedApiKey = next;
  client = undefined; // never reuse a client built with the old key
  for (const listener of listeners) listener();
}

const devKeySeededItem = storage.defineItem<boolean>("local:devApiKeySeeded", {
  fallback: false,
});

/**
 * Dev builds only. This stores `VITE_SEMBLE_API_KEY` as the API key, once,
 * when no key is stored. Logging out later stays logged out. Vite drops the
 * branch from production builds, so the key never ships.
 */
async function seedDevApiKey(): Promise<void> {
  if (!import.meta.env.DEV) return;
  const devKey = import.meta.env.VITE_SEMBLE_API_KEY;
  if (!devKey || (await devKeySeededItem.getValue())) return;
  if (!(await apiKeyItem.getValue())) await apiKeyItem.setValue(devKey);
  await devKeySeededItem.setValue(true);
}

let initPromise: Promise<void> | undefined;

/**
 * Loads the stored key into the in-memory cache and starts watching storage
 * for changes (e.g. the key being set/cleared from another extension page).
 * Must be awaited before rendering React. Idempotent.
 */
export function initApiKey(): Promise<void> {
  return (initPromise ??= (async () => {
    if (isViaBackground) return initSessionViaBackground();
    await seedDevApiKey();
    setCachedKey((await apiKeyItem.getValue()) ?? undefined);
    apiKeyItem.watch((value) => setCachedKey(value ?? undefined));
  })());
}

/** Whether a key is set: in a content script, whether the background has one. */
export function hasApiKey(): boolean {
  return isViaBackground ? isSignedInViaBackground : !!getApiKey();
}

/** Subscribes to API key changes. Returns an unsubscribe function. */
export function subscribeApiKey(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getApiKey(): string | undefined {
  return cachedApiKey && cachedApiKey.length > 0 ? cachedApiKey : undefined;
}

/** Persists the API key. The storage watcher updates other open pages. */
export async function setApiKey(key: string): Promise<void> {
  setCachedKey(key); // update this context immediately; watch converges
  await apiKeyItem.setValue(key);
}

/** Clears the stored API key (logout). */
export async function clearApiKey(): Promise<void> {
  setCachedKey(undefined);
  await apiKeyItem.removeValue();
}

/**
 * Base URL for direct (non-SDK) API calls — the SDK keeps its default private,
 * so this mirrors it; `VITE_SEMBLE_API_URL` overrides both.
 */
export function getApiBaseUrl(): string {
  return import.meta.env.VITE_SEMBLE_API_URL ?? "https://api.semble.so/xrpc";
}

/**
 * Full URL for an xrpc endpoint NSID (e.g. `network.cosmik.card.getAnnotation`)
 * on the configured base — tolerates a trailing slash in the override, unlike
 * plain concatenation.
 */
export function xrpcUrl(nsid: string): string {
  return `${getApiBaseUrl().replace(/\/+$/, "")}/${nsid}`;
}

/**
 * The shared `@semble.so/api` client. Throws {@link NoApiKeyError} if no key
 * is configured.
 */
export function getClient(): SembleClient {
  if (isViaBackground) return backgroundClient;
  const apiKey = getApiKey();
  if (!apiKey) throw new NoApiKeyError();
  return (client ??= createSembleClient({
    apiKey,
    client: CLIENT_ID,
    baseUrl: getApiBaseUrl(),
  }));
}

/**
 * A throwaway client for a candidate key that hasn't been persisted yet
 * (used to validate a key before saving it).
 */
export function createClientFor(apiKey: string): SembleClient {
  return createSembleClient({
    apiKey,
    client: CLIENT_ID,
    baseUrl: getApiBaseUrl(),
  });
}

/**
 * Awaits a client call and returns the response body. The client types only
 * declare the 200 response, but at runtime any status comes back as a plain
 * `{ status, body }` result — treat the whole 2xx range as success (e.g.
 * createConnection returns 201) and convert the rest to {@link SembleApiError}.
 */
export async function unwrap<T>(
  call: Promise<{ status: number; body: T }>,
): Promise<T> {
  const res = await call;
  if (res.status < 200 || res.status >= 300) {
    throw new SembleApiError(res.status, res.body);
  }
  return res.body;
}

/**
 * Shared transport for direct (non-SDK) calls to endpoints the SDK doesn't
 * expose yet — same base URL and headers the SDK sends. Non-2xx responses
 * become {@link SembleApiError} (and network failures stay TypeErrors), so
 * the shared error handling (scope-missing notice, describeError) applies.
 */
async function xrpcFetch(nsid: string, init: XrpcInit): Promise<unknown> {
  if (isViaBackground) return callBackground({ kind: "xrpc", nsid, init });
  const apiKey = getApiKey();
  if (!apiKey) throw new NoApiKeyError();
  const res = await fetch(xrpcUrl(nsid), {
    ...init,
    headers: {
      "x-api-key": apiKey,
      "x-semble-client": CLIENT_ID,
      ...init.headers,
    },
  });
  // Error bodies are JSON ({ message }, sometimes { code, scope }); the
  // best-effort parse keeps a non-JSON failure from masking the status.
  const body = await res.json().catch(() => undefined);
  if (!res.ok) throw new SembleApiError(res.status, body);
  return body;
}

/**
 * GETs an xrpc endpoint the SDK doesn't expose yet. `undefined`/`null` params
 * are omitted; array params repeat as `key[]`.
 */
export async function xrpcGet<T>(
  nsid: string,
  query?: Record<string, unknown>,
): Promise<T> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) {
      // `key[]` so the server's extended query parser yields an array even
      // for one item — a bare repeated `key` with a single value parses as a
      // string, which the contract's z.array() rejects with a 400.
      for (const item of value) params.append(`${key}[]`, String(item));
    } else {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return xrpcFetch(qs ? `${nsid}?${qs}` : nsid, { method: "GET" }) as Promise<T>;
}

/** POSTs an xrpc endpoint the SDK doesn't expose yet, with a JSON body. */
export async function xrpcPost<T>(nsid: string, body?: unknown): Promise<T> {
  return xrpcFetch(nsid, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body ?? {}),
  }) as Promise<T>;
}

// -- Calls made on a content script's behalf --------------------------------

/** What {@link xrpcFetch} sends: plain data, so it can cross a message. */
interface XrpcInit {
  method: "GET" | "POST";
  headers?: Record<string, string>;
  body?: string;
}

/**
 * Runtime message carrying an API call from a content script to the
 * background, which holds the client and makes the call.
 */
export const SEMBLE_RPC_MESSAGE = "semble:rpc";

type RpcCall =
  | { kind: "xrpc"; nsid: string; init: XrpcInit }
  /** A client method, by its group and name (e.g. cards.removeFromLibrary). */
  | { kind: "client"; group: string; method: string; args: unknown[] };

export interface SembleRpcMessage {
  type: typeof SEMBLE_RPC_MESSAGE;
  call: RpcCall;
}

/** Errors cross the message as data and are rebuilt on the other side. */
type RpcError =
  | { name: "SembleApiError"; status: number; body: unknown }
  | { name: "NoApiKeyError" }
  /** A failed fetch, which reads as offline */
  | { name: "TypeError"; message: string }
  | { name: "Error"; message: string };

export type SembleRpcResponse =
  | { ok: true; value: unknown }
  | { ok: false; error: RpcError };

let isViaBackground = false;
let isSignedInViaBackground = false;

/**
 * Sends every API call through the background from now on, for a content
 * script: its own requests would carry the page's origin. The lib functions
 * and query hooks work unchanged on top. Call before {@link initApiKey}: the
 * key then stays in the background, and this context only learns whether
 * there is one, so it never sits in the page's process.
 */
export function routeThroughBackground(): void {
  isViaBackground = true;
}

/** Asks the background whether there's a key: `{ signedIn }` comes back. */
export const SEMBLE_SESSION_MESSAGE = "semble:session";
/**
 * Sent to tabs whenever the key changes, signing in, out, or into another
 * account, so content scripts drop what they fetched for the old one.
 */
export const SEMBLE_SESSION_CHANGED_MESSAGE = "semble:session-changed";

export interface SembleSessionChange {
  type: typeof SEMBLE_SESSION_CHANGED_MESSAGE;
  signedIn: boolean;
}

async function initSessionViaBackground(): Promise<void> {
  browser.runtime.onMessage.addListener((message) => {
    if (message?.type !== SEMBLE_SESSION_CHANGED_MESSAGE) return;
    isSignedInViaBackground = (message as SembleSessionChange).signedIn;
    // Every change, not only signed-in flips: another account is a change
    for (const listener of listeners) listener();
  });
  try {
    const response = (await browser.runtime.sendMessage({
      type: SEMBLE_SESSION_MESSAGE,
    })) as { signedIn?: boolean } | undefined;
    isSignedInViaBackground = !!response?.signedIn;
  } catch {
    // The extension reloaded under the page: nothing can be fetched anyway
    isSignedInViaBackground = false;
  }
}

async function callBackground(call: RpcCall): Promise<unknown> {
  const message: SembleRpcMessage = { type: SEMBLE_RPC_MESSAGE, call };
  let response: SembleRpcResponse | undefined;
  try {
    response = await browser.runtime.sendMessage(message);
  } catch {
    // The extension reloaded under the page; reads as a dropped connection
    throw new TypeError("Failed to fetch: the extension is unreachable");
  }
  if (!response) throw new TypeError("Failed to fetch: no response");
  if (response.ok) return response.value;
  const error = response.error;
  if (error.name === "SembleApiError") {
    throw new SembleApiError(error.status, error.body);
  }
  if (error.name === "NoApiKeyError") throw new NoApiKeyError();
  // Only a failed fetch comes back as one, which describeError reads as
  // offline; anything else is a plain error, so a bug doesn't pose as one
  if (error.name === "TypeError") throw new TypeError(error.message);
  throw new Error(error.message);
}

/** A client whose methods each make their call in the background. */
const backgroundClient = new Proxy({} as SembleClient, {
  get: (_target, group) =>
    new Proxy(
      {},
      {
        get: (_inner, method) =>
          (...args: unknown[]) =>
            callBackground({
              kind: "client",
              group: String(group),
              method: String(method),
              args,
            }),
      },
    ),
});

/** Makes a content script's call in the background; errors become data. */
export async function handleSembleRpc(
  message: SembleRpcMessage,
): Promise<SembleRpcResponse> {
  const call = message.call;
  try {
    if (call.kind === "xrpc") {
      return { ok: true, value: await xrpcFetch(call.nsid, call.init) };
    }
    const group = (getClient() as unknown as Record<string, unknown>)[
      call.group
    ];
    const method =
      group && Object.hasOwn(group, call.method)
        ? (group as Record<string, unknown>)[call.method]
        : undefined;
    if (typeof method !== "function") {
      return {
        ok: false,
        error: {
          name: "Error",
          message: `No client method ${call.group}.${call.method}`,
        },
      };
    }
    // Client methods resolve { status, body } for any status, as data. Only
    // those two cross back: the result's Headers can't be cloned, and Firefox
    // clones messages, so the reply would never arrive
    const result = (await method.apply(group, call.args)) as {
      status: number;
      body: unknown;
    };
    return { ok: true, value: { status: result.status, body: result.body } };
  } catch (error) {
    if (error instanceof SembleApiError) {
      return {
        ok: false,
        error: { name: "SembleApiError", status: error.status, body: error.body },
      };
    }
    if (error instanceof NoApiKeyError) {
      return { ok: false, error: { name: "NoApiKeyError" } };
    }
    return {
      ok: false,
      error: {
        name: error instanceof TypeError ? "TypeError" : "Error",
        message: error instanceof Error ? error.message : String(error),
      },
    };
  }
}
