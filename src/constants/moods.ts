export interface MoodOption {
  label: string;
  value: string;
  color: string;
}

export const MOOD_OPTIONS = {
  red: [
    { label: 'Irritated', value: 'irritated', color: '#ef4444' },
    { label: 'Restless', value: 'restless', color: '#ef4444' },
    { label: 'Concerned', value: 'concerned', color: '#ef4444' },
    { label: 'Tense', value: 'tense', color: '#ef4444' },
    { label: 'Uneasy', value: 'uneasy', color: '#ef4444' },
    { label: 'Peeved', value: 'peeved', color: '#dc2626' },
  ],
  yellow: [
    { label: 'Energized', value: 'energized', color: '#fbbf24' },
    { label: 'Eager', value: 'eager', color: '#fbbf24' },
    { label: 'Cheerful', value: 'cheerful', color: '#fbbf24' },
    { label: 'Curious', value: 'curious', color: '#fbbf24' },
    { label: 'Pleasant', value: 'pleasant', color: '#fbbf24' },
    { label: 'Focused', value: 'focused', color: '#f59e0b' },
    { label: 'Pleased', value: 'pleased', color: '#fbbf24' },
    { label: 'Playful', value: 'playful', color: '#fbbf24' },
  ],
  blue: [
    { label: 'Down', value: 'down', color: '#60a5fa' },
    { label: 'Bored', value: 'bored', color: '#60a5fa' },
    { label: 'Tired', value: 'tired', color: '#3b82f6' },
  ],
  green: [
    { label: 'Calm', value: 'calm', color: '#4ade80' },
    { label: 'At Ease', value: 'at_ease', color: '#4ade80' },
    { label: 'Good', value: 'good', color: '#22c55e' },
    { label: 'Thoughtful', value: 'thoughtful', color: '#4ade80' },
  ],
};

export const getAllMoods = (): MoodOption[] => {
  return [
    ...MOOD_OPTIONS.red,
    ...MOOD_OPTIONS.yellow,
    ...MOOD_OPTIONS.blue,
    ...MOOD_OPTIONS.green,
  ];
};

export const getMoodColor = (moodValue: string): string => {
  const allMoods = getAllMoods();
  const mood = allMoods.find((m) => m.value === moodValue);
  return mood?.color || '#ffffff'; // Default to primary white
};
