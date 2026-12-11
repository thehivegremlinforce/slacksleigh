import { describe, expect, it } from 'vitest';
import { APP_IDS } from '../data/apps';
import { EMAIL_LENGTH, INITIAL_TICK_MS, MEET_LENGTH, MIN_TICK_MS, OFFICE_LENGTH, SPEED_STEP_MS, TEAMS_LENGTH, chooseApp, createInitialState, queueDirection, runShareText, scorePickup, step, tickForPickups } from './engine';

describe('snake engine', () => {
  it('keeps the daily start identical and keeps food off the snake', () => {
    const first = createInitialState('2026-12-01', 'a');
    const second = createInitialState('2026-12-01', 'b');
    expect(first.snake).toEqual(second.snake);
    expect(first.food).toEqual(second.food);
    expect(first.food).not.toBeNull();
    expect(first.snake.some((part) => part.x === first.food?.pos.x && part.y === first.food?.pos.y)).toBe(false);
  });

  it('can spawn every opening logo, and keeps Microsoft apps behind their gates', () => {
    const gated = new Set(['teams', 'outlook', 'word', 'powerpoint', 'excel']);
    const seen = new Set(Array.from({ length: 730 }, (_, day) => {
      const date = new Date(Date.UTC(2026, 0, day + 1)).toISOString().slice(0, 10);
      return createInitialState(date).food?.appId;
    }).filter((id): id is string => Boolean(id)));
    expect(seen).toEqual(new Set(APP_IDS.filter((id) => !gated.has(id))));

    const early = new Set(Array.from({ length: 400 }, (_, i) => chooseApp(TEAMS_LENGTH - 1, [], i / 400).id));
    expect(early.has('teams')).toBe(false);
    expect([...gated].filter((id) => id !== 'teams').every((id) => !early.has(id))).toBe(true);

    const afterTeams = Array.from({ length: 8000 }, (_, i) => chooseApp(OFFICE_LENGTH, ['teams'], i / 8000).id);
    for (const id of ['outlook', 'word', 'powerpoint', 'excel']) expect(afterTeams).toContain(id);
    const count = (id: string) => afterTeams.filter((appId) => appId === id).length;
    expect(count('salesforce')).toBeGreaterThan(count('outlook') * 8);
    expect(chooseApp(OFFICE_LENGTH - 1, ['teams'], 0.999).id).not.toMatch(/outlook|word|powerpoint|excel/);
  });

  it('shows Teams first when the thread reaches five, before the later Microsoft apps', () => {
    let state = createInitialState('2026-12-01', 'teams');
    const eat = () => {
      const head = state.snake[0];
      state = step({
        ...state,
        food: { pos: { x: head.x + 1, y: head.y }, appId: state.food?.appId ?? 'claude' },
      });
    };
    eat();
    expect(state.snake).toHaveLength(MEET_LENGTH);
    if (state.caught.at(-1) !== 'meet') expect(state.food?.appId).toBe('meet');
    eat();
    expect(state.snake).toHaveLength(TEAMS_LENGTH);
    expect(state.food?.appId).toBe('teams');
    eat();
    expect(state.distinct).toContain('teams');
    expect(state.food?.appId).not.toMatch(/outlook|word|powerpoint|excel/);
  });

  it('moves, queues a turn, and ignores a reverse', () => {
    let state = createInitialState('2026-12-01', 'move');
    state = queueDirection(state, 'left');
    expect(state.queued).toEqual([]);
    state = queueDirection(state, 'up');
    state = step(state);
    expect(state.direction).toBe('up');
    expect(state.snake[0]).toEqual({ x: 4, y: 7 });
  });

  it('grows, scores a new app, then a streak, then resets the streak on a repeat', () => {
    let state = createInitialState('2026-12-01', 'score');
    const eat = (appId: string) => {
      const head = state.snake[0];
      state = step({
        ...state,
        food: { pos: { x: head.x + 1, y: head.y }, appId },
      });
    };
    const eatPerson = (teammateId: string) => {
      const head = state.snake[0];
      state = step({
        ...state,
        food: { pos: { x: head.x + 1, y: head.y }, teammateId },
      });
    };

    eat('claude');
    expect(state.snake).toHaveLength(4);
    expect(state.score).toBe(scorePickup({ base: 25, isNew: true, streak: 1, daily: true }));
    expect(state.distinct).toEqual(['claude']);
    expect(state.caught).toEqual(['claude']);
    expect(state.events[0]).toContain('joined the thread via Claude');

    eat('chatgpt');
    expect(state.caught).toEqual(['claude', 'chatgpt']);
    expect(state.streak).toBe(2);
    expect(state.score).toBe(55 + 66);

    eat('chatgpt');
    expect(state.streak).toBe(1);
    expect(state.score).toBe(55 + 66 + 28);

    const before = state.teammateIds.length;
    eatPerson('mei');
    expect(state.caught.at(-1)).toBe('mei');
    expect(state.teammateIds).toContain('mei');
    expect(state.teammateIds).toHaveLength(before + 1);
    expect(state.distinct).not.toContain('mei');
  });

  it('starts slow, speeds up at the third catch and every catch after, and caps top speed', () => {
    let state = createInitialState('2026-12-01', 'speed');
    const ticks = [state.tickMs];
    for (let i = 0; i < 4; i += 1) {
      const head = state.snake[0];
      state = step({
        ...state,
        food: { pos: { x: head.x + 1, y: head.y }, appId: i % 2 === 0 ? 'vercel' : 'github' },
      });
      ticks.push(state.tickMs);
      expect(state.events.some((event) => event.includes('moving faster'))).toBe(i >= 2);
    }
    expect(INITIAL_TICK_MS).toBeGreaterThan(170);
    expect(ticks).toEqual([
      INITIAL_TICK_MS, INITIAL_TICK_MS, INITIAL_TICK_MS,
      INITIAL_TICK_MS - SPEED_STEP_MS, INITIAL_TICK_MS - 2 * SPEED_STEP_MS,
    ]);
    expect(tickForPickups(256)).toBe(MIN_TICK_MS);
  });

  it('ends on a wall or its own body', () => {
    const state = createInitialState('2026-12-01', 'collision');
    const walled = step({
      ...state,
      snake: [
        { x: 15, y: 1 },
        { x: 14, y: 1 },
        { x: 13, y: 1 },
      ],
      teammateIds: ['maya', 'sam'],
      direction: 'right',
      queued: [],
      food: { pos: { x: 0, y: 0 }, appId: 'linear' },
    });
    expect(walled.status).toBe('lost');

    const collided = step({
      ...state,
      snake: [
        { x: 2, y: 2 },
        { x: 2, y: 3 },
        { x: 3, y: 3 },
        { x: 3, y: 2 },
        { x: 4, y: 2 },
      ],
      teammateIds: ['maya', 'sam', 'priya', 'jonah'],
      direction: 'right',
      queued: [],
      food: { pos: { x: 0, y: 0 }, appId: 'linear' },
    });
    expect(collided.status).toBe('lost');
    expect(runShareText(state)).toContain('Slack Sleigh');
  });

  it('plants an email mine at length 7 and ends the run on contact', () => {
    let state = createInitialState('2026-12-01', 'mine');
    expect(state.mine).toBeNull();
    const eat = (appId: string) => {
      const head = state.snake[0];
      state = step({
        ...state,
        food: { pos: { x: head.x + 1, y: head.y }, appId },
        mine: state.snake.length + 1 >= EMAIL_LENGTH ? null : state.mine,
      });
    };

    eat('claude');
    eat('github');
    eat('vercel');
    expect(state.snake).toHaveLength(6);
    expect(state.mine).toBeNull();

    eat('notion');
    expect(state.snake).toHaveLength(EMAIL_LENGTH);
    expect(state.mine).not.toBeNull();
    expect(state.events[0]).toContain('Email landed');
    const mine = state.mine!;
    expect(state.snake.some((part) => part.x === mine.x && part.y === mine.y)).toBe(false);
    expect(state.food?.pos).not.toEqual(mine);

    const opened = step({
      ...state,
      snake: [
        { x: mine.x - 1, y: mine.y },
        { x: mine.x - 2, y: mine.y },
        { x: mine.x - 3, y: mine.y },
      ],
      teammateIds: ['maya', 'sam'],
      direction: 'right',
      queued: [],
      food: { pos: { x: 0, y: 0 }, appId: 'linear' },
    });
    expect(opened.status).toBe('lost');
    expect(opened.endReason).toBe('email');
  });
});
