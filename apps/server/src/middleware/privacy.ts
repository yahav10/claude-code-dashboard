import { createHash } from 'crypto';
import type { FastifyInstance } from 'fastify';
import { redactPII } from './pii-detector.js';

export interface PrivacyConfig {
  enabled: boolean;
  hashPaths: boolean;
  redactContent: boolean;
  redactPII: boolean;
}

const DEFAULT_PRIVACY: PrivacyConfig = {
  enabled: false,
  hashPaths: false,
  redactContent: false,
  redactPII: true,
};

function hashPath(path: string): string {
  const hash = createHash('sha256').update(path).digest('hex').slice(0, 6);
  return `[path:${hash}]`;
}

function redactResponseBody(body: string, config: PrivacyConfig): string {
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return body;
  }

  const processed = processValue(parsed, config);
  return JSON.stringify(processed);
}

function processValue(value: unknown, config: PrivacyConfig): unknown {
  if (value === null || value === undefined) return value;

  if (typeof value === 'string') {
    let result = value;
    if (config.redactPII) {
      result = redactPII(result);
    }
    return result;
  }

  if (Array.isArray(value)) {
    return value.map((item) => processValue(item, config));
  }

  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const result: Record<string, unknown> = {};

    for (const [key, val] of Object.entries(obj)) {
      if (config.hashPaths && isPathKey(key) && typeof val === 'string') {
        result[key] = hashPath(val);
      } else if (config.redactContent && isContentKey(key) && typeof val === 'string') {
        result[key] = `[content:${val.length} chars]`;
      } else {
        result[key] = processValue(val, config);
      }
    }
    return result;
  }

  return value;
}

function isPathKey(key: string): boolean {
  const pathKeys = ['projectPath', 'project_path', 'filePath', 'file_path', 'cwd'];
  return pathKeys.includes(key);
}

function isContentKey(key: string): boolean {
  const contentKeys = ['firstPrompt', 'first_prompt', 'contentPreview', 'content_preview'];
  return contentKeys.includes(key);
}

export function registerPrivacyMiddleware(
  app: FastifyInstance,
  config: Partial<PrivacyConfig> = {},
): void {
  const privacyConfig: PrivacyConfig = { ...DEFAULT_PRIVACY, ...config };

  if (!privacyConfig.enabled) return;

  app.addHook('onSend', async (_request, _reply, payload) => {
    if (typeof payload !== 'string') return payload;

    return redactResponseBody(payload, privacyConfig);
  });
}
