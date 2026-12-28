import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getConfig } from './config.js';
import type { ApiErrorEnvelope, ApiSuccessEnvelope } from '../types/api.js';

export function getRequestId(req: VercelRequest): string {
  const incoming = req.headers['x-request-id'];
  if (typeof incoming === 'string' && /^[a-zA-Z0-9._-]{8,64}$/.test(incoming)) {
    return incoming;
  }
  return `bc_${crypto.randomBytes(6).toString('hex')}`;
}

function isOriginAllowed(origin: string, allowedOrigins: string[], hostHeader?: string): boolean {
  if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
    return true;
  }

  // Always allow same-origin requests seamlessly
  if (hostHeader) {
    try {
      if (new URL(origin).host === hostHeader) {
        return true;
      }
    } catch {
      return false;
    }
  }

  // Support safe wildcard patterns such as https://*.vercel.app
  return allowedOrigins.some((pattern) => {
    if (!pattern.includes('*')) return false;
    const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[a-zA-Z0-9-]+');
    return new RegExp(`^${escaped}$`).test(origin);
  });
}

export function applyCors(req: VercelRequest, res: VercelResponse, methods: string[]): boolean {
  const config = getConfig();
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : undefined;
  const host = typeof req.headers.host === 'string' ? req.headers.host : undefined;

  if (origin && isOriginAllowed(origin, config.allowedOrigins, host)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }

  res.setHeader('Access-Control-Allow-Methods', [...methods, 'OPTIONS'].join(', '));
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Request-Id');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }
  return false;
}

export function sendSuccess<T>(
  res: VercelResponse,
  statusCode: number,
  data: T,
  requestId: string
): void {
  const body: ApiSuccessEnvelope<T> = { ok: true, data, requestId };
  res.status(statusCode).json(body);
}

export function sendError(
  res: VercelResponse,
  statusCode: number,
  code: string,
  message: string,
  requestId: string,
  details?: unknown
): void {
  const body: ApiErrorEnvelope = {
    ok: false,
    error: details === undefined ? { code, message } : { code, message, details },
    requestId,
  };
  res.status(statusCode).json(body);
}

export function parseJsonBody(req: VercelRequest): unknown {
  if (req.body === undefined || req.body === null) {
    return null;
  }
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return undefined;
    }
  }
  return req.body;
}
