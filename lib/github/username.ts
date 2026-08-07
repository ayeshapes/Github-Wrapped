/**
 * GitHub's own username rules: alphanumeric and single hyphens, no
 * leading/trailing/double hyphens, 1-39 characters. Shared by the
 * `/api/wrapped` route (server-side gate) and the landing-page form
 * (client-side, so a junk username never round-trips to the server).
 */
export const GITHUB_USERNAME_PATTERN = /^[a-zA-Z\d](?:[a-zA-Z\d]|-(?=[a-zA-Z\d])){0,38}$/;

export function isValidGitHubUsername(value: string): boolean {
  return GITHUB_USERNAME_PATTERN.test(value);
}
