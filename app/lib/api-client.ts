import { API_BASE_URL, normalizeApiBaseUrl } from "@/app/config";

export type ApiRoute = `/v1${string}` | `/api/v1${string}` | `v1${string}` | `api/v1${string}`;

export interface ApiRequestOptions extends Omit<RequestInit, "body" | "headers"> {
  /** Explicit token lets customer/admin and technician auth remain separate. */
  token?: string | null;
  headers?: HeadersInit;
  /** Plain objects and arrays are JSON encoded; FormData and strings pass through. */
  body?: unknown;
}

export class ApiError extends Error {
  readonly status: number;
  readonly payload: unknown;

  constructor(message: string, status: number, payload?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

/** Build a route URL from either a versioned or unversioned configured base. */
export function buildApiUrl(apiBaseUrl: string, route: string): string {
  return `${normalizeApiBaseUrl(apiBaseUrl)}${normalizeRoute(route)}`;
}

/** Fetch either `/v1/...` or `/api/v1/...` using the configured backend host. */
export async function apiFetch<T = unknown>(
  route: ApiRoute | string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const url = buildApiUrl(API_BASE_URL, route);
  const headers = new Headers(options.headers);
  const { token, body, ...requestOptions } = options;

  if (token) headers.set("Authorization", `Bearer ${token}`);

  let requestBody: BodyInit | undefined;
  if (body !== undefined && body !== null) {
    if (isRawBody(body)) {
      requestBody = body;
    } else {
      requestBody = JSON.stringify(body);
      if (!headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }
    }
  }

  const response = await fetch(url, {
    ...requestOptions,
    headers,
    body: requestBody,
  });
  const payload = await readResponse(response);

  if (!response.ok) {
    throw new ApiError(getErrorMessage(payload, response.statusText), response.status, payload);
  }

  return payload as T;
}

function normalizeRoute(route: string): string {
  const path = route.startsWith("/") ? route : `/${route}`;
  if (!/^\/(?:api\/)?v1(?:\/|\?|$)/i.test(path)) {
    throw new TypeError("API route must start with /v1 or /api/v1");
  }
  return path;
}

function isRawBody(body: unknown): body is BodyInit {
  return (
    typeof body === "string" ||
    (typeof FormData !== "undefined" && body instanceof FormData) ||
    (typeof Blob !== "undefined" && body instanceof Blob) ||
    (typeof URLSearchParams !== "undefined" && body instanceof URLSearchParams) ||
    (typeof ArrayBuffer !== "undefined" && body instanceof ArrayBuffer) ||
    (typeof ReadableStream !== "undefined" && body instanceof ReadableStream)
  );
}

async function readResponse(response: Response): Promise<unknown> {
  if (response.status === 204) return undefined;
  const text = await response.text();
  if (!text) return undefined;

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function getErrorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object" && "message" in payload) {
    const message = (payload as { message?: unknown }).message;
    if (typeof message === "string") return message;
    if (Array.isArray(message)) return message.filter((part) => typeof part === "string").join(", ");
  }
  return fallback || "API request failed";
}
