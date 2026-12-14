const DAY_MS = 24 * 60 * 60 * 1000;

// Under 1 day = 1, under 3 = 2, under 7 = 3, under 14 = 4, otherwise 5
const getWaitingLevel = (createdAt, now = Date.now()) => {
  const days = (now - new Date(createdAt || now).getTime()) / DAY_MS;
  if (days < 1) return 1;
  if (days < 3) return 2;
  if (days < 7) return 3;
  if (days < 14) return 4;
  return 5;
};

const calculatePriorityScore = ({ severity, safetyRisk, affectedPeople, waitingLevel }) => {
  const score =
    0.35 * (Number(severity) || 0) +
    0.3 * (Number(safetyRisk) || 0) +
    0.2 * (Number(affectedPeople) || 0) +
    0.15 * (Number(waitingLevel) || 0);

  return Number(score.toFixed(2));
};

module.exports = { calculatePriorityScore, getWaitingLevel };