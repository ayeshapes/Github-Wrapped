import { afterEach, describe, expect, it, vi } from 'vitest';
import { generatePersonality, sanitizePersonalityText, isValidPersonalityText } from '@/lib/claude';

const originalFetch = global.fetch;
const originalApiKey = process.env.ANTHROPIC_API_KEY;

afterEach(() => {
  global.fetch = originalFetch;
  process.env.ANTHROPIC_API_KEY = originalApiKey;
  vi.restoreAllMocks();
});

function mockClaudeResponse(text: string, status = 200) {
  global.fetch = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => ({ content: [{ type: 'text', text }] }),
  }) as unknown as typeof fetch;
}

describe('sanitizePersonalityText', () => {
  it('strips bold/italic markdown', () => {
    expect(sanitizePersonalityText('You are **relentless** and *fast*.')).toBe(
      'You are relentless and fast.',
    );
  });

  it('strips code backticks and headings', () => {
    expect(sanitizePersonalityText('# Builder\nYou ship `code` daily.')).toBe(
      'Builder You ship code daily.',
    );
  });

  it('strips emoji', () => {
    expect(sanitizePersonalityText('You never stop shipping 🚀🔥')).toBe('You never stop shipping');
  });

  it('collapses whitespace and trims', () => {
    expect(sanitizePersonalityText('  Line one.\n\n  Line two.  ')).toBe('Line one. Line two.');
  });
});

describe('isValidPersonalityText', () => {
  it('rejects empty strings', () => {
    expect(isValidPersonalityText('')).toBe(false);
  });

  it('rejects strings over 220 characters', () => {
    expect(isValidPersonalityText('a'.repeat(221))).toBe(false);
  });

  it('accepts a normal one-liner', () => {
    expect(isValidPersonalityText('You start 10 side projects before breakfast.')).toBe(true);
  });
});

describe('generatePersonality', () => {
  it('sends aggregated stats and returns the sanitized one-liner on first success', async () => {
    process.env.ANTHROPIC_API_KEY = 'test-key';
    mockClaudeResponse(
      'You start 10 side projects before breakfast and somehow still finish the important ones.',
    );

    const result = await generatePersonality({
      level: 'Architect',
      longestStreak: 47,
      topLanguage: 'TypeScript',
      reposCreated: 53,
      starsEarned: 1289,
    });

    expect(result).toBe(
      'You start 10 side projects before breakfast and somehow still finish the important ones.',
    );
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.anthropic.com/v1/messages',
      expect.objectContaining({ method: 'POST' }),
    );

    const call = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    const body = JSON.parse(call[1].body as string);
    expect(body.messages[0].content).toContain('"topLanguage":"TypeScript"');
    // No code, commit messages, or PII fields should ever be sent.
    expect(body.messages[0].content).not.toContain('email');
    expect(body.messages[0].content).not.toContain('commit');
  });

  it('regenerates once when the first response fails validation, then returns the retry', async () => {
    process.env.ANTHROPIC_API_KEY = 'test-key';
    const tooLong = 'a'.repeat(300);
    const goodLine = 'Short and punchy, exactly as instructed.';

    let call = 0;
    global.fetch = vi.fn().mockImplementation(async () => {
      call += 1;
      const text = call === 1 ? tooLong : goodLine;
      return { ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text }] }) };
    }) as unknown as typeof fetch;

    const result = await generatePersonality({ topLanguage: 'Go' });

    expect(result).toBe(goodLine);
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  it('falls back to a rule-based fact when both attempts fail validation', async () => {
    process.env.ANTHROPIC_API_KEY = 'test-key';
    mockClaudeResponse('a'.repeat(300));

    const result = await generatePersonality({ reposCreated: 53, topLanguage: 'TypeScript' });

    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(isValidPersonalityText(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
  });

  it('falls back to a rule-based fact when the API call itself errors out', async () => {
    process.env.ANTHROPIC_API_KEY = 'test-key';
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({}),
    }) as unknown as typeof fetch;

    const result = await generatePersonality({ starsEarned: 1289 });

    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(isValidPersonalityText(result)).toBe(true);
  });

  it('logs each failed attempt instead of swallowing it silently', async () => {
    // Regression test for the bug found while triaging a real wrapped
    // result: a failed Claude call and a genuinely-empty-account
    // fallback were indistinguishable from the outside, because
    // failures were caught with no logging at all. This asserts the
    // failure path now actually reports something.
    process.env.ANTHROPIC_API_KEY = 'test-key';
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({}),
    }) as unknown as typeof fetch;

    await generatePersonality({ starsEarned: 1289 });

    expect(consoleErrorSpy).toHaveBeenCalledTimes(2); // once per attempt
    expect(consoleErrorSpy.mock.calls[0][0]).toContain('attempt 1 failed');
    expect(consoleErrorSpy.mock.calls[1][0]).toContain('attempt 2 failed');
  });

  it('falls back gracefully even with no usable stats at all', async () => {
    process.env.ANTHROPIC_API_KEY = 'test-key';
    mockClaudeResponse('');

    const result = await generatePersonality({});

    expect(isValidPersonalityText(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
  });
});
