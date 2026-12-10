import type { Teammate } from '../data/teammates';
import { TEAMMATE_BY_ID } from '../data/teammates';

function hairPath(style: Teammate['hairStyle']): string {
  switch (style) {
    case 'bob':
      return 'M16 30 Q16 12 32 11 Q48 12 48 30 Q42 18 32 18 Q22 18 16 30';
    case 'curly':
      return 'M18 28 Q12 14 26 14 Q32 6 40 14 Q52 12 46 30 Q38 18 32 18 Q24 18 18 28';
    case 'bun':
      return 'M20 28 Q20 14 32 13 Q44 14 44 28 Q38 18 32 18 Q26 18 20 28 M26 12 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0';
    default:
      return 'M18 28 Q18 14 32 12 Q46 14 46 26 L42 22 Q32 16 22 22 Z';
  }
}

interface TeammateAvatarProps {
  id: string;
  label?: string;
}

const TeammateAvatar = ({ id, label }: TeammateAvatarProps) => {
  const teammate = TEAMMATE_BY_ID[id];
  if (!teammate) return null;

  return (
    <svg viewBox="0 0 64 64" className="avatar" role="img" aria-label={label ?? teammate.name}>
      <circle cx="32" cy="32" r="30" fill={teammate.shirt} />
      <circle cx="32" cy="30" r="14" fill={teammate.skin} />
      <path d={hairPath(teammate.hairStyle)} fill={teammate.hair} />
      <circle cx="27" cy="30" r="1.7" fill="#1d1c1d" />
      <circle cx="37" cy="30" r="1.7" fill="#1d1c1d" />
      <path d="M27 35 Q32 39 37 35" fill="none" stroke="#1d1c1d" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
};

export default TeammateAvatar;
