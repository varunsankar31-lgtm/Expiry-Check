/**
 * FILE: server/03_limits_and_keys/quotaStore.ts
 * ROLE: Tracks per-user daily scan quotas with local-midnight resets behind a pluggable store interface.
 * USED BY: server/04_routes/quotaRoute.ts, server/04_routes/scanRoute.ts
 * DEPENDS ON: server/01_core/runtimeConfig.ts
 */

import type { Request } from 'express';
import { DAILY_SCAN_LIMIT } from '../01_core/runtimeConfig.ts';

export interface QuotaSnapshot {
  limit: number;
  used: number;
  remaining: number;
  dateKey: string;
}

export interface QuotaStore {
  getUsage(clientKey: string): Promise<number> | number;
  incrementUsage(clientKey: string, keepDates: Set<string>): Promise<number> | number;
}

class InMemoryQuotaStore implements QuotaStore {
  private readonly usageMap = new Map<string, number>();

  getUsage(clientKey: string): number {
    return this.usageMap.get(clientKey) ?? 0;
  }

  incrementUsage(clientKey: string, keepDates: Set<string>): number {
    for (const existingKey of this.usageMap.keys()) {
      const keyDate = existingKey.slice(existingKey.lastIndexOf('::') + 2);
      if (!keepDates.has(keyDate)) {
        this.usageMap.delete(existingKey);
      }
    }
    const nextUsed = (this.usageMap.get(clientKey) ?? 0) + 1;
    this.usageMap.set(clientKey, nextUsed);
    return nextUsed;
  }
}

let activeQuotaStore: QuotaStore = new InMemoryQuotaStore();

export function setQuotaStore(store: QuotaStore): void {
  activeQuotaStore = store;
}

function getUtcDateKey(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return d.toISOString().slice(0, 10);
}

export function resolveLocalDateKey(req: Request): string {
  const headerVal = req.headers['x-local-date'];
  const candidate =
    (Array.isArray(headerVal) ? headerVal[0] : headerVal)?.trim() || '';

  if (/^\d{4}-\d{2}-\d{2}$/.test(candidate)) {
    const validDates = new Set([
      getUtcDateKey(-1),
      getUtcDateKey(0),
      getUtcDateKey(1),
    ]);
    if (validDates.has(candidate)) {
      return candidate;
    }
  }
  return getUtcDateKey(0);
}

export function getClientKey(req: Request, dateKey: string): string {
  const clientHeader = req.headers['x-client-id'];
  const rawClientId =
    (Array.isArray(clientHeader) ? clientHeader[0] : clientHeader)?.trim() || '';

  if (/^[a-zA-Z0-9_-]{8,64}$/.test(rawClientId)) {
    return `cid:${rawClientId}::${dateKey}`;
  }

  const forwarded = req.headers['x-forwarded-for'];
  const rawIp =
    typeof forwarded === 'string'
      ? forwarded.split(',')[0]?.trim()
      : Array.isArray(forwarded)
        ? forwarded[0]?.trim()
        : req.ip || req.socket?.remoteAddress || 'local';

  return `ip:${rawIp || 'local'}::${dateKey}`;
}

export async function getQuotaSnapshot(req: Request): Promise<QuotaSnapshot> {
  const dateKey = resolveLocalDateKey(req);
  const key = getClientKey(req, dateKey);
  const used = await activeQuotaStore.getUsage(key);
  return {
    limit: DAILY_SCAN_LIMIT,
    used,
    remaining: Math.max(0, DAILY_SCAN_LIMIT - used),
    dateKey,
  };
}

export async function incrementDailyUsage(req: Request): Promise<QuotaSnapshot> {
  const dateKey = resolveLocalDateKey(req);
  const keepDates = new Set([
    getUtcDateKey(-1),
    getUtcDateKey(0),
    getUtcDateKey(1),
    dateKey,
  ]);
  const key = getClientKey(req, dateKey);
  const nextUsed = await activeQuotaStore.incrementUsage(key, keepDates);
  return {
    limit: DAILY_SCAN_LIMIT,
    used: nextUsed,
    remaining: Math.max(0, DAILY_SCAN_LIMIT - nextUsed),
    dateKey,
  };
}
