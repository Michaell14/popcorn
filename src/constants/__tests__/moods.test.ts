import { MOOD_OPTIONS, getAllMoods, getMoodColor } from '../moods';

describe('MOOD_OPTIONS', () => {
  it('should have 4 mood zones (red, yellow, blue, green)', () => {
    expect(MOOD_OPTIONS).toHaveProperty('red');
    expect(MOOD_OPTIONS).toHaveProperty('yellow');
    expect(MOOD_OPTIONS).toHaveProperty('blue');
    expect(MOOD_OPTIONS).toHaveProperty('green');
  });

  it('should have moods in red zone', () => {
    expect(MOOD_OPTIONS.red.length).toBeGreaterThan(0);
    expect(MOOD_OPTIONS.red).toContainEqual(
      expect.objectContaining({ label: 'Irritated', value: 'irritated' })
    );
  });

  it('should have moods in yellow zone', () => {
    expect(MOOD_OPTIONS.yellow.length).toBeGreaterThan(0);
    expect(MOOD_OPTIONS.yellow).toContainEqual(
      expect.objectContaining({ label: 'Energized', value: 'energized' })
    );
  });

  it('should have moods in blue zone', () => {
    expect(MOOD_OPTIONS.blue.length).toBeGreaterThan(0);
    expect(MOOD_OPTIONS.blue).toContainEqual(
      expect.objectContaining({ label: 'Down', value: 'down' })
    );
  });

  it('should have moods in green zone', () => {
    expect(MOOD_OPTIONS.green.length).toBeGreaterThan(0);
    expect(MOOD_OPTIONS.green).toContainEqual(
      expect.objectContaining({ label: 'Calm', value: 'calm' })
    );
  });

  it('should have "Calm" in green zone', () => {
    const calmMood = MOOD_OPTIONS.green.find(m => m.value === 'calm');
    expect(calmMood).toBeDefined();
    expect(calmMood?.label).toBe('Calm');
    expect(calmMood?.color).toBe('#4ade80');
  });

  it('should have correct color for each mood', () => {
    MOOD_OPTIONS.red.forEach(mood => {
      expect(mood.color).toMatch(/#[a-f0-9]{6}/i);
    });
    MOOD_OPTIONS.yellow.forEach(mood => {
      expect(mood.color).toMatch(/#[a-f0-9]{6}/i);
    });
    MOOD_OPTIONS.blue.forEach(mood => {
      expect(mood.color).toMatch(/#[a-f0-9]{6}/i);
    });
    MOOD_OPTIONS.green.forEach(mood => {
      expect(mood.color).toMatch(/#[a-f0-9]{6}/i);
    });
  });

  it('should have at least 6 moods in red zone (from wireframe)', () => {
    expect(MOOD_OPTIONS.red.length).toBe(6);
  });

  it('should have at least 8 moods in yellow zone (from wireframe)', () => {
    expect(MOOD_OPTIONS.yellow.length).toBe(8);
  });

  it('should have at least 3 moods in blue zone (from wireframe)', () => {
    expect(MOOD_OPTIONS.blue.length).toBe(3);
  });

  it('should have at least 4 moods in green zone (from wireframe)', () => {
    expect(MOOD_OPTIONS.green.length).toBe(4);
  });
});

describe('getAllMoods', () => {
  it('should return all moods from all zones', () => {
    const allMoods = getAllMoods();
    const expectedTotal =
      MOOD_OPTIONS.red.length +
      MOOD_OPTIONS.yellow.length +
      MOOD_OPTIONS.blue.length +
      MOOD_OPTIONS.green.length;

    expect(allMoods.length).toBe(expectedTotal);
  });

  it('should return an array of mood options', () => {
    const allMoods = getAllMoods();
    expect(Array.isArray(allMoods)).toBe(true);
    expect(allMoods.length).toBeGreaterThan(0);
  });

  it('should include moods from all zones', () => {
    const allMoods = getAllMoods();
    const values = allMoods.map(m => m.value);

    expect(values).toContain('irritated'); // red
    expect(values).toContain('energized'); // yellow
    expect(values).toContain('down'); // blue
    expect(values).toContain('calm'); // green
  });

  it('should have all moods with required properties', () => {
    const allMoods = getAllMoods();
    allMoods.forEach(mood => {
      expect(mood).toHaveProperty('label');
      expect(mood).toHaveProperty('value');
      expect(mood).toHaveProperty('color');
      expect(typeof mood.label).toBe('string');
      expect(typeof mood.value).toBe('string');
      expect(typeof mood.color).toBe('string');
    });
  });
});

describe('getMoodColor', () => {
  it('should return correct color for "calm"', () => {
    const color = getMoodColor('calm');
    expect(color).toBe('#4ade80');
  });

  it('should return correct color for "energized"', () => {
    const color = getMoodColor('energized');
    expect(color).toBe('#fbbf24');
  });

  it('should return correct color for "irritated"', () => {
    const color = getMoodColor('irritated');
    expect(color).toBe('#ef4444');
  });

  it('should return correct color for "down"', () => {
    const color = getMoodColor('down');
    expect(color).toBe('#60a5fa');
  });

  it('should return default green color for unknown mood', () => {
    const color = getMoodColor('unknown_mood');
    expect(color).toBe('#4ade80');
  });

  it('should return default green color for empty string', () => {
    const color = getMoodColor('');
    expect(color).toBe('#4ade80');
  });

  it('should handle all defined moods without error', () => {
    const allMoods = getAllMoods();
    allMoods.forEach(mood => {
      const color = getMoodColor(mood.value);
      expect(color).toBeTruthy();
      expect(color).toMatch(/#[a-f0-9]{6}/i);
    });
  });
});
