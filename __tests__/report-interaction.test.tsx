import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { UsernameForm } from '@/components/landing/username-form';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
// Layout and contrast are exercised in-browser; this suite covers behavior only.
vi.mock('@/components/landing/username-form.module.css', () => ({ default: {} }));
vi.mock('@/components/states/report-state.module.css', () => ({ default: {} }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('starting an annual report', () => {
  it('identifies an empty field and returns keyboard focus to it', () => {
    render(<UsernameForm />);
    const input = screen.getByRole('textbox', { name: 'GitHub username' });
    fireEvent.click(screen.getByRole('button', { name: 'Generate recap' }));
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Enter a GitHub username.');
    expect(push).not.toHaveBeenCalled();
  });

  it.each(['bad--name', 'a'.repeat(40), '@@multiple', 'https://github.com/octocat'])(
    'does not navigate on invalid input: %s',
    (value) => {
      render(<UsernameForm />);
      fireEvent.change(screen.getByLabelText('GitHub username'), { target: { value } });
      fireEvent.click(screen.getByRole('button', { name: 'Generate recap' }));
      expect(screen.getByRole('alert')).toBeVisible();
      expect(push).not.toHaveBeenCalled();
    },
  );

  it('clears the error while editing and navigates once with the normalized, case-preserved handle', () => {
    render(<UsernameForm />);
    const input = screen.getByLabelText('GitHub username');
    const button = screen.getByRole('button', { name: 'Generate recap' });
    fireEvent.click(button);
    fireEvent.change(input, { target: { value: '  @Octo-Cat  ' } });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(input).toHaveAttribute('aria-invalid', 'false');
    fireEvent.click(button);
    expect(push).toHaveBeenCalledExactlyOnceWith('/wrapped/Octo-Cat');
  });
});

describe('preparing and recovering a report', () => {
  it('names the requested account while loading and provides a way back', () => {
    render(<LoadingState username="Octo-Cat" />);
    expect(screen.getByRole('status')).toHaveTextContent('@Octo-Cat');
    expect(screen.getByRole('link', { name: 'Back to start' })).toHaveAttribute('href', '/');
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  it.each(['not-found', 'invalid'] as const)('does not offer a doomed retry on %s', (kind) => {
    render(<ErrorState kind={kind} onRetry={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Change username' })).toHaveAttribute(
      'href',
      '/',
    );
  });

  it.each(['rate-limited', 'server'] as const)(
    'retries a transient %s error only on request',
    (kind) => {
      const retry = vi.fn();
      render(<ErrorState kind={kind} onRetry={retry} />);
      expect(retry).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
      expect(retry).toHaveBeenCalledTimes(1);
    },
  );

  it('distinguishes a lost connection from an exhausted hourly GitHub limit', () => {
    const { rerender } = render(
      <ErrorState
        kind="server"
        message="Couldn’t reach the server. Check your connection and try again."
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Check your internet connection');
    rerender(
      <ErrorState
        kind="server"
        message="GitHub API budget exhausted for this hour — try again later."
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('hourly request limit');
  });
});
