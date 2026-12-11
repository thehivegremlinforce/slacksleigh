import { useEffect, useRef } from 'react';
import { APP_BY_ID } from './data/apps';
import { EMAIL_LENGTH, SPEED_START_PICKUP, teammateName, type RunState } from './game/engine';
import GameOverModal from './components/GameOverModal';
import Leaderboard from './components/Leaderboard';
import SnakeBoard from './components/SnakeBoard';
import TeammateAvatar from './components/TeammateAvatar';
import VirtualDPad from './components/VirtualDPad';
import { useLeaderboard } from './hooks/useLeaderboard';
import { useSnakeGame } from './hooks/useSnakeGame';

const App = () => {
  const { state, started, reset, turn } = useSnakeGame();
  const { entries, source, loading, addScore } = useLeaderboard();
  const startButton = useRef<HTMLButtonElement>(null);
  const gamepad = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (started && gamepad.current?.getClientRects().length) window.scrollTo(0, 0);
  }, [started]);

  return (
    <div className={`app${started ? ' is-playing' : ''}`}>
      <header className="header">
        <div className="masthead">
          <div className="edition"><img src="/slackbot.png" alt="" /> Slack Sleigh Arcade</div>
          <span className="season"><span aria-hidden="true">✦</span> Holiday edition</span>
        </div>
        <div className="hero">
          <div className="title-block">
            <p className="eyebrow connection-modes">
              <span>Human to Human</span><span aria-hidden="true">·</span>
              <span>Human to AI</span><span aria-hidden="true">·</span>
              <span>AI to AI</span>
            </p>
            <h1 className="game-title"><img src="/logos/slack.svg" alt="Slack" /> Sleigh</h1>
            <p className="tagline">Sleigh your work with the multiplayer experience.</p>
            <p className="subtitle">Collect the apps you love, grow your thread, and see how far your team can go.</p>
          </div>
        </div>
      </header>

      <main className="main-row">
        <section className="card board-column" aria-labelledby="board-title">
          <header className="board-header">
            <div>
              <p className="eyebrow"><span aria-hidden="true">✦</span> Daily challenge</p>
              <h2 id="board-title">The game board</h2>
            </div>
            {!started ? (
              <button ref={startButton} type="button" className="primary start-button" onClick={() => turn('right')}>
                Start run <span aria-hidden="true">→</span>
              </button>
            ) : (
              <span className={`run-status${state.status === 'playing' ? ' live' : ''}`}>
                {state.status === 'playing' ? 'In play' : 'Run finished'}
              </span>
            )}
          </header>
          <div className="playfield">
            <dl className="stats">
              <div><dt>Score</dt><dd>{state.score.toLocaleString()}</dd></div>
              <div><dt>Network size</dt><dd>{state.snake.length}</dd></div>
              <div><dt>Apps collected</dt><dd>{state.distinct.length}</dd></div>
            </dl>
            <SnakeBoard state={state} onSwipe={turn} />
            <div className="board-caption">
              {state.food && (
                <span>On the board: <strong>{
                  state.food.teammateId
                    ? teammateName(state.food.teammateId)
                    : APP_BY_ID[state.food.appId ?? '']?.name
                }</strong></span>
              )}
              {state.mine && <span className="hazard-label"><img src="/logos/email.svg" alt="" /> Email mine active</span>}
            </div>
            <p className="swipe-hint">Swipe the board to steer, or tap the gamepad.</p>
            <VirtualDPad containerRef={gamepad} onMove={turn} />
          </div>
          <div className="play-guide">
            <p className="keyboard-hint"><kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd> or <kbd>WASD</kbd> to steer</p>
            <p>Avoid walls and your own thread. The pace picks up at {SPEED_START_PICKUP} catches, and the email mine lands at {EMAIL_LENGTH} pieces.</p>
          </div>
        </section>
        <aside className="sidebar" aria-label="Scores, thread activity, and AI connections">
          <Leaderboard entries={entries} source={source} loading={loading} />
          <ThreadCard state={state} />
          <EventsCard state={state} />
          <ConnectionsCard />
        </aside>
      </main>

      <footer className="footer">
        <p>Made by Brian D&apos;Souza with ❤️ in Australia 🇦🇺</p>
        <span aria-hidden="true">✦</span>
        <p>Logos belong to their owners</p>
      </footer>

      {state.status !== 'playing' && (
        <GameOverModal key={state.runId} state={state} onSubmit={addScore} onAgain={() => {
          reset();
          requestAnimationFrame(() => startButton.current?.focus());
        }} />
      )}
    </div>
  );
};

const ThreadCard = ({ state }: { state: RunState }) => {
  return (
    <section className="card side-card">
      <header className="card-heading">
        <h2>Your thread</h2>
        <span className="badge">{state.snake.length} members</span>
      </header>
      <ul className="roster">
        <li>
          <img src="/slackbot.png" alt="" className="roster-bot" />
          <span>Slackbot</span>
        </li>
        {state.teammateIds.map((id, index) => (
          <li key={`${state.runId}-${id}-${index}`}>
            <TeammateAvatar id={id} />
            <span>{teammateName(id)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};

const EventsCard = ({ state }: { state: RunState }) => {
  return (
    <section className="card side-card">
      <header className="card-heading"><h2>Thread activity</h2></header>
      <ul className="events">
        {state.events.map((event, index) => (
          <li key={`${event}-${index}`}>{event}</li>
        ))}
      </ul>
    </section>
  );
};

const ConnectionsCard = () => (
  <section className="card side-card" aria-labelledby="connections-title">
    <header className="card-heading"><h2 id="connections-title">How AI connects</h2></header>
    <p className="connections-intro">Every pickup brings an app into your thread. In Slack, people and agents work together with shared context from channels and threads.</p>
    <dl className="connections-list">
      <div>
        <dt>MCP <span>Model Context Protocol</span></dt>
        <dd>Connects agents to tools and Slack context, within the permissions of the person they work for.</dd>
      </div>
      <div>
        <dt>A2A <span>Agent2Agent</span> <span className="badge upcoming">Coming soon</span></dt>
        <dd>Slackbot will hand work from one agent to the next, with people in the loop at every step.</dd>
      </div>
    </dl>
    <p className="connections-example"><strong>Picture it:</strong> A triage agent flags a bug, a coding agent proposes a fix, and a teammate approves it in the thread.</p>
    <a
      className="connections-link"
      href="https://slack.com/intl/en-au/resources/why-use-slack/ai-agent-infrastructure"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Learn how Slack supports AI agents (opens in a new tab)"
    >
      Learn how Slack supports AI agents <span aria-hidden="true">↗</span>
    </a>
  </section>
);

export default App;
