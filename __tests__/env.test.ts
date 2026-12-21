import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const serviceKeys = [
  'GITHUB_SERVER_TOKEN',
  'UPSTASH_REDIS_REST_URL',
  'UPSTASH_REDIS_REST_TOKEN',
  'ANTHROPIC_API_KEY',
] as const;

describe('environment validation', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('SKIP_ENV_VALIDATION', undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it.each([undefined, '', '  '])(
    'boots with unset or blank service settings (%j)',
    async (value) => {
      for (const key of serviceKeys) vi.stubEnv(key, value);
      const { env } = await import('@/lib/env');

      for (const key of serviceKeys) expect(env[key]).toBeUndefined();
      expect(env.NODE_ENV).toBe('test');
    },
  );

  it('still rejects a malformed Redis URL when supplied', async () => {
    vi.stubEnv('UPSTASH_REDIS_REST_URL', 'not-a-url');
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(import('@/lib/env')).rejects.toThrow('Environment validation failed');
  });
});
