const { calculatePriorityScore, getWaitingLevel } = require('../src/utils/priorityScore');

const DAY = 24 * 60 * 60 * 1000;

describe('calculatePriorityScore', () => {
  test('applies the weights 0.35, 0.30, 0.20, 0.15', () => {
    const score = calculatePriorityScore({ severity: 4, safetyRisk: 3, affectedPeople: 2, waitingLevel: 1 });
    expect(score).toBe(2.85);
  });

  test('stays between 1 and 5 for ratings from 1 to 5', () => {
    const low = calculatePriorityScore({ severity: 1, safetyRisk: 1, affectedPeople: 1, waitingLevel: 1 });
    const high = calculatePriorityScore({ severity: 5, safetyRisk: 5, affectedPeople: 5, waitingLevel: 5 });
    expect(low).toBe(1);
    expect(high).toBe(5);
  });

  test('severity and safety risk matter more than waiting time', () => {
    const base = { severity: 3, safetyRisk: 3, affectedPeople: 3, waitingLevel: 3 };
    const severe = calculatePriorityScore({ ...base, severity: 5 });
    const waited = calculatePriorityScore({ ...base, waitingLevel: 5 });
    expect(severe).toBeGreaterThan(waited);
  });

  test('treats missing values as 0 instead of failing', () => {
    expect(calculatePriorityScore({})).toBe(0);
  });
});

describe('getWaitingLevel', () => {
  const now = Date.now();

  test.each([
    [0, 1],
    [2, 2],
    [5, 3],
    [10, 4],
    [20, 5],
  ])('a complaint %i days old has level %i', (days, level) => {
    expect(getWaitingLevel(new Date(now - days * DAY), now)).toBe(level);
  });
});