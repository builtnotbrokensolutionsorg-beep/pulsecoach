export type Subscription = { endpoint: string; keys: { p256dh: string; auth: string } };

// The server posts to whatever address is saved, so only the phone makers' push services are allowed.
const PUSH_HOSTS = ["fcm.googleapis.com", "push.apple.com", "push.services.mozilla.com", "notify.windows.com"];
const KEY = /^[A-Za-z0-9_+/=-]{10,200}$/;

export function parseSubscription(value: unknown): Subscription | null {
  const { endpoint, keys } = (value ?? {}) as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  if (typeof endpoint !== "string" || endpoint.length > 1000) return null;
  const url = URL.parse(endpoint);
  if (!url || url.protocol !== "https:" || url.port) return null;
  if (!PUSH_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`))) return null;
  const { p256dh, auth } = keys ?? {};
  if (typeof p256dh !== "string" || typeof auth !== "string" || !KEY.test(p256dh) || !KEY.test(auth)) return null;
  return { endpoint, keys: { p256dh, auth } };
}
