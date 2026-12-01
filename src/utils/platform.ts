export function isNativeCapacitorApp(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } })
    .Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

export async function fetchIptvResource(url: string): Promise<Response> {
  if (isNativeCapacitorApp()) {
    // Inside Capacitor Android APK, CapacitorHttp intercepts fetch natively without browser CORS
    return fetch(url);
  }
  return fetch(`/api/proxy?url=${encodeURIComponent(url)}`);
}
