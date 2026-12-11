import { useRef, type CSSProperties, type PointerEvent } from 'react';
import { TEAMMATE_BY_ID } from '../data/teammates';
import { GRID_SIZE, type Direction, type Food, type RunState } from '../game/engine';
import AppPickup from './AppPickup';
import TeammateAvatar from './TeammateAvatar';

interface SnakeBoardProps {
  state: RunState;
  onSwipe: (direction: Direction) => void;
}

const SWIPE_MIN_PX = 18;

function swipeDirection(dx: number, dy: number): Direction | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_MIN_PX) return null;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

function CaughtIcon({ id }: { id: string }) {
  if (TEAMMATE_BY_ID[id]) return <TeammateAvatar id={id} />;
  return <AppPickup appId={id} />;
}

function FoodIcon({ food }: { food: Food }) {
  if (food.teammateId) return <TeammateAvatar id={food.teammateId} />;
  return <AppPickup appId={food.appId ?? ''} />;
}

const cellStyle = (x: number, y: number) => ({
  left: `${(x / GRID_SIZE) * 100}%`,
  top: `${(y / GRID_SIZE) * 100}%`,
});

const SnakeBoard = ({ state, onSwipe }: SnakeBoardProps) => {
  const origin = useRef<{ id: number; x: number; y: number } | null>(null);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') return;
    origin.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = origin.current;
    if (!start || start.id !== event.pointerId) return;
    const direction = swipeDirection(event.clientX - start.x, event.clientY - start.y);
    if (!direction) return;
    onSwipe(direction);
    origin.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };

  const endSwipe = () => {
    origin.current = null;
  };

  return (
    <div
      className="board"
      role="application"
      aria-label="Slack Sleigh board"
      style={{ '--grid-size': GRID_SIZE } as CSSProperties}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endSwipe}
      onPointerCancel={endSwipe}
    >
      {state.food && (
        <div className="cell food" style={cellStyle(state.food.pos.x, state.food.pos.y)}>
          <FoodIcon food={state.food} />
        </div>
      )}
      {state.mine && (
        <div className="cell mine" style={cellStyle(state.mine.x, state.mine.y)} data-part="mine">
          <img src="/logos/email.svg" alt="Email mine" className="email-mine" />
        </div>
      )}
      {state.snake.map((part, index) => {
        const isHead = index === 0;
        const bodyIndex = index - 1;
        const caughtId = bodyIndex < state.caught.length
          ? state.caught[state.caught.length - 1 - bodyIndex]
          : undefined;
        const teammateId = state.teammateIds[bodyIndex - state.caught.length];
        return (
          <div
            key={`${state.runId}-${index}`}
            className={`cell segment ${isHead ? 'head' : 'body'}`}
            style={cellStyle(part.x, part.y)}
            data-part={isHead ? 'head' : 'body'}
            data-app={caughtId}
            data-x={part.x}
            data-y={part.y}
          >
            {isHead ? (
              <img src="/slackbot.png" alt="Slackbot" className="slackbot" />
            ) : caughtId ? (
              <CaughtIcon id={caughtId} />
            ) : (
              <TeammateAvatar id={teammateId} />
            )}
          </div>
        );
      })}
    </div>
  );
};

export default SnakeBoard;
