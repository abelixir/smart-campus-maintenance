const DEFAULT_DURATION = 60;

const getDuration = (complaint) => Number(complaint?.estimatedDuration) || DEFAULT_DURATION;

const isEligible = (complaint, technician) => {
  const category = String(complaint?.category?.name || '').trim().toLowerCase();

  return (
    technician.isAvailable !== false &&
    (technician.skills || []).some((skill) => skill.toLowerCase() === category)
  );
};

const byPriority = (a, b) =>
  b.priorityScore - a.priorityScore || new Date(a.createdAt) - new Date(b.createdAt);

const byArrival = (a, b) => new Date(a.createdAt) - new Date(b.createdAt);

const buildSchedule = ({ complaints, technicians, method }) => {
  const isPriority = method === 'Priority-Aware';
  const now = Date.now();
  const load = new Map(technicians.map((t) => [String(t._id), t.workloadMinutes || 0]));
  const jobs = new Map(technicians.map((t) => [String(t._id), t.openJobs || 0]));

  const assignments = [...complaints]
    .sort(isPriority ? byPriority : byArrival)
    .map((complaint, index) => {
      const candidates = technicians.filter((t) => isEligible(complaint, t));

      if (method !== 'FCFS') {
        candidates.sort(
          (a, b) =>
            load.get(String(a._id)) - load.get(String(b._id)) ||
            jobs.get(String(a._id)) - jobs.get(String(b._id))
        );
      }

      const technician = candidates[0];
      const base = {
        order: index + 1,
        complaintId: complaint._id,
        complaintTitle: complaint.title,
        priorityScore: complaint.priorityScore,
        estimatedDuration: getDuration(complaint),
        ageMinutes: Math.max(0, (now - new Date(complaint.createdAt || now).getTime()) / 60000),
        method,
      };

      if (!technician) {
        return {
          ...base,
          recommendedTechnicianId: null,
          recommendedTechnicianName: 'Supervisor action needed',
          requiresSupervisorAction: true,
          reason: 'No available technician has the required skill.',
        };
      }

      const key = String(technician._id);
      const startMinute = load.get(key);
      load.set(key, startMinute + base.estimatedDuration);
      jobs.set(key, jobs.get(key) + 1);

      const start = new Date(now + startMinute * 60000);
      const hours = (startMinute / 60).toFixed(1);

      return {
        ...base,
        recommendedTechnicianId: technician._id,
        recommendedTechnicianName: technician.name,
        requiresSupervisorAction: false,
        startMinute,
        scheduledStart: start,
        scheduledEnd: new Date(start.getTime() + base.estimatedDuration * 60000),
        reason: `#${index + 1} in queue. ${technician.name} has the skill and ${hours}h of work ahead. Proposed start: ${start.toLocaleString('en-GB', { timeZone: 'Africa/Addis_Ababa' })}.`,
      };
    });

  return { assignments, load };
};

const average = (values) =>
  values.length
    ? Number((values.reduce((sum, v) => sum + v, 0) / values.length).toFixed(2))
    : 0;

const deviation = (values) => {
  if (!values.length) return 0;
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  return Number(Math.sqrt(average(values.map((v) => (v - mean) ** 2))).toFixed(2));
};

const evaluate = (input, method) => {
  const startedAt = Date.now();
  const { assignments, load } = buildSchedule({ ...input, method });
  const executionTimeMs = Date.now() - startedAt;
  const assigned = assignments.filter((a) => a.recommendedTechnicianId);

  return {
    method,
    averageWaitingTime: average(assigned.map((a) => a.ageMinutes + a.startMinute)),
    criticalResponseTime: average(
      assigned.filter((a) => a.priorityScore >= 4).map((a) => a.ageMinutes + a.startMinute)
    ),
    completionTime: Math.max(0, ...assigned.map((a) => a.startMinute + a.estimatedDuration)),
    workloadBalance: deviation([...load.values()].map((minutes) => minutes / 60)),
    assignmentSuitability: assigned.length ? 100 : 0,
    unassignedCount: assignments.length - assigned.length,
    executionTimeMs,
    assignments,
  };
};

const improvement = (ours, baseline) =>
  baseline ? `${(((baseline - ours) / baseline) * 100).toFixed(1)}% better` : '0% better';

const generateRecommendations = (input) =>
  buildSchedule({ ...input, method: 'Priority-Aware' }).assignments;

const generateFCFSRecommendations = (input) =>
  buildSchedule({ ...input, method: 'FCFS' }).assignments;

const comparePriorityAwareVsFCFS = (input) => {
  const priorityAware = evaluate(input, 'Priority-Aware');
  const fcfs = evaluate(input, 'FCFS');

  const total = (r) => r.averageWaitingTime + r.criticalResponseTime;
  const difference = total(priorityAware) - total(fcfs);
  const similar = Math.abs(difference) <= 0.05 * Math.max(total(priorityAware), total(fcfs), 1);

  return {
    priorityAware,
    fcfs,
    summary: {
      betterMethod: similar ? 'Similar' : difference < 0 ? 'Priority-Aware' : 'FCFS',
      improvements: {
        waitingTimeReduction: improvement(priorityAware.averageWaitingTime, fcfs.averageWaitingTime),
        criticalResponseImprovement: improvement(priorityAware.criticalResponseTime, fcfs.criticalResponseTime),
        workloadBalanceImprovement: improvement(priorityAware.workloadBalance, fcfs.workloadBalance),
      },
    },
  };
};

module.exports = {
  isEligible,
  evaluate,
  generateRecommendations,
  generateFCFSRecommendations,
  comparePriorityAwareVsFCFS,
};