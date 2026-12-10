import { useEffect, useRef, useState } from 'react';
import { createInitialState, keyToDirection, queueDirection, step, type Direction, type RunState } from '../game/engine';

function todayKey(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function useSnakeGame() {
  const initial = useRef<RunState | null>(null);
  if (!initial.current) initial.current = createInitialState(todayKey(), `run-${Date.now()}`);
  const stateRef = useRef(initial.current);
  const [state, setState] = useState(stateRef.current);
  const [started, setStarted] = useState(false);

  const publish = (next: RunState) => {
    stateRef.current = next;
    setState(next);
  };

  const turn = (direction: Direction) => {
    const current = stateRef.current;
    if (current.status !== 'playing') return;
    const next = queueDirection(current, direction);
    const accepted = next !== current || direction === current.direction;
    if (!accepted) return;
    setStarted(true);
    publish(next);
  };
  const turnRef = useRef(turn);
  turnRef.current = turn;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (stateRef.current.status !== 'playing' || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (target instanceof HTMLElement && (target.isContentEditable || target.matches('input, textarea, select'))) return;
      const direction = keyToDirection(event.key);
      if (!direction) return;
      event.preventDefault();
      turnRef.current(direction);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!started) return;
    let timer = 0;
    const loop = () => {
      const next = step(stateRef.current);
      publish(next);
      if (next.status === 'playing') timer = window.setTimeout(loop, next.tickMs);
    };
    timer = window.setTimeout(loop, stateRef.current.tickMs);
    return () => window.clearTimeout(timer);
  }, [started, state.runId]);

  const reset = () => {
    setStarted(false);
    publish(createInitialState(todayKey(), `run-${Date.now()}`));
  };

  return { state, started, reset, turn };
}
