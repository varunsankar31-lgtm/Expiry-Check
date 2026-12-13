import {
  getClientId,
  getLocalDateKey,
  getSavedUserApiKey,
} from './preferences';
import type { DailyQuota, ScanApiResponse } from '../types';

export interface BackendHealth {
  ok: boolean;
  scannerConfigured?: boolean;
  dailyScanLimit?: number;
}

export class ApiClientError extends Error {
  status: number;
  quota?: DailyQuota;

  constructor(message: string, status: number, quota?: DailyQuota) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.quota = quota;
  }
}

/**
 * Resolves the API base URL. Defaults to same-origin (''),
 * or reads VITE_API_BASE_URL if pointing to a separate backend host.
 */
export function getApiBaseUrl(): string {
  const configured = import.meta.env?.VITE_API_BASE_URL;
  if (typeof configured === 'string' && configured.trim()) {
    return configured.trim().replace(/\/+$/, '');
  }
  return '';
}

function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalizedPath}`;
}

function buildBaseHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Local-Date': getLocalDateKey(),
    'X-Client-Id': getClientId(),
    ...extra,
  };
  const customApiKey = getSavedUserApiKey();
  if (customApiKey) {
    headers['X-User-Api-Key'] = customApiKey;
  }
  return headers;
}

export async function checkBackendHealth(): Promise<BackendHealth> {
  const res = await fetch(buildApiUrl('/api/health'), {
    method: 'GET',
    headers: buildBaseHeaders(),
  });
  if (!res.ok) {
    throw new ApiClientError('Backend health check failed.', res.status);
  }
  return (await res.json()) as BackendHealth;
}

export async function fetchDailyQuota(): Promise<DailyQuota> {
  const res = await fetch(buildApiUrl('/api/quota'), {
    method: 'GET',
    headers: buildBaseHeaders(),
  });
  if (!res.ok) {
    throw new ApiClientError('Could not fetch daily scan quota.', res.status);
  }
  return (await res.json()) as DailyQuota;
}

export async function scanProductLabel(params: {
  imageBase64: string;
  mimeType: string;
}): Promise<ScanApiResponse> {
  const res = await fetch(buildApiUrl('/api/scan'), {
    method: 'POST',
    headers: buildBaseHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      imageBase64: params.imageBase64,
      mimeType: params.mimeType,
    }),
  });

  const rawBody = await res.text();
  let data: (ScanApiResponse & { error?: string }) | null = null;
  if (rawBody) {
    try {
      data = JSON.parse(rawBody) as ScanApiResponse & { error?: string };
    } catch {
      data = null;
    }
  }

  if (!res.ok || !data) {
    const fallbackMsg =
      res.status === 413
        ? 'Photo is too large. Move slightly closer and try again.'
        : 'Network or scanner error. Please try again.';
    throw new ApiClientError(data?.error || fallbackMsg, res.status, data?.quota);
  }

  return data;
}
