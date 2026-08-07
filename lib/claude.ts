/**
 * Turns a user's aggregated wrapped stats into a short "personality"
 * one-liner via the Claude API (see docs §7 for the tuned prompt).
 *
 * Two tickets live in this file:
 *  - #j09d17 Claude personality blurb — send aggregated stats only (no
 *    code, no commit messages, no PII) with the tuned prompt, get back
 *    a one-liner.
 *  - #k63c94 Output validation — enforce ≤220 chars, strip stray
 *    markdown/emoji, regenerate once on failure.
 *
 * If both the original attempt and the single regeneration fail
 * validation (or the API call itself fails), we fall back to a
 * rule-based fun fact instead of surfacing an error — the personality
 * line is a nice-to-have, not something worth failing the whole
 * "wrapped" request over.
 */

import { generateFunFacts, type FunFactsInput } from '@/lib/facts/fun-facts-generator';

const ANTHROPIC_MESSAGES_ENDPOINT = 'https://api.anthropic.com/v1/messages';
const ANTHROPIC_VERSION = '2023-06-01';

/** Keep this in sync with whatever's current — see lib/env.ts for the key it reads. */
const MODEL = 'claude-sonnet-5';

const MAX_OUTPUT_TOKENS = 100;
const MAX_PERSONALITY_LENGTH = 220;

const SYSTEM_PROMPT = `You write short, witty, specific one-to-two sentence developer
"personality" summaries for a GitHub Wrapped app. Be playful but
grounded in the actual numbers given. No generic praise. No emojis.
Max 30 words.`;

/**
 * Aggregated, non-identifying stats sent to the model. Deliberately a
 * narrow subset of a full wrapped snapshot — no repo names, code,
 * commit messages, emails, or other PII, per §7 of the docs.
 */
export interface PersonalityStatsInput {
  level?: string;
  longestStreak?: number;
  topLanguage?: string;
  reposCreated?: number;
  starsEarned?: number;
}

export class ClaudePersonalityError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'ClaudePersonalityError';
  }
}

interface AnthropicMessagesResponse {
  content?: Array<{ type: string; text?: string }>;
}

/** Builds the user-turn prompt payload from the aggregated stats. */
function buildUserPrompt(stats: PersonalityStatsInput): string {
  const payload: Record<string, unknown> = {};
  if (stats.level !== undefined) payload.level = stats.level;
  if (stats.longestStreak !== undefined) payload.longestStreak = stats.longestStreak;
  if (stats.topLanguage !== undefined) payload.topLanguage = stats.topLanguage;
  if (stats.reposCreated !== undefined) payload.reposCreated = stats.reposCreated;
  if (stats.starsEarned !== undefined) payload.starsEarned = stats.starsEarned;

  return `Stats: ${JSON.stringify(payload)}`;
}

/** Single call to the Claude API. Throws ClaudePersonalityError on any non-2xx or empty response. */
async function callClaude(stats: PersonalityStatsInput): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new ClaudePersonalityError('ANTHROPIC_API_KEY is not set.');
  }

  const response = await fetch(ANTHROPIC_MESSAGES_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': ANTHROPIC_VERSION,
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: MAX_OUTPUT_TOKENS,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: buildUserPrompt(stats) }],
    }),
  });

  if (!response.ok) {
    throw new ClaudePersonalityError(
      `Claude API request failed with status ${response.status}`,
      response.status,
    );
  }

  const json = (await response.json()) as AnthropicMessagesResponse;
  const text = json.content?.find((block) => block.type === 'text')?.text;

  if (!text) {
    throw new ClaudePersonalityError('Claude API response contained no text content.');
  }

  return text;
}

/**
 * Strips stray markdown formatting and emoji, and collapses whitespace.
 * The model is told not to use these, but sanitizing defensively means a
 * single stray "**" or emoji doesn't fail an otherwise-good line.
 */
export function sanitizePersonalityText(raw: string): string {
  let text = raw;

  // Markdown: bold/italic/strikethrough markers, inline code backticks,
  // heading hashes, blockquote/list markers at line start, link syntax.
  text = text.replace(/\*\*(.*?)\*\*/g, '$1');
  text = text.replace(/\*(.*?)\*/g, '$1');
  text = text.replace(/__(.*?)__/g, '$1');
  text = text.replace(/_(.*?)_/g, '$1');
  text = text.replace(/~~(.*?)~~/g, '$1');
  text = text.replace(/`+/g, '');
  text = text.replace(/^#{1,6}\s+/gm, '');
  text = text.replace(/^[-*>]\s+/gm, '');
  text = text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');

  // Emoji and other pictographic symbols.
  text = text.replace(
    /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu,
    '',
  );

  // Collapse whitespace/newlines and trim.
  text = text.replace(/\s+/g, ' ').trim();

  return text;
}

/** A sanitized line is valid if it's non-empty and within the length budget. */
export function isValidPersonalityText(text: string): boolean {
  return text.length > 0 && text.length <= MAX_PERSONALITY_LENGTH;
}

/**
 * Rule-based fallback used when Claude fails validation twice (or the
 * API call itself errors out both times). Reuses the existing fun-facts
 * templates rather than introducing a second set of copy to maintain.
 */
function buildFallbackPersonality(stats: PersonalityStatsInput): string {
  const funFactsInput: FunFactsInput = {
    totalRepos: stats.reposCreated,
    totalStars: stats.starsEarned,
    favoriteLanguage: stats.topLanguage,
    longestStreak: stats.longestStreak,
  };

  const [fact] = generateFunFacts(funFactsInput, 1);
  return fact ?? 'Another year of commits — the details are the story this time.';
}

/**
 * Generates the personality one-liner for a wrapped snapshot.
 *
 * Tries once, and if the result fails validation (or the call throws),
 * tries exactly once more. If that also fails, returns a deterministic
 * template-based fallback instead of throwing — a missing personality
 * line should never take down the rest of the wrapped request.
 */
export async function generatePersonality(stats: PersonalityStatsInput): Promise<string> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const raw = await callClaude(stats);
      const sanitized = sanitizePersonalityText(raw);
      if (isValidPersonalityText(sanitized)) {
        return sanitized;
      }
      console.error(
        `Claude personality attempt ${attempt + 1} produced an invalid line ` +
          `(length ${sanitized.length}); falling back${attempt === 0 ? ' to retry' : ''}.`,
      );
    } catch (error) {
      // Previously swallowed with no logging at all — meant a failed
      // Claude call (bad API key, no credits, network issue, rate
      // limit) looked identical to "everything's fine, here's your fun
      // fact" from the outside, with zero way to tell which. Falling
      // back is still correct — a missing personality line shouldn't
      // fail the whole request — but silently is not.
      console.error(`Claude personality attempt ${attempt + 1} failed:`, error);
    }
  }

  return buildFallbackPersonality(stats);
}
