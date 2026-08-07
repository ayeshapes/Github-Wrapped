import { afterEach, describe, expect, it, vi } from 'vitest';
import { detectFrameworks } from '@/lib/github/frameworks';
import { detectFrameworksAcrossRepos, detectRepoFrameworks } from '@/lib/github/fetch-package-json';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('detectFrameworks', () => {
  it('matches known frameworks from dependencies and devDependencies', () => {
    const pkg = JSON.stringify({
      dependencies: { react: '^19.0.0', next: '^15.0.0', express: '^4.0.0' },
      devDependencies: { vitest: '^3.0.0', tailwindcss: '^4.0.0' },
    });

    const frameworks = detectFrameworks(pkg);

    expect(frameworks.sort()).toEqual(
      ['Express', 'Next.js', 'React', 'Tailwind CSS', 'Vitest'].sort(),
    );
  });

  it('does not false-positive on unrelated sub-packages', () => {
    const pkg = JSON.stringify({ dependencies: { 'react-icons': '^5.0.0', 'next-seo': '^6.0.0' } });

    // react-icons and next-seo aren't in KNOWN_FRAMEWORKS' anchored patterns.
    expect(detectFrameworks(pkg)).toEqual([]);
  });

  it('returns an empty array for malformed JSON', () => {
    expect(detectFrameworks('{ not valid json')).toEqual([]);
  });

  it('returns an empty array when there are no dependencies at all', () => {
    expect(detectFrameworks(JSON.stringify({ name: 'my-pkg' }))).toEqual([]);
  });

  it('does not double-count a framework matched by multiple deps', () => {
    const pkg = JSON.stringify({
      dependencies: { vue: '^3.0.0' },
      devDependencies: { vue: '^3.0.0' },
    });
    expect(detectFrameworks(pkg)).toEqual(['Vue']);
  });
});

describe('detectRepoFrameworks', () => {
  it('returns [] when the repo has no package.json (404)', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 404 }) as unknown as typeof fetch;

    const frameworks = await detectRepoFrameworks('octocat', 'no-package-json-repo');

    expect(frameworks).toEqual([]);
  });

  it('fetches from the raw content CDN and detects frameworks', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ dependencies: { svelte: '^5.0.0' } }),
    }) as unknown as typeof fetch;

    const frameworks = await detectRepoFrameworks('octocat', 'my-svelte-app');

    expect(frameworks).toEqual(['Svelte']);
    expect(global.fetch).toHaveBeenCalledWith(
      'https://raw.githubusercontent.com/octocat/my-svelte-app/HEAD/package.json',
    );
  });
});

describe('detectFrameworksAcrossRepos', () => {
  it('aggregates and frequency-sorts frameworks across repos', async () => {
    const responses: Record<string, string | null> = {
      'repo-a': JSON.stringify({ dependencies: { react: '^19.0.0', next: '^15.0.0' } }),
      'repo-b': JSON.stringify({ dependencies: { react: '^18.0.0' } }),
      'repo-c': null, // no package.json
    };

    global.fetch = vi.fn().mockImplementation((url: string) => {
      const repo = Object.keys(responses).find((r) => url.includes(`/${r}/`));
      const body = repo ? responses[repo] : null;
      if (body === null) return Promise.resolve({ ok: false, status: 404 });
      return Promise.resolve({ ok: true, status: 200, text: async () => body });
    }) as unknown as typeof fetch;

    const result = await detectFrameworksAcrossRepos('octocat', ['repo-a', 'repo-b', 'repo-c']);

    expect(result.frameworkCounts).toEqual({ React: 2, 'Next.js': 1 });
    expect(result.allFrameworks).toEqual(['React', 'Next.js']);
    expect(result.perRepo).toHaveLength(3);
  });
});
