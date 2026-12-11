import { useEffect, useRef, useState } from 'react';
import { AI_APP_IDS, APP_BY_ID } from '../data/apps';
import {
  collisionSubtitle, collisionTitle, emailSubtitle, emailTitle, impactClosing, runImpact, winSubtitle, winTitle,
} from '../data/deckMessaging';
import { runShareText, teammateName, type RunState } from '../game/engine';
import type { ScoreInput } from '../shared/leaderboard';
import AppPickup from './AppPickup';
import TeammateAvatar from './TeammateAvatar';

interface GameOverModalProps {
  state: RunState;
  onSubmit: (input: ScoreInput) => Promise<string>;
  onAgain: () => void;
}

const GameOverModal = ({ state, onSubmit, onAgain }: GameOverModalProps) => {
  const [name, setName] = useState('');
  const [posted, setPosted] = useState(false);
  const [posting, setPosting] = useState(false);
  const [note, setNote] = useState('');
  const [copyNote, setCopyNote] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const won = state.status === 'won';
  const openedEmail = state.endReason === 'email';
  const text = runShareText(state);
  const aiAgents = state.distinct.filter((id) => AI_APP_IDS.has(id)).length;
  const impact = runImpact({
    teammates: state.teammateIds.length,
    aiAgents,
    workApps: state.distinct.length - aiAgents,
    openedEmail,
  });

  useEffect(() => {
    const dialog = dialogRef.current!;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    titleRef.current?.focus();
    return () => {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    };
  }, []);

  const submit = async () => {
    if (posted || posting) return;
    setPosting(true);
    setNote('');
    try {
      const message = await onSubmit({ name, score: state.score, length: state.snake.length, apps: state.distinct });
      setPosted(true);
      setNote(message);
    } catch {
      setNote('Could not post your score. Please try again.');
    } finally {
      setPosting(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyNote('Run copied.');
    } catch {
      setCopyNote('Could not copy. You can select the run summary below.');
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby="end-title"
      aria-describedby="end-description end-thanks"
      onCancel={(event) => event.preventDefault()}
    >
      <header className="result-header">
        <p className="eyebrow"><span aria-hidden="true">✦</span> Run recap</p>
        <h2 id="end-title" ref={titleRef} tabIndex={-1}>{won ? winTitle() : openedEmail ? emailTitle() : collisionTitle()}</h2>
        <p id="end-description" className="modal-sub">
          {won ? winSubtitle() : openedEmail ? emailSubtitle() : collisionSubtitle(state.endReason === 'wall')}
        </p>
        <p id="end-thanks" className="modal-thanks">Thanks for playing Slack Sleigh! We’re glad you joined us.</p>
      </header>
      <dl className="stats result-stats">
        <div><dt>Final score</dt><dd>{state.score.toLocaleString()}</dd></div>
        <div><dt>Network size</dt><dd>{state.snake.length}</dd></div>
        <div><dt>Apps collected</dt><dd>{state.distinct.length}</dd></div>
      </dl>
      <section className="result-section impact" aria-labelledby="impact-title">
        <h3 id="impact-title">What your thread achieved</h3>
        <dl className="impact-list">
          {impact.map((line) => (
            <div key={line.mode}>
              <dt>{line.mode}</dt>
              <dd>{line.text}</dd>
            </div>
          ))}
        </dl>
        <p className="impact-closing">{impactClosing()}</p>
      </section>
      <section className="result-section">
        <h3>Your thread</h3>
        <div className="end-roster" aria-label="Thread roster">
          <img src="/slackbot.png" alt="Slackbot" className="end-slackbot" />
          {state.teammateIds.map((id, index) => (
            <TeammateAvatar key={`${id}-${index}`} id={id} label={teammateName(id)} />
          ))}
        </div>
      </section>
      <section className="result-section">
        <h3>Apps collected</h3>
        <div className="end-apps">
          {state.distinct.length === 0 ? (
            <span className="empty">None this run</span>
          ) : (
            state.distinct.map((id) => (
              <span key={id} className="end-app">
                <AppPickup appId={id} />
                <small>{APP_BY_ID[id]?.name}</small>
              </span>
            ))
          )}
        </div>
      </section>
      <form className="result-section" onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}>
        <label className="name-label" htmlFor="player-name">
          Your name
        </label>
        <input
          id="player-name"
          value={name}
          maxLength={24}
          placeholder="Your name"
          onChange={(event) => setName(event.target.value)}
          disabled={posted || posting}
        />
        <div className="modal-actions">
          <button type="submit" className="primary" disabled={posted || posting}>
            {posting ? 'Posting…' : posted ? 'Score posted' : 'Post to the board'}
          </button>
          <button type="button" className="secondary" onClick={onAgain}>
            Play again
          </button>
        </div>
        {note && <p className="modal-note" role="status">{note}</p>}
      </form>
      <section className="result-section share">
        <button type="button" className="text-button" onClick={() => void copy()}>Copy run</button>
        {copyNote && <p className="modal-note" role="status">{copyNote}</p>}
        <p className="share-line">{text}</p>
      </section>
    </dialog>
  );
};

export default GameOverModal;
