import { z } from 'zod';

const optionalSecret = z
  .string()
  .trim()
  .transform((value) => value || undefined)
  .optional();

/**
 * Central schema for all environment variables the app needs.
 *
 * This is the single source of truth for `.env.example` — if you add a var
 * here, add it there too (and vice versa). The instrumentation hook
 * validates configured values at startup. Optional services may be absent.
 */
const envSchema = z.object({
  // GitHub GraphQL public-data client (no user OAuth; see lib/github/graphql-client.ts).
  // Optional: without it, public GraphQL queries will fail with 401 (a GitHub
  // platform requirement), but env validation shouldn't hard-fail over it.
  GITHUB_SERVER_TOKEN: optionalSecret,

  // Upstash Redis — the sole persistence layer for v1 (caches a generated
  // wrapped snapshot; see lib/cache.ts). No Postgres, no OAuth, no object
  // storage, no job queue — see "Architecture decisions" in README.md.
  UPSTASH_REDIS_REST_URL: optionalSecret.pipe(
    z
      .url({ protocol: /^https?$/, error: 'UPSTASH_REDIS_REST_URL must be a valid HTTP(S) URL' })
      .optional(),
  ),
  UPSTASH_REDIS_REST_TOKEN: optionalSecret,

  // Optional: without it the recap uses a rule-based personality.
  ANTHROPIC_API_KEY: optionalSecret,

  // Standard Next.js env
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const missing = parsed.error.issues.map(
      (issue) => `  - ${issue.path.join('.')}: ${issue.message}`,
    );

    console.error(
      [
        '\n✗ Invalid or missing environment variables:\n',
        missing.join('\n'),
        '\n\nCopy .env.example to .env.local and fill in the missing values.\n',
      ].join(''),
    );

    throw new Error('Environment validation failed. See errors above.');
  }

  return parsed.data;
}

// Allow builds and tests to explicitly bypass environment validation.
export const env: Env =
  process.env.SKIP_ENV_VALIDATION === 'true' ? (process.env as unknown as Env) : loadEnv();
