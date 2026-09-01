import { z } from 'zod';

/**
 * Central schema for all environment variables the app needs.
 *
 * This is the single source of truth for `.env.example` — if you add a var
 * here, add it there too (and vice versa). Importing this module (directly,
 * or transitively via `lib/assert-env.ts`) validates `process.env` and
 * throws immediately if anything required is missing or malformed, so we
 * fail at boot instead of failing deep inside a request handler.
 */
const envSchema = z.object({
  // GitHub GraphQL public-data client (no user OAuth; see lib/github/graphql-client.ts).
  // Optional: without it, public GraphQL queries will fail with 401 (a GitHub
  // platform requirement), but env validation shouldn't hard-fail over it.
  GITHUB_SERVER_TOKEN: z.string().optional(),

  // Upstash Redis — the sole persistence layer for v1 (caches a generated
  // wrapped snapshot; see lib/cache.ts). No Postgres, no OAuth, no object
  // storage, no job queue — see "Architecture decisions" in README.md.
  UPSTASH_REDIS_REST_URL: z.string().url('UPSTASH_REDIS_REST_URL must be a valid URL'),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1, 'UPSTASH_REDIS_REST_TOKEN is required'),

  // Anthropic
  ANTHROPIC_API_KEY: z.string().min(1, 'ANTHROPIC_API_KEY is required'),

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

// Skip hard validation during `next lint` / `next build`'s static analysis
// pass and in test runs where secrets aren't expected to be present; real
// validation still happens at request/runtime via `assertEnv()`.
export const env: Env =
  process.env.SKIP_ENV_VALIDATION === 'true' ? (process.env as unknown as Env) : loadEnv();
