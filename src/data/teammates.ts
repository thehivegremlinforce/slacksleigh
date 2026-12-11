export interface Teammate {
  id: string;
  name: string;
  skin: string;
  hair: string;
  shirt: string;
  hairStyle: 'short' | 'bob' | 'curly' | 'bun';
}

export const TEAMMATES: Teammate[] = [
  { id: 'maya', name: 'Maya', skin: '#8D5524', hair: '#2B1B12', shirt: '#36C5F0', hairStyle: 'bob' },
  { id: 'sam', name: 'Sam', skin: '#F1C27D', hair: '#3B2A1A', shirt: '#2EB67D', hairStyle: 'short' },
  { id: 'priya', name: 'Priya', skin: '#C68642', hair: '#1A1A1A', shirt: '#E01E5A', hairStyle: 'bun' },
  { id: 'jonah', name: 'Jonah', skin: '#FFDBAC', hair: '#D4A017', shirt: '#4A154B', hairStyle: 'short' },
  { id: 'alex', name: 'Alex', skin: '#E0AC69', hair: '#4A3728', shirt: '#ECB22E', hairStyle: 'curly' },
  { id: 'noor', name: 'Noor', skin: '#6B3E26', hair: '#111111', shirt: '#36C5F0', hairStyle: 'bob' },
  { id: 'luis', name: 'Luis', skin: '#F1C27D', hair: '#1F1A17', shirt: '#2EB67D', hairStyle: 'short' },
  { id: 'hana', name: 'Hana', skin: '#FFDCB1', hair: '#2C2220', shirt: '#E01E5A', hairStyle: 'bun' },
  { id: 'omar', name: 'Omar', skin: '#A56B3C', hair: '#1B120E', shirt: '#4A154B', hairStyle: 'curly' },
  { id: 'elise', name: 'Elise', skin: '#F3D2B5', hair: '#7A3E12', shirt: '#ECB22E', hairStyle: 'bob' },
  { id: 'theo', name: 'Theo', skin: '#8D5524', hair: '#111111', shirt: '#36C5F0', hairStyle: 'short' },
  { id: 'amina', name: 'Amina', skin: '#5C3317', hair: '#0E0E0E', shirt: '#2EB67D', hairStyle: 'bun' },
  { id: 'jordan', name: 'Jordan', skin: '#C68642', hair: '#1A1A1A', shirt: '#36C5F0', hairStyle: 'short' },
  { id: 'riley', name: 'Riley', skin: '#F1C27D', hair: '#7A3E12', shirt: '#E01E5A', hairStyle: 'curly' },
  { id: 'casey', name: 'Casey', skin: '#FFDBAC', hair: '#2C2220', shirt: '#2EB67D', hairStyle: 'bob' },
  { id: 'noah', name: 'Noah', skin: '#8D5524', hair: '#111111', shirt: '#ECB22E', hairStyle: 'short' },
  { id: 'sofia', name: 'Sofia', skin: '#E0AC69', hair: '#3B2A1A', shirt: '#4A154B', hairStyle: 'bun' },
  { id: 'mei', name: 'Mei', skin: '#FFDCB1', hair: '#1B120E', shirt: '#36C5F0', hairStyle: 'bob' },
];

export const TEAMMATE_BY_ID: Record<string, Teammate> = Object.fromEntries(
  TEAMMATES.map((teammate) => [teammate.id, teammate]),
);
