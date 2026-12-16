import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Lightweight, dependency-free HTTP configuration for the React Native Customer App.
 * Reads ONLY public EXPO_PUBLIC_* variables. Service-role keys and payment secrets
 * must NEVER appear in client code.
 */

export const SUPABASE_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/+$/, '');
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const RAZORPAY_PUBLIC_KEY = process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID ?? '';

const CENTRAL_PROD_BACKEND_URL = 'https://biryani-heritage-takeaway-website.onrender.com';

export function resolveBackendBaseUrl(): string {
  const configured = (process.env.EXPO_PUBLIC_BACKEND_URL ?? '').trim().replace(/\/+$/, '');
  if (!configured) {
    if (typeof __DEV__ !== 'undefined' && !__DEV__) {
      return CENTRAL_PROD_BACKEND_URL;
    }
    return '';
  }
  if (
    Platform.OS === 'android' &&
    Constants.isDevice === false &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configured)
  ) {
    return configured.replace(/localhost|127\.0\.0\.1/i, '10.0.2.2');
  }
  return configured;
}

export const BACKEND_URL = resolveBackendBaseUrl();

export function isCentralBackendConfigured(): boolean {
  return Boolean(BACKEND_URL);
}

export function isBackendConfigured(): boolean {
  return Boolean(BACKEND_URL || (SUPABASE_URL && SUPABASE_ANON_KEY));
}

export function isSupabaseDirectConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export class BackendHttpError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = 'BackendHttpError';
    this.status = status;
    this.code = code;
  }
}

export async function centralBackendFetch<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
    accessToken?: string | null;
    body?: unknown;
    headers?: Record<string, string>;
  } = {}
): Promise<T> {
  const baseUrl = resolveBackendBaseUrl();
  if (!baseUrl) {
    throw new BackendHttpError(503, 'Central backend URL is not configured', 'BACKEND_UNCONFIGURED');
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.accessToken ? { Authorization: `Bearer ${options.accessToken}` } : {}),
      ...options.headers,
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await res.text();
  let parsed: Record<string, unknown> | null = null;
  if (text) {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      parsed = { message: text };
    }
  }

  if (!res.ok || (parsed && parsed.success === false)) {
    const errVal = parsed?.error;
    const message =
      typeof errVal === 'string'
        ? errVal
        : errVal && typeof errVal === 'object' && 'message' in errVal
          ? String((errVal as { message?: string }).message)
          : (parsed?.message as string | undefined) || `Request failed (${res.status})`;
    const code =
      errVal && typeof errVal === 'object' && 'code' in errVal
        ? String((errVal as { code?: string }).code)
        : undefined;
    throw new BackendHttpError(res.status, message, code);
  }

  if (parsed && 'data' in parsed) {
    return parsed.data as T;
  }
  return parsed as T;
}

export async function customerSupabaseFetch<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    accessToken?: string | null;
    body?: unknown;
    headers?: Record<string, string>;
  } = {}
): Promise<T> {
  if (!isSupabaseDirectConfigured()) {
    throw new BackendHttpError(503, 'Supabase environment is not configured');
  }

  const res = await fetch(`${SUPABASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
      ...(options.accessToken ? { Authorization: `Bearer ${options.accessToken}` } : {}),
      ...options.headers,
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { message: text };
    }
  }

  if (!res.ok) {
    const errObj = (parsed ?? {}) as { message?: string; error?: string; msg?: string };
    throw new BackendHttpError(
      res.status,
      errObj.message || errObj.error || errObj.msg || `Request failed (${res.status})`
    );
  }

  return parsed as T;
}

export async function customerRest<T>(
  query: string,
  accessToken?: string | null,
  options: { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown; prefer?: string } = {}
): Promise<T> {
  return customerSupabaseFetch<T>(`/rest/v1/${query}`, {
    method: options.method,
    accessToken,
    body: options.body,
    headers: options.prefer ? { Prefer: options.prefer } : undefined,
  });
}

export async function customerFunction<T>(
  fnName: string,
  body: unknown,
  accessToken?: string | null
): Promise<T> {
  return customerSupabaseFetch<T>(`/functions/v1/${fnName}`, {
    method: 'POST',
    accessToken,
    body,
  });
}
