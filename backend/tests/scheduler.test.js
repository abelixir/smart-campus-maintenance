const {
  isEligible,
  evaluate,
  generateRecommendations,
  generateFCFSRecommendations,
  comparePriorityAwareVsFCFS,
} = require('../src/utils/scheduler');

const HOUR = 60 * 60 * 1000;
const complaint = (id, category, priorityScore, hoursOld, estimatedDuration = 60) => ({
  _id: id,
  title: `Complaint ${id}`,
  category: { name: category },
  priorityScore,
  estimatedDuration,
  createdAt: new Date(Date.now() - hoursOld * HOUR),
});
const technician = (id, skills, extra = {}) => ({ _id: id, name: `Tech ${id}`, skills, workloadMinutes: 0, openJobs: 0, ...extra });

describe('isEligible', () => {
  test('requires the matching skill, ignoring case', () => {
    expect(isEligible(complaint('c1', 'Plumbing', 3, 1), technician('t1', ['plumbing']))).toBe(true);
    expect(isEligible(complaint('c1', 'Plumbing', 3, 1), technician('t1', ['Electrical']))).toBe(false);
  });

  test('rejects unavailable technicians', () => {
    expect(isEligible(complaint('c1', 'Plumbing', 3, 1), technician('t1', ['Plumbing'], { isAvailable: false }))).toBe(false);
  });
});

describe('priority-aware scheduling', () => {
  test('orders work by priority score, highest first', () => {
    const result = generateRecommendations({
      complaints: [complaint('low', 'Plumbing', 2, 1), complaint('high', 'Plumbing', 4.8, 1), complaint('mid', 'Plumbing', 3.5, 1)],
      technicians: [technician('t1', ['Plumbing'])],
    });
    expect(result.map((r) => r.complaintId)).toEqual(['high', 'mid', 'low']);
  });

  test('breaks ties by oldest submission first', () => {
    const result = generateRecommendations({
      complaints: [complaint('new', 'Plumbing', 3, 1), complaint('old', 'Plumbing', 3, 50)],
      technicians: [technician('t1', ['Plumbing'])],
    });
    expect(result[0].complaintId).toBe('old');
  });

  test('never recommends a technician without the skill or who is unavailable', () => {
    const result = generateRecommendations({
      complaints: [complaint('c1', 'Plumbing', 4, 1)],
      technicians: [technician('t1', ['Electrical']), technician('t2', ['Plumbing'], { isAvailable: false })],
    });
    expect(result[0].recommendedTechnicianId).toBeNull();
  });

  test('flags work with no eligible technician for supervisor action', () => {
    const [item] = generateRecommendations({ complaints: [complaint('c1', 'HVAC', 4, 1)], technicians: [technician('t1', ['Plumbing'])] });
    expect(item.requiresSupervisorAction).toBe(true);
    expect(item.reason).toMatch(/No available technician/);
  });

  test('picks the technician with the lowest workload', () => {
    const [item] = generateRecommendations({
      complaints: [complaint('c1', 'Plumbing', 4, 1)],
      technicians: [technician('busy', ['Plumbing'], { workloadMinutes: 300 }), technician('free', ['Plumbing'], { workloadMinutes: 60 })],
    });
    expect(item.recommendedTechnicianId).toBe('free');
  });

  test('updates projected workload after each recommendation', () => {
    const result = generateRecommendations({
      complaints: [complaint('a', 'Plumbing', 4, 1, 120), complaint('b', 'Plumbing', 3, 1, 60), complaint('c', 'Plumbing', 2, 1, 60)],
      technicians: [technician('t1', ['Plumbing']), technician('t2', ['Plumbing'])],
    });
    expect(result[0].recommendedTechnicianId).toBe('t1');
    expect(result[1].recommendedTechnicianId).toBe('t2');
    expect(result[2].recommendedTechnicianId).toBe('t2');
    expect(result[2].startMinute).toBe(60);
  });
});

describe('FCFS baseline and comparison', () => {
  const input = () => ({
    complaints: [complaint('old-low', 'Plumbing', 1.5, 100), complaint('new-critical', 'Plumbing', 4.9, 1)],
    technicians: [technician('t1', ['Plumbing'])],
  });

  test('FCFS handles requests in arrival order', () => {
    expect(generateFCFSRecommendations(input()).map((r) => r.complaintId)).toEqual(['old-low', 'new-critical']);
  });

  test('priority-aware responds to the critical request sooner than FCFS', () => {
    const critical = (method) => evaluate(input(), method).assignments.find((a) => a.complaintId === 'new-critical').startMinute;
    expect(critical('Priority-Aware')).toBeLessThan(critical('FCFS'));
  });

  test('comparison reports every metric for both methods', () => {
    const { priorityAware, fcfs, summary } = comparePriorityAwareVsFCFS(input());
    for (const result of [priorityAware, fcfs]) {
      expect(result).toEqual(expect.objectContaining({
        averageWaitingTime: expect.any(Number),
        criticalResponseTime: expect.any(Number),
        completionTime: expect.any(Number),
        workloadBalance: expect.any(Number),
        assignmentSuitability: expect.any(Number),
        executionTimeMs: expect.any(Number),
      }));
    }
    expect(['Priority-Aware', 'FCFS', 'Similar']).toContain(summary.betterMethod);
  });

  test('scheduling 200 requests finishes quickly', () => {
    const skills = ['Plumbing', 'Electrical'];
    const complaints = Array.from({ length: 200 }, (_, i) => complaint(`c${i}`, skills[i % 2], (i % 5) + 1, i % 48));
    const technicians = Array.from({ length: 10 }, (_, i) => technician(`t${i}`, skills));
    expect(evaluate({ complaints, technicians }, 'Priority-Aware').executionTimeMs).toBeLessThan(500);
  });
});