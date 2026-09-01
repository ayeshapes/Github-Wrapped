/**
 * Small, curated list of frameworks/libraries we surface in a wrapped
 * snapshot. Deliberately basic per the ticket: each entry is a display
 * name plus a regex tested against dependency *names* (not versions, not
 * descriptions) from `dependencies` + `devDependencies`.
 *
 * Patterns are anchored to avoid noisy false positives (e.g. `react`
 * shouldn't also light up for `react-icons` unless we want it to — here
 * we deliberately include common sub-packages under the same framework
 * where it's obviously the same ecosystem, like `next` matching
 * `next`/`next-auth`/`next-seo`).
 */
export interface FrameworkDefinition {
  name: string;
  pattern: RegExp;
}

export const KNOWN_FRAMEWORKS: FrameworkDefinition[] = [
  { name: 'React', pattern: /^react$/ },
  { name: 'Next.js', pattern: /^next$/ },
  { name: 'Vue', pattern: /^vue$/ },
  { name: 'Nuxt', pattern: /^nuxt3?$/ },
  { name: 'Angular', pattern: /^@angular\/core$/ },
  { name: 'Svelte', pattern: /^svelte$/ },
  { name: 'SvelteKit', pattern: /^@sveltejs\/kit$/ },
  { name: 'SolidJS', pattern: /^solid-js$/ },
  { name: 'Express', pattern: /^express$/ },
  { name: 'Fastify', pattern: /^fastify$/ },
  { name: 'Koa', pattern: /^koa$/ },
  { name: 'NestJS', pattern: /^@nestjs\/core$/ },
  { name: 'Django', pattern: /^django$/i },
  { name: 'Flask', pattern: /^flask$/i },
  { name: 'FastAPI', pattern: /^fastapi$/i },
  { name: 'Rails', pattern: /^rails$/i },
  { name: 'Laravel', pattern: /^laravel\/framework$/i },
  { name: 'Spring Boot', pattern: /^spring-boot/i },
  { name: 'Tailwind CSS', pattern: /^tailwindcss$/ },
  { name: 'Prisma', pattern: /^prisma$|^@prisma\/client$/ },
  { name: 'GraphQL', pattern: /^graphql$/ },
  { name: 'Vite', pattern: /^vite$/ },
  { name: 'Webpack', pattern: /^webpack$/ },
  { name: 'Jest', pattern: /^jest$/ },
  { name: 'Vitest', pattern: /^vitest$/ },
];

/**
 * Parses a package.json string and returns the subset of
 * `KNOWN_FRAMEWORKS` whose pattern matches a key in `dependencies` or
 * `devDependencies`. Malformed JSON or a missing dependencies object
 * yields an empty list rather than throwing — a repo just isn't
 * attributed any frameworks in that case.
 */
export function detectFrameworks(packageJsonText: string): string[] {
  let parsed: { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };

  try {
    parsed = JSON.parse(packageJsonText);
  } catch {
    return [];
  }

  const dependencyNames = [
    ...Object.keys(parsed.dependencies ?? {}),
    ...Object.keys(parsed.devDependencies ?? {}),
  ];

  const matched = new Set<string>();

  for (const depName of dependencyNames) {
    for (const framework of KNOWN_FRAMEWORKS) {
      if (framework.pattern.test(depName)) {
        matched.add(framework.name);
      }
    }
  }

  return [...matched];
}
