// Minimal zero-dependency TypeScript client for Squaremetry Public API v1 + webhook HMAC verification.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const SQUAREMETRY_API_BASE = 'https://api.squaremetry.com/public/v1';
export const SQUAREMETRY_API_VERSION = '2026-11-01';

export type NormId =
  | 'nl-meetinstructie-2019-07'
  | 'us-ansi-z765-2021'
  | 'de-woflv-2004'
  | 'es-rd515-1989'
  | 'fr-carrez-1996'
  | 'fr-boutin-2009'
  | 'ca-ab-rms-2024'
  | 'it-superficie-commerciale'
  | 'none';

export interface RoomInput {
  readonly name: string;
  readonly length: number;
  readonly width: number;
  readonly use?: string;
  readonly height?: number;
  readonly heated?: boolean;
  readonly finished?: boolean;
}

export class SquaremetryApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly body: Record<string, unknown>;

  constructor(status: number, code: string, message: string, body: Record<string, unknown>) {
    super(`Squaremetry API ${String(status)} (${code}): ${message}`);
    this.name = 'SquaremetryApiError';
    this.status = status;
    this.code = code;
    this.body = body;
  }
}

export class SquaremetryClient {
  readonly #apiKey: string;
  readonly #baseUrl: string;
  readonly #version: string;

  constructor(options: { apiKey: string; baseUrl?: string; version?: string }) {
    this.#apiKey = options.apiKey;
    this.#baseUrl = (options.baseUrl ?? SQUAREMETRY_API_BASE).replace(/\/$/, '');
    this.#version = options.version ?? SQUAREMETRY_API_VERSION;
  }

  async #json<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
    const res = await fetch(`${this.#baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${this.#apiKey}`,
        'Squaremetry-Version': this.#version,
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      const code = typeof data.error === 'string' ? data.error : 'http_error';
      const msg = typeof data.message === 'string' ? data.message : res.statusText;
      throw new SquaremetryApiError(res.status, code, msg, data);
    }
    return data as T;
  }

  calculateRooms(input: { norm: NormId; unit: 'm' | 'ft'; rooms: readonly RoomInput[] }) {
    return this.#json<Record<string, unknown>>('POST', '/area', input);
  }

  validatePlan(planOrSqm: Record<string, unknown>) {
    return this.#json<{ valid: boolean; errors: string[]; warnings: string[] }>('POST', '/validate', { plan: unwrapProject(planOrSqm) });
  }

  calculatePlan(planOrSqm: Record<string, unknown>, norm?: NormId) {
    return this.#json<Record<string, unknown>>('POST', '/area', { plan: unwrapProject(planOrSqm), ...(norm ? { norm } : {}) });
  }

  createHome(input: {
    name: string;
    source: { type: 'fml' | 'ifc' | 'dxf' | 'sqm' | 'roomplan'; data: string; unit?: 'mm' | 'cm' | 'm' | 'in' | 'ft' };
    units?: 'metric' | 'imperial';
    norm?: NormId;
  }) {
    return this.#json<Record<string, unknown>>('POST', '/homes', input);
  }

  async exportHome(id: string, format: 'png' | 'svg' | 'pdf' | 'dxf' | 'ifc' | 'gbxml' | 'hpxml' | 'rdsap' | 'fml' | 'report', params?: { floor?: string; lang?: string; width?: number }): Promise<ArrayBuffer> {
    const qs = new URLSearchParams({ format });
    if (params?.floor) qs.set('floor', params.floor);
    if (params?.lang) qs.set('lang', params.lang);
    if (params?.width !== undefined) qs.set('width', String(params.width));
    const res = await fetch(`${this.#baseUrl}/homes/${encodeURIComponent(id)}/export?${qs.toString()}`, {
      headers: { Authorization: `Bearer ${this.#apiKey}`, 'Squaremetry-Version': this.#version },
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      throw new SquaremetryApiError(res.status, String(data.error ?? 'http_error'), String(data.message ?? res.statusText), data);
    }
    return res.arrayBuffer();
  }
}

export function unwrapProject(planOrSqm: Record<string, unknown>): Record<string, unknown> {
  if (planOrSqm.format === 'squaremetry-plan' && typeof planOrSqm.project === 'object' && planOrSqm.project !== null && !Array.isArray(planOrSqm.project)) {
    return planOrSqm.project as Record<string, unknown>;
  }
  return planOrSqm;
}

export function verifyWebhookSignature(rawBody: string, headerValue: string, secret: string, nowSeconds = Math.floor(Date.now() / 1000)): boolean {
  const parts = Object.fromEntries(headerValue.split(',').map(kv => kv.trim().split('=', 2)));
  const tRaw = parts.t ?? '';
  const sig = parts.v1 ?? '';
  if (!/^\d+$/.test(tRaw)) return false;
  const t = Number(tRaw);
  if (!Number.isSafeInteger(t) || Math.abs(nowSeconds - t) > 300 || !/^[0-9a-f]{64}$/i.test(sig)) return false;
  const expected = createHmac('sha256', secret).update(`${tRaw}.${rawBody}`).digest();
  const received = Buffer.from(sig, 'hex');
  return expected.length === received.length && timingSafeEqual(expected, received);
}
