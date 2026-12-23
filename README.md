This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Local configuration

Copy `.env.example` to `.env.local` and set `GITHUB_SERVER_TOKEN` to a server-only fine-grained GitHub token with read-only access to public repositories. The app can start without credentials, but it needs this token to fetch live recap data. Never commit the token.

Upstash Redis and the Anthropic API key are optional for recap generation. Without Redis, recaps are generated without a shared cache. Personalized share links and server-generated PNG cards still need the shared snapshot. Without the Anthropic key, the app uses the existing rule-based personality.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Architecture decisions

### DB/Redis scope (#z92c38)

This app has **no database**. Only Redis (Upstash), used purely as a
cache — not as a system of record.

Earlier versions of this repo carried a full Postgres schema
(`users`, `wrapped_snapshots`, `jobs`), a migration script, and
GitHub-OAuth/R2/Inngest env vars — all lifted from a fuller,
pre-scoped-down design. **That was scope drift, not the plan.** v1's
own doc (§9) cuts Postgres, Redis-as-a-store, OAuth, object storage,
and a job queue all together, and its non-goals (§1.3) only allow
"persistence... needed to avoid re-fetching on refresh" — a cache, not
a database.

Explicitly, for v1:

- ✅ **Redis (Upstash)** — caches a full wrapped snapshot per
  `wrappedKey(username, year)` (`lib/cache.ts`), 24h TTL. This is what
  lets `/api/card/[username]` render without recomputing stats, and
  what stretches GitHub's 60 req/hr unauthenticated budget across
  repeat views/refreshes.
- ❌ **No Postgres.** No `users` table, no accounts, no "view your
  wrapped again next month" — a cache miss just means regenerating,
  same as any other request. Revisit if/when docs §11's "repeat views
  and year-over-year comparisons" becomes a real, scheduled ask — that
  needs a real system of record, not a TTL'd cache.
- ❌ **No GitHub OAuth**, no object storage, no job queue — unchanged
  from docs §9; nothing here reopens those.

If you're adding a feature that wants to "remember" something past 24h
or across usernames/years, that's a signal you've hit the edge of v1's
scope — it needs a real datastore, which is a deliberate v2 decision,
not something to smuggle in via a new Redis key.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
