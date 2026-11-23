// Change EXPO_PUBLIC_API_BASE_URL in your environment when the laptop IP changes.
// Fallback below is the last working development IP.
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://10.186.185.178:8000';
