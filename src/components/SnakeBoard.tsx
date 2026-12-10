import type { CSSProperties } from 'react';
import { GRID_SIZE, type RunState } from '../game/engine';
import AppPickup from './AppPickup';
import TeammateAvatar from './TeammateAvatar';

interface SnakeBoardProps {
  state: RunState;
}

const cellStyle = (x: number, y: number) => ({
  left: `${(x / GRID_SIZE) * 100}%`,
  top: `${(y / GRID_SIZE) * 100}%`,
});

const SnakeBoard = ({ state }: SnakeBoardProps) => {
  return (
    <div className="board" role="application" aria-label="Slack Sleigh board" style={{ '--grid-size': GRID_SIZE } as CSSProperties}>
      {state.food && (
        <div className="cell food" style={cellStyle(state.food.pos.x, state.food.pos.y)}>
          <AppPickup appId={state.food.appId} />
        </div>
      )}
      {state.mine && (
        <div className="cell mine" style={cellStyle(state.mine.x, state.mine.y)} data-part="mine">
          <img src="/logos/email.svg" alt="Email mine" className="email-mine" />
        </div>
      )}
      {state.snake.map((part, index) => {
        const isHead = index === 0;
        const teammateId = state.teammateIds[index - 1];
        return (
          <div
            key={`${state.runId}-${index}`}
            className={`cell segment ${isHead ? 'head' : 'body'}`}
            style={cellStyle(part.x, part.y)}
            data-part={isHead ? 'head' : 'body'}
            data-x={part.x}
            data-y={part.y}
          >
            {isHead ? (
              <img src="/slackbot.png" alt="Slackbot" className="slackbot" />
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
