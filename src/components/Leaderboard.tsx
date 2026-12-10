import type { LeaderboardEntry } from '../shared/leaderboard';

interface LeaderboardProps {
  entries: LeaderboardEntry[];
  source: 'remote' | 'local';
  loading: boolean;
}

const Leaderboard = ({ entries, source, loading }: LeaderboardProps) => {
  return (
    <section className="card side-card" aria-labelledby="leaderboard-title">
      <header className="card-heading">
        <h2 id="leaderboard-title"><span className="gold" aria-hidden="true">✦ </span>Top threads</h2>
        <span className="badge">{source === 'remote' ? 'Shared board' : 'This browser only'}</span>
      </header>
      {loading ? (
        <p className="empty">Loading threads…</p>
      ) : entries.length === 0 ? (
        <div className="empty-board">
          <strong>First place is up for grabs.</strong>
          <p>Finish a run and post your score to claim it.</p>
        </div>
      ) : (
        <ol className="board-list">
          {entries.map((entry, index) => (
            <li key={`${entry.name}-${entry.date}-${index}`}>
              <span className="rank">#{index + 1}</span>
              <span className="who">
                <strong>{entry.name}</strong>
                <small>{entry.length} in the thread</small>
              </span>
              <span className="points">{entry.score.toLocaleString()}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
};

export default Leaderboard;
