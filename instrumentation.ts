/**
 * Next.js instrumentation hook. Runs once when the server process starts
 * (both `next dev` and `next start`), before any request is handled.
 *
 * We use it purely to fail fast: importing `lib/env` triggers schema
 * validation of `process.env`, and throws (crashing the boot) if a
 * required variable is missing or malformed. See lib/env.ts.
 *
 * https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { env } = await import('./lib/env');

    console.log(`✓ Environment validated (${env.NODE_ENV})`);
  }
}
