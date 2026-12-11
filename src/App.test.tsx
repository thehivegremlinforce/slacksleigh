import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { INITIAL_TICK_MS } from './game/engine';

describe('Slack Sleigh app', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 11, 12));
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('explains MCP and labels only the Slackbot A2A handoff as coming soon', () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    render(<App />);

    const connections = within(screen.getByRole('region', { name: 'How AI connects' }));
    expect(connections.getByText('Model Context Protocol').parentElement?.textContent).not.toContain('Coming soon');
    expect(connections.getByText('Agent2Agent').parentElement?.textContent).toContain('Coming soon');
    expect(connections.getByText(/within the permissions of the person/)).toBeTruthy();
    expect(connections.getByRole('link', { name: /how slack supports ai agents/i }).getAttribute('href'))
      .toBe('https://slack.com/intl/en-au/resources/why-use-slack/ai-agent-infrastructure');
  });

  it('moves from the keyboard and the d-pad, then ends on the wall', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Slack Sleigh' })).toBeTruthy();
    expect(screen.getByText('Sleigh your work with the multiplayer experience.')).toBeTruthy();
    for (const mode of ['Human to Human', 'Human to AI', 'AI to AI']) {
      expect(screen.getByText(mode)).toBeTruthy();
    }
    expect(screen.getByRole('heading', { name: 'Top threads' })).toBeTruthy();
    expect(screen.getByText('This browser only')).toBeTruthy();

    const head = () => document.querySelector('[data-part="head"]') as HTMLElement;
    expect(head().dataset.x).toBe('4');

    await vi.advanceTimersByTimeAsync(INITIAL_TICK_MS);
    expect(head().dataset.x).toBe('4');

    fireEvent.keyDown(window, { key: 'ArrowUp' });
    await vi.advanceTimersByTimeAsync(INITIAL_TICK_MS);
    expect(head().dataset.y).toBe('7');

    const gamepad = within(screen.getByRole('group', { name: 'Gamepad' }));
    expect(gamepad.getAllByRole('button')).toHaveLength(4);
    fireEvent.pointerDown(gamepad.getByRole('button', { name: 'Left' }));
    await vi.advanceTimersByTimeAsync(INITIAL_TICK_MS);
    expect(head().dataset.x).toBe('3');

    await vi.advanceTimersByTimeAsync(INITIAL_TICK_MS * 8);
    expect(screen.getByRole('heading', { name: 'The thread collided.' })).toBeTruthy();
  });

  it('starts on demand and returns to a ready board after replay', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    render(<App />);

    expect(screen.getByText('Holiday edition')).toBeTruthy();
    expect(screen.getByText('Swipe the board to steer, or tap the gamepad.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Start run' }));
    expect(screen.getByText('In play')).toBeTruthy();

    await vi.advanceTimersByTimeAsync(INITIAL_TICK_MS * 16);
    const recap = screen.getByRole('dialog', { name: 'The thread collided.' });
    expect(recap.textContent).toContain('Your thread reached the edge of the board.');
    expect(within(recap).getByText('Thanks for playing Slack Sleigh! We’re glad you joined us.')).toBeTruthy();
    const impact = within(within(recap).getByRole('region', { name: 'What your thread achieved' }));
    for (const mode of ['Human to Human', 'Human to AI', 'AI to AI']) expect(impact.getByText(mode)).toBeTruthy();
    expect(impact.getByText(/MCP connects agents/)).toBeTruthy();
    expect(impact.getByText(/Slack is the AI infrastructure/)).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'The thread collided.' }));

    fireEvent.click(screen.getByRole('button', { name: 'Play again' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    const start = screen.getByRole('button', { name: 'Start run' });
    await vi.advanceTimersByTimeAsync(INITIAL_TICK_MS);
    expect(document.activeElement).toBe(start);
    expect(document.querySelector('[data-part="head"]')?.getAttribute('data-x')).toBe('4');
  });

  it('saves a finished run on this device when the shared board is down', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    render(<App />);

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    await vi.advanceTimersByTimeAsync(INITIAL_TICK_MS * 16);
    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Riley' } });
    await vi.advanceTimersByTimeAsync(0);
    fireEvent.click(screen.getByRole('button', { name: 'Post to the board' }));
    await vi.advanceTimersByTimeAsync(0);
    expect(screen.getByText('Saved on this device.')).toBeTruthy();
    expect(screen.getByText('Riley')).toBeTruthy();
  });

  it('posts a finished run to the shared board', async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === 'POST') {
        const sent = JSON.parse(String(init.body)) as { name: string; score: number };
        return new Response(
          JSON.stringify({
            entries: [{ name: sent.name, score: sent.score, length: 4, apps: ['claude'], date: '2026-12-01' }],
            message: 'Posted to Top threads.',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify({ entries: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<App />);

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    await vi.advanceTimersByTimeAsync(INITIAL_TICK_MS * 16);
    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Quinn' } });
    fireEvent.click(screen.getByRole('button', { name: 'Post to the board' }));
    await vi.advanceTimersByTimeAsync(0);
    expect(screen.getByText('Posted to Top threads.')).toBeTruthy();
    expect(screen.getByText('Quinn')).toBeTruthy();
    expect(screen.getByText('Shared board')).toBeTruthy();
  });
});
