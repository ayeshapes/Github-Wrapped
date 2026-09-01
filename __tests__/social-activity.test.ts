import { afterEach, describe, expect, it, vi } from 'vitest';
import { githubGraphQL, UserNotFoundError } from '@/lib/github/graphql-client';
import { getSocialActivity } from '@/lib/github/queries/social-activity';

vi.mock('@/lib/github/graphql-client', async () => {
  const actual = await vi.importActual<typeof import('@/lib/github/graphql-client')>(
    '@/lib/github/graphql-client',
  );
  return { ...actual, githubGraphQL: vi.fn() };
});

afterEach(() => {
  vi.restoreAllMocks();
});

const mockedGithubGraphQL = vi.mocked(githubGraphQL);

describe('getSocialActivity', () => {
  it('maps PR and issue totals from the connection counts', async () => {
    mockedGithubGraphQL.mockResolvedValue({
      user: {
        login: 'octocat',
        pullRequestsOpened: { totalCount: 42 },
        pullRequestsMerged: { totalCount: 35 },
        issuesOpened: { totalCount: 20 },
        issuesClosed: { totalCount: 17 },
      },
    });

    const stats = await getSocialActivity('octocat');

    expect(stats).toEqual({
      username: 'octocat',
      pullRequests: { opened: 42, merged: 35 },
      issues: { opened: 20, closed: 17 },
    });
  });

  it('throws UserNotFoundError when the user does not exist', async () => {
    mockedGithubGraphQL.mockResolvedValue({ user: null });

    await expect(getSocialActivity('does-not-exist')).rejects.toThrow(UserNotFoundError);
  });
});
