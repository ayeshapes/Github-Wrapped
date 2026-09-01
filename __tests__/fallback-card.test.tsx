import { describe, expect, it } from 'vitest';
import type { ReactElement, ReactNode } from 'react';
import {
  buildFallbackCard,
  computeUsernameFontSize,
  OG_CARD_WIDTH,
  OG_CARD_HEIGHT,
} from '@/lib/og/fallback-card';

/** Finds the first element in a satori-style tree whose text content includes `needle`. */
function findElementByText(
  node: ReactNode,
  needle: string,
): ReactElement<{ style?: Record<string, unknown>; children?: ReactNode }> | null {
  if (node && typeof node === 'object' && 'props' in node) {
    const el = node as ReactElement<{ style?: Record<string, unknown>; children?: ReactNode }>;
    if (collectText(el.props.children).join('').includes(needle)) {
      // Only descend further if a child matches more specifically; this
      // node itself is a match candidate.
      const childMatch = Array.isArray(el.props.children)
        ? el.props.children.map((c) => findElementByText(c, needle)).find(Boolean)
        : findElementByText(el.props.children, needle);
      return childMatch ?? el;
    }
  }
  return null;
}

/** Recursively collects every string of text in a satori-style element tree. */
function collectText(node: ReactNode): string[] {
  if (typeof node === 'string') return [node];
  if (Array.isArray(node)) return node.flatMap(collectText);
  if (node && typeof node === 'object' && 'props' in node) {
    const element = node as ReactElement<{ children?: ReactNode }>;
    return collectText(element.props.children);
  }
  return [];
}

describe('buildFallbackCard', () => {
  it('is sized to standard OG card dimensions', () => {
    expect(OG_CARD_WIDTH).toBe(1200);
    expect(OG_CARD_HEIGHT).toBe(630);

    const card = buildFallbackCard({ username: 'octocat' }) as ReactElement<{
      style: { width: number; height: number };
    }>;
    expect(card.props.style.width).toBe(OG_CARD_WIDTH);
    expect(card.props.style.height).toBe(OG_CARD_HEIGHT);
  });

  it('renders the requested username', () => {
    const text = collectText(buildFallbackCard({ username: 'octocat' })).join('');
    expect(text).toContain('@octocat');
  });

  it('renders a different username correctly, not a hardcoded placeholder', () => {
    const text = collectText(buildFallbackCard({ username: 'torvalds' })).join('');
    expect(text).toContain('@torvalds');
    expect(text).not.toContain('@octocat');
  });

  it('communicates "not yet generated", not an error or 404', () => {
    const text = collectText(buildFallbackCard({ username: 'octocat' })).join('');
    expect(text).toContain("hasn't been wrapped yet");
    expect(text.toLowerCase()).not.toContain('error');
    expect(text).not.toContain('404');
  });

  it('carries the GitHub Wrapped branding', () => {
    const text = collectText(buildFallbackCard({ username: 'octocat' })).join('');
    expect(text).toContain('GitHub Wrapped');
  });

  it('renders a max-length (39-char) username in full, not truncated', () => {
    const longUsername = 'a'.repeat(39);
    const text = collectText(buildFallbackCard({ username: longUsername })).join('');
    expect(text).toContain(`@${longUsername}`);
  });

  it('shrinks font size as the username gets longer', () => {
    expect(computeUsernameFontSize('octocat')).toBe(56);
    expect(computeUsernameFontSize('a'.repeat(15))).toBeLessThan(56);
    expect(computeUsernameFontSize('a'.repeat(39))).toBeLessThan(computeUsernameFontSize('a'.repeat(15)));
  });

  it('applies a maxWidth + ellipsis backstop on the username element regardless of length', () => {
    const el = findElementByText(buildFallbackCard({ username: 'octocat' }), '@octocat');
    expect(el?.props.style?.maxWidth).toBe(OG_CARD_WIDTH - 160);
    expect(el?.props.style?.textOverflow).toBe('ellipsis');
    expect(el?.props.style?.whiteSpace).toBe('nowrap');
  });

  it('every styled element sets display so satori lays it out predictably', () => {
    function assertDisplayFlex(node: ReactNode) {
      if (node && typeof node === 'object' && 'props' in node) {
        const el = node as ReactElement<{ style?: Record<string, unknown>; children?: ReactNode }>;
        if (el.props.style) {
          expect(el.props.style.display).toBe('flex');
        }
        assertDisplayFlex(el.props.children);
      } else if (Array.isArray(node)) {
        node.forEach(assertDisplayFlex);
      }
    }

    assertDisplayFlex(buildFallbackCard({ username: 'octocat' }));
  });
});
