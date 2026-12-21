import axios from 'axios';

export const api = axios.create({
  // Same-origin by default: Next rewrites /api/* to the backend (see next.config.ts),
  // which keeps the HTTP-only auth cookie first-party.
  baseURL: process.env.NEXT_PUBLIC_API_URL || '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const SERVER_UNAVAILABLE_MESSAGE =
  "Can't reach the ProjectFlow server. Check that the backend is running, then try again.";

/**
 * True when the request never got an answer from the API itself: no response
 * at all, a gateway error, or the Next.js proxy's own plain-text 500 (what it
 * returns when the backend is down). The API's own errors are always JSON with
 * a `message`, so they are never mistaken for an outage — in particular a 401
 * still means "signed out".
 */
export function isServerUnavailable(err: unknown): boolean {
  if (!axios.isAxiosError(err)) return false;
  const res = err.response;
  if (!res) return true;
  if (res.status === 502 || res.status === 503 || res.status === 504) return true;
  const fromApi = typeof res.data === 'object' && res.data !== null && 'message' in res.data;
  return res.status >= 500 && !fromApi;
}

// Screens that fall back to `err.message` would otherwise show axios's
// "Request failed with status code 500" during an outage.
api.interceptors.response.use(undefined, (err) => {
  if (isServerUnavailable(err)) err.message = SERVER_UNAVAILABLE_MESSAGE;
  return Promise.reject(err);
});

/** The message to show for a failed request: the API's own, or an outage notice. */
export function apiErrorMessage(err: unknown, fallback: string): string {
  if (isServerUnavailable(err)) return SERVER_UNAVAILABLE_MESSAGE;
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string; error?: string } | undefined;
    return data?.message || data?.error || fallback;
  }
  return fallback;
}
