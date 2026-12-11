import { APPS, APP_BY_ID, type AppDef } from '../data/apps';
import { emailLine, pickupLine, shareLine, speedLine, streakLine } from '../data/deckMessaging';
import { TEAMMATES, TEAMMATE_BY_ID, type Teammate } from '../data/teammates';

export const GRID_SIZE = 16;
export const INITIAL_TICK_MS = 245;
export const MIN_TICK_MS = 70;
export const SPEED_STEP_MS = 12;
export const SPEED_START_PICKUP = 3;
export const DISTINCT_BONUS = 25;
export const DAILY_MULTIPLIER = 1.1;
export const EMAIL_LENGTH = 7;
export const MEET_LENGTH = 4;
export const TEAMS_LENGTH = 5;
export const OFFICE_LENGTH = 18;
const PERSON_POINTS = 20;
const PERSON_SPAWN_CHANCE = 0.25;

export type Direction = 'up' | 'down' | 'left' | 'right';
export type RunStatus = 'playing' | 'lost' | 'won';
export type EndReason = 'wall' | 'self' | 'email' | null;

export interface Pos {
  x: number;
  y: number;
}

export interface Food {
  pos: Pos;
  appId?: string;
  teammateId?: string;
}

export interface RunState {
  runId: string;
  dateKey: string;
  snake: Pos[];
  teammateIds: string[];
  direction: Direction;
  queued: Direction[];
  food: Food | null;
  mine: Pos | null;
  endReason: EndReason;
  score: number;
  streak: number;
  lastAppId: string | null;
  distinct: string[];
  caught: string[];
  events: string[];
  status: RunStatus;
  tickMs: number;
  pickups: number;
  daily: boolean;
  rng: number;
}

const OPPOSITE: Record<Direction, Direction> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

const DELTA: Record<Direction, Pos> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export function hashDate(dateKey: string): number {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) || 1;
}

export function nextRng(seed: number): { value: number; seed: number } {
  const next = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(next ^ (next >>> 15), 1 | next);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, seed: next >>> 0 };
}

export function tickForPickups(pickups: number): number {
  const steps = Math.max(0, pickups - SPEED_START_PICKUP + 1);
  return Math.max(MIN_TICK_MS, INITIAL_TICK_MS - steps * SPEED_STEP_MS);
}

export function scorePickup(input: {
  base: number;
  isNew: boolean;
  streak: number;
  daily: boolean;
}): number {
  const distinctBonus = input.isNew ? DISTINCT_BONUS : 0;
  const streakBonus = input.streak >= 2 ? input.streak * 5 : 0;
  const raw = input.base + distinctBonus + streakBonus;
  const multiplier = input.daily ? DAILY_MULTIPLIER : 1;
  return Math.round(raw * multiplier);
}

export function keyToDirection(key: string): Direction | null {
  switch (key) {
    case 'ArrowUp':
    case 'w':
    case 'W':
      return 'up';
    case 'ArrowDown':
    case 's':
    case 'S':
      return 'down';
    case 'ArrowLeft':
    case 'a':
    case 'A':
      return 'left';
    case 'ArrowRight':
    case 'd':
    case 'D':
      return 'right';
    default:
      return null;
  }
}

function samePos(a: Pos, b: Pos): boolean {
  return a.x === b.x && a.y === b.y;
}

function emptyCells(blocked: Pos[]): Pos[] {
  const occupied = new Set(blocked.map((part) => `${part.x},${part.y}`));
  const cells: Pos[] = [];
  for (let y = 0; y < GRID_SIZE; y += 1) {
    for (let x = 0; x < GRID_SIZE; x += 1) {
      if (!occupied.has(`${x},${y}`)) cells.push({ x, y });
    }
  }
  return cells;
}

const LATER_MICROSOFT = new Set(['outlook', 'word', 'powerpoint', 'excel']);

export function chooseApp(length: number, distinct: readonly string[], value: number): AppDef {
  const teamsCaught = distinct.includes('teams');
  const pool = APPS.filter((app) => {
    if (app.id === 'teams') return length >= TEAMS_LENGTH;
    if (LATER_MICROSOFT.has(app.id)) return teamsCaught && length >= OFFICE_LENGTH;
    return true;
  });
  const total = pool.reduce((sum, app) => sum + app.weight, 0);
  let cursor = value * total;
  for (const app of pool) {
    cursor -= app.weight;
    if (cursor <= 0) return app;
  }
  return pool[pool.length - 1];
}

function availablePeople(teammateIds: readonly string[], caught: readonly string[]): Teammate[] {
  const taken = new Set([...teammateIds, ...caught]);
  return TEAMMATES.filter((person) => !taken.has(person.id));
}

function spawnFood(
  blocked: Pos[],
  rng: number,
  length: number,
  distinct: readonly string[],
  teammateIds: readonly string[],
  caught: readonly string[],
): { food: Food | null; rng: number } {
  const open = emptyCells(blocked);
  if (open.length === 0) return { food: null, rng };
  const rolled = nextRng(rng);
  const index = Math.floor(rolled.value * open.length);
  const pos = open[index];
  const people = availablePeople(teammateIds, caught);
  const personRoll = nextRng(rolled.seed);
  if (people.length > 0 && personRoll.value < PERSON_SPAWN_CHANCE) {
    const person = people[Math.floor((personRoll.value / PERSON_SPAWN_CHANCE) * people.length)];
    return { food: { pos, teammateId: person.id }, rng: personRoll.seed };
  }
  const appRoll = nextRng(personRoll.seed);
  const app = chooseApp(length, distinct, appRoll.value);
  return { food: { pos, appId: app.id }, rng: appRoll.seed };
}

function spawnMine(blocked: Pos[], rng: number): { mine: Pos | null; rng: number } {
  const open = emptyCells(blocked);
  if (open.length === 0) return { mine: null, rng };
  const rolled = nextRng(rng);
  const index = Math.floor(rolled.value * open.length);
  return { mine: open[index], rng: rolled.seed };
}

export function createInitialState(dateKey: string, runId = dateKey): RunState {
  const snake: Pos[] = [
    { x: 4, y: 8 },
    { x: 3, y: 8 },
    { x: 2, y: 8 },
  ];
  const teammateIds = [TEAMMATES[0].id, TEAMMATES[1].id];
  const spawned = spawnFood(snake, hashDate(dateKey), snake.length, [], teammateIds, []);
  return {
    runId,
    dateKey,
    snake,
    teammateIds,
    direction: 'right',
    queued: [],
    food: spawned.food,
    mine: null,
    endReason: null,
    score: 0,
    streak: 0,
    lastAppId: null,
    distinct: [],
    caught: [],
    events: ['Slackbot is the front door. Plug in an app.'],
    status: 'playing',
    tickMs: INITIAL_TICK_MS,
    pickups: 0,
    daily: true,
    rng: spawned.rng,
  };
}

export function queueDirection(state: RunState, next: Direction): RunState {
  if (state.status !== 'playing') return state;
  const pending = state.queued.length > 0 ? state.queued[state.queued.length - 1] : state.direction;
  if (pending === next || OPPOSITE[pending] === next) return state;
  if (state.queued.length >= 2) return state;
  return { ...state, queued: [...state.queued, next] };
}

function pushEvent(events: string[], text: string): string[] {
  return [text, ...events].slice(0, 3);
}

export function step(state: RunState): RunState {
  if (state.status !== 'playing') return state;

  const queued = [...state.queued];
  let direction = state.direction;
  if (queued.length > 0) {
    const next = queued.shift() as Direction;
    if (OPPOSITE[direction] !== next) direction = next;
  }

  const delta = DELTA[direction];
  const head = state.snake[0];
  const nextHead = { x: head.x + delta.x, y: head.y + delta.y };

  if (nextHead.x < 0 || nextHead.y < 0 || nextHead.x >= GRID_SIZE || nextHead.y >= GRID_SIZE) {
    return { ...state, direction, queued, status: 'lost', endReason: 'wall' };
  }

  if (state.mine && samePos(state.mine, nextHead)) {
    return { ...state, direction, queued, status: 'lost', endReason: 'email' };
  }

  const willGrow = state.food !== null && samePos(state.food.pos, nextHead);
  const bodyToCheck = willGrow ? state.snake : state.snake.slice(0, -1);
  if (bodyToCheck.some((part) => samePos(part, nextHead))) {
    return { ...state, direction, queued, status: 'lost', endReason: 'self' };
  }

  const snake = [nextHead, ...state.snake];
  if (!willGrow) {
    snake.pop();
    return { ...state, snake, direction, queued };
  }

  const person = state.food?.teammateId ? TEAMMATE_BY_ID[state.food.teammateId] : undefined;
  const app = person ? undefined : APP_BY_ID[state.food?.appId ?? ''];
  if (!person && !app) return { ...state, direction, queued };
  const isNew = app ? !state.distinct.includes(app.id) : false;
  const streak = app ? (state.lastAppId === app.id ? 1 : state.streak + 1) : state.streak;
  const gained = app
    ? scorePickup({ base: app.points, isNew, streak, daily: state.daily })
    : Math.round(PERSON_POINTS * (state.daily ? DAILY_MULTIPLIER : 1));
  const pickups = state.pickups + 1;
  const tickMs = tickForPickups(pickups);
  const joined = person ?? TEAMMATES[state.teammateIds.length % TEAMMATES.length];
  const teammateIds = state.teammateIds.includes(joined.id) ? state.teammateIds : [...state.teammateIds, joined.id];
  const distinct = app && isNew ? [...state.distinct, app.id] : state.distinct;
  const caught = [...state.caught, person ? person.id : app!.id];

  let events = pushEvent(state.events, person ? `${person.name} joined the conga.` : pickupLine(joined.name, app!.name));
  const streakMessage = streakLine(streak);
  if (streakMessage) events = pushEvent(events, streakMessage);
  if (tickMs < state.tickMs) events = pushEvent(events, speedLine());

  const blocked = state.mine ? [...snake, state.mine] : snake;
  const spawned = spawnFood(blocked, state.rng, snake.length, distinct, teammateIds, caught);
  if (spawned.food && state.snake.length < MEET_LENGTH && snake.length >= MEET_LENGTH && !distinct.includes('meet')) {
    spawned.food = { pos: spawned.food.pos, appId: 'meet' };
  } else if (
    spawned.food
    && state.snake.length < TEAMS_LENGTH
    && snake.length >= TEAMS_LENGTH
    && !distinct.includes('teams')
  ) {
    spawned.food = { pos: spawned.food.pos, appId: 'teams' };
  }
  let mine = state.mine;
  let rng = spawned.rng;
  if (!mine && snake.length >= EMAIL_LENGTH) {
    const mineBlocked = spawned.food ? [...snake, spawned.food.pos] : snake;
    const placed = spawnMine(mineBlocked, rng);
    mine = placed.mine;
    rng = placed.rng;
    if (mine) events = pushEvent(events, emailLine());
  }
  const status: RunStatus = spawned.food ? 'playing' : 'won';

  return {
    ...state,
    snake,
    teammateIds,
    direction,
    queued,
    food: spawned.food,
    mine,
    score: state.score + gained,
    streak,
    lastAppId: app?.id ?? state.lastAppId,
    distinct,
    caught,
    events,
    status,
    tickMs,
    pickups,
    rng,
  };
}

export function runShareText(state: RunState): string {
  const names = state.distinct.map((id) => APP_BY_ID[id]?.name ?? id);
  return shareLine(state.score, state.snake.length, names);
}

export function teammateName(id: string): string {
  return TEAMMATE_BY_ID[id]?.name ?? 'Teammate';
}
