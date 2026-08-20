import { getPreferenceValues } from "@raycast/api";

function parseCustomHeaders(value?: string): Record<string, string> {
  if (!value?.trim()) return {};

  const input = value.trim();
  let parsed: Record<string, unknown>;
  if (input.startsWith("{") || input.startsWith("[")) {
    let json: unknown;
    try {
      json = JSON.parse(input);
    } catch {
      throw new Error('Custom HTTP Headers must be valid JSON, for example {"X-Custom-Header":"value"}');
    }
    if (typeof json !== "object" || json === null || Array.isArray(json)) {
      throw new Error("Custom HTTP Headers JSON must be an object");
    }
    parsed = json as Record<string, unknown>;
  } else {
    const separator = input.indexOf(":");
    if (separator <= 0) {
      throw new Error('Use a JSON object or the simple format "Header-Name: value"');
    }
    parsed = { [input.slice(0, separator).trim()]: input.slice(separator + 1).trim() };
  }

  const headers = new Headers();
  for (const [name, headerValue] of Object.entries(parsed)) {
    if (!name.trim() || typeof headerValue !== "string") {
      throw new Error("Custom HTTP Headers must contain non-empty header names and string values");
    }
    if (name.toLowerCase() === "authorization") {
      throw new Error("The Authorization header is managed by the Karakeep extension");
    }

    try {
      headers.set(name, headerValue);
    } catch {
      throw new Error(`Invalid custom HTTP header: ${name}`);
    }
  }

  return Object.fromEntries(headers.entries());
}

export function getAuthenticatedHeaders(
  apiKey: string,
  customHeaders: Record<string, string>,
  requestHeaders: Record<string, string> = {},
): Headers {
  const headers = new Headers(customHeaders);
  for (const [name, value] of Object.entries(requestHeaders)) {
    headers.set(name, value);
  }
  headers.set("Authorization", `Bearer ${apiKey}`);
  return headers;
}

export async function getApiConfig() {
  const preferences = getPreferenceValues<Preferences>();
  const { apiUrl, apiKey, customHeaders } = preferences;
  if (!apiUrl || !apiKey) {
    throw new Error("API configuration is not initialized");
  }
  return { apiUrl, apiKey, customHeaders: parseCustomHeaders(customHeaders) };
}
