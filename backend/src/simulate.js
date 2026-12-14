const fs = require('fs');
const path = require('path');
const { evaluate } = require('./utils/scheduler');
const { calculatePriorityScore, getWaitingLevel } = require('./utils/priorityScore');

const SKILLS = ['Electrical', 'Plumbing', 'HVAC', 'Cleaning', 'Furniture', 'Security'];
const METHODS = ['FCFS', 'FCFS-Balanced', 'Priority-Aware'];
const METRICS = ['averageWaitingTime', 'criticalResponseTime', 'completionTime', 'workloadBalance', 'assignmentSuitability', 'unassignedCount', 'executionTimeMs'];
const RUNS = 30;

// Seeded random numbers, so every run can be reproduced
const random = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;

const makeData = (size, seed) => {
  const rand = random(seed);
  const int = (min, max) => min + Math.floor(rand() * (max - min + 1));

  const technicians = Array.from({ length: 10 }, (_, i) => ({
    _id: `t${i}`,
    name: `Tech ${i + 1}`,
    skills: [...new Set([SKILLS[i % SKILLS.length], SKILLS[int(0, SKILLS.length - 1)]])],
    workloadMinutes: int(0, 4) * 60,
  }));

  const complaints = Array.from({ length: size }, (_, i) => {
    const createdAt = new Date(Date.now() - int(0, 14 * 24 * 60) * 60000);
    const ratings = {
      severity: int(1, 5),
      safetyRisk: int(1, 5),
      affectedPeople: int(1, 5),
      waitingLevel: getWaitingLevel(createdAt),
    };

    return {
      _id: `c${i}`,
      title: `Request ${i + 1}`,
      category: { name: SKILLS[int(0, SKILLS.length - 1)] },
      estimatedDuration: int(1, 8) * 30,
      createdAt,
      priorityScore: calculatePriorityScore(ratings),
    };
  });

  return { complaints, technicians };
};

const rows = [['requests', 'method', ...METRICS]];

for (const size of [50, 100, 200]) {
  const data = Array.from({ length: RUNS }, (_, run) => makeData(size, size * 1000 + run + 1));

  for (const method of METHODS) {
    const results = data.map((d) => evaluate(d, method));
    const means = METRICS.map((m) => (results.reduce((sum, r) => sum + r[m], 0) / RUNS).toFixed(2));
    rows.push([size, method, ...means]);
  }
}

const file = path.join(__dirname, '../evaluation-results.csv');
fs.writeFileSync(file, rows.map((r) => r.join(',')).join('\n'));
console.table(rows.slice(1).map((r) => Object.fromEntries(rows[0].map((key, i) => [key, r[i]]))));
console.log(`SYNTHETIC data, mean of ${RUNS} runs. Saved to ${file}`);