import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import StatusBadge from '../components/ui/StatusBadge';

const statusOptions = [
  'Submitted',
  'Reviewed',
  'Scheduled',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
  'Rejected',
];

const getStatusBadgeType = (status) => {
  if (status === 'In Progress') return 'InProgress';
  return status;
};

const getStatusLabel = (status) => {
  if (status === 'In Progress') return 'In Progress';
  return status;
};

const getTechnicianAction = (status) => {
  if (status === 'Assigned') {
    return { label: 'Start Work', nextStatus: 'In Progress' };
  }

  if (status === 'In Progress') {
    return { label: 'Mark as Resolved', nextStatus: 'Resolved' };
  }

  return null;
};

const getSupervisorNextStatuses = (status) => {
  if (status === 'Submitted') return ['Reviewed', 'Rejected'];
  if (status === 'Reviewed') return ['Scheduled', 'Rejected'];
  if (status === 'Scheduled') return ['Assigned', 'Rejected'];
  if (status === 'Assigned') return ['In Progress', 'Rejected'];
  if (status === 'In Progress') return ['Resolved', 'Rejected'];
  if (status === 'Resolved') return ['Closed'];
  return [];
};

export default function Dashboard() {
  const { user, token } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [users, setUsers] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [evaluation, setEvaluation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [technicianFilter, setTechnicianFilter] = useState('open');

  const role = user?.role || 'reporter';
  const currentUserId = String(user?.id || user?._id || '');

  const fetchComplaints = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/complaints', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || 'Unable to load complaints.');
      setComplaints(data.complaints || []);
    } catch (err) {
      setError(err.message || 'Failed to load complaints.');
    }
  };

  const fetchUsers = async () => {
    if (!['supervisor', 'admin'].includes(role)) return;
    try {
      const response = await fetch('http://localhost:5000/api/admin/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || 'Unable to load technicians.');
      const technicians = (data.users || []).filter((person) => person.role === 'technician');
      setUsers(technicians);
    } catch (err) {
      setError(err.message || 'Failed to load technician list.');
    }
  };

  const fetchRecommendations = async () => {
    if (!['supervisor', 'admin'].includes(role)) return;
    try {
      const response = await fetch('http://localhost:5000/api/complaints/recommendations', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || 'Unable to load recommendations.');
      setRecommendations(data.recommendations || []);
    } catch (err) {
      setError(err.message || 'Failed to load technician recommendations.');
    }
  };

  const fetchEvaluation = async () => {
    if (!['supervisor', 'admin'].includes(role)) return;
    try {
      const response = await fetch('http://localhost:5000/api/complaints/evaluation', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || 'Unable to load comparison data.');
      setEvaluation(data);
    } catch (err) {
      console.error(err);
    }
  };

  const reloadData = async () => {
    await Promise.all([fetchComplaints(), fetchUsers(), fetchRecommendations(), fetchEvaluation()]);
  };

  useEffect(() => {
    if (!token) return;
    const loadData = async () => {
      setLoading(true);
      setError('');
      await reloadData();
      setLoading(false);
    };
    loadData();
  }, [token, role]);

  const updateComplaintStatus = async (complaintId, newStatus) => {
    try {
      const response = await fetch(`http://localhost:5000/api/complaints/${complaintId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus, note: `Status changed to ${newStatus}` }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || 'Unable to update complaint status.');
      setActionMessage(`Status updated to ${newStatus}`);
      await reloadData();
    } catch (err) {
      setError(err.message || 'Failed to update complaint status.');
    }
  };

  const assignComplaint = async (complaintId, technicianId, isOverride = false, reason = '') => {
    try {
      const response = await fetch(`http://localhost:5000/api/complaints/${complaintId}/assign`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          technicianId,
          note: isOverride ? 'Manual override assignment' : 'Assigned from recommendation',
          isOverride,
          overrideReason: isOverride ? reason : undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || 'Unable to assign complaint.');
      setActionMessage(isOverride ? 'Manual assignment completed' : 'Recommendation approved');
      await reloadData();
      return data.complaint;
    } catch (err) {
      setError(err.message || 'Failed to assign complaint.');
      return null;
    }
  };

  const approveRecommendation = async (recommendation) => {
    if (!recommendation?.recommendedTechnicianId || recommendation.requiresSupervisorAction) return;
    await assignComplaint(recommendation.complaintId, recommendation.recommendedTechnicianId, false);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <Card className="p-10 text-center text-sm text-slate-600">
          <div className="mx-auto mb-4 h-10 w-10 animate-pulse rounded-full bg-blue-100" />
          Loading dashboard...
        </Card>
      </div>
    );
  }

  const reporterComplaints = complaints.filter((item) => {
    const reporterId = String(item.reporter?._id || item.reporter?.id || item.reporter || '');
    return reporterId === currentUserId;
  });

  // Backend already filters assigned complaints for technicians
  const assignedComplaints =
    role === 'technician'
      ? complaints
      : complaints.filter((item) => {
          const assignedId = String(item.assignedTo?._id || item.assignedTo?.id || item.assignedTo || '');
          return assignedId === currentUserId;
        });

  const openAssignedComplaints = assignedComplaints.filter(
    (item) => !['Resolved', 'Closed'].includes(item.status)
  );

  const technicianVisibleComplaints = assignedComplaints.filter((item) => {
    if (technicianFilter === 'open') return ['Assigned', 'In Progress'].includes(item.status);
    if (technicianFilter === 'resolved') return ['Resolved', 'Closed'].includes(item.status);
    return true;
  });

  const pendingSupervisorComplaints = complaints.filter(
    (item) => !['Resolved', 'Closed', 'Rejected'].includes(item.status)
  );

  const needsReview = complaints.filter((item) =>
    ['Submitted', 'Reviewed'].includes(item.status)
  );

  const reporterSummaryCards = [
    { label: 'Your complaints', value: reporterComplaints.length, icon: '📌', tint: 'bg-blue-100 text-blue-700' },
    {
      label: 'Open',
      value: reporterComplaints.filter((i) => !['Resolved', 'Closed'].includes(i.status)).length,
      icon: '🕒',
      tint: 'bg-amber-100 text-amber-700',
    },
    {
      label: 'Resolved',
      value: reporterComplaints.filter((i) => i.status === 'Resolved').length,
      icon: '✅',
      tint: 'bg-emerald-100 text-emerald-700',
    },
  ];

  const technicianSummaryCards = [
    { label: 'Assigned work', value: assignedComplaints.length, icon: '🧰', tint: 'bg-blue-100 text-blue-700' },
    { label: 'Open tasks', value: openAssignedComplaints.length, icon: '⚡', tint: 'bg-violet-100 text-violet-700' },
    {
      label: 'Resolved',
      value: assignedComplaints.filter((i) => i.status === 'Resolved').length,
      icon: '🏁',
      tint: 'bg-emerald-100 text-emerald-700',
    },
  ];

  const supervisorSummaryCards = [
    { label: 'Total queue', value: pendingSupervisorComplaints.length, icon: '🧾', tint: 'bg-sky-100 text-sky-700' },
    { label: 'Needs review', value: needsReview.length, icon: '🩺', tint: 'bg-amber-100 text-amber-700' },
    { label: 'Recommendations', value: recommendations.length, icon: '🤖', tint: 'bg-violet-100 text-violet-700' },
    { label: 'Technicians', value: users.length, icon: '👷', tint: 'bg-emerald-100 text-emerald-700' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 rounded-[30px] border border-slate-200 bg-white/80 p-6 shadow-[0_18px_45px_rgba(15,23,42,0.04)] backdrop-blur-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-blue-600">
              Operations overview
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-[-0.04em] text-slate-900">Dashboard</h1>
          </div>
          {role === 'reporter' && (
            <Link
              to="/submit-complaint"
              className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Submit new complaint
            </Link>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {actionMessage && (
        <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {actionMessage}
        </div>
      )}

      {/* Reporter */}
      {role === 'reporter' && (
        <>
          <div className="grid gap-5 md:grid-cols-3">
            {reporterSummaryCards.map((card) => (
              <Card key={card.label} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">{card.label}</p>
                    <div className="mt-4 text-3xl font-bold tracking-[-0.06em] text-slate-900">{card.value}</div>
                  </div>
                  <div className={`flex h-11 w-11 items-center justify-center rounded-2xl text-lg ${card.tint}`}>
                    {card.icon}
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Card className="mt-8 overflow-hidden p-0">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-lg font-semibold text-slate-900">Recent complaints</h2>
            </div>
            <div className="divide-y divide-slate-200">
              {reporterComplaints.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-slate-500">
                  No complaints yet. Submit your first report to get started.
                </div>
              ) : (
                reporterComplaints.slice(0, 5).map((complaint) => (
                  <div
                    key={complaint._id}
                    className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center md:justify-between"
                  >
                    <div>
                      <Link
                        to={`/complaint/${complaint._id}`}
                        className="text-sm font-semibold text-slate-900 hover:text-blue-600"
                      >
                        {complaint.title}
                      </Link>
                      <p className="mt-1 text-sm text-slate-500">
                        {complaint.location?.name || complaint.location}
                      </p>
                    </div>
                    <StatusBadge
                      label={getStatusLabel(complaint.status)}
                      type={getStatusBadgeType(complaint.status)}
                    />
                  </div>
                ))
              )}
            </div>
          </Card>
        </>
      )}

      {/* Technician */}
      {role === 'technician' && (
        <>
          <div className="mb-6 grid gap-5 md:grid-cols-3">
            {technicianSummaryCards.map((card) => (
              <Card key={card.label} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">{card.label}</p>
                    <div className="mt-4 text-3xl font-bold tracking-[-0.06em] text-slate-900">{card.value}</div>
                  </div>
                  <div className={`flex h-11 w-11 items-center justify-center rounded-2xl text-lg ${card.tint}`}>
                    {card.icon}
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Card className="overflow-hidden p-0">
            <div className="border-b border-slate-200 px-5 py-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-lg font-semibold text-slate-900">My Tasks</h2>
                <div className="inline-flex rounded-full bg-slate-100 p-1">
                  {['open', 'resolved', 'all'].map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setTechnicianFilter(filter)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition ${
                        technicianFilter === filter
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {filter === 'open' ? 'Open' : filter === 'resolved' ? 'Resolved' : 'All'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="divide-y divide-slate-200">
              {technicianVisibleComplaints.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-slate-500">
                  No tasks in this view. New assigned work will appear here.
                </div>
              ) : (
                technicianVisibleComplaints.map((complaint) => {
                  const action = getTechnicianAction(complaint.status);

                  return (
                    <div
                      key={complaint._id}
                      className="flex flex-col gap-4 px-5 py-4 xl:flex-row xl:items-center xl:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/complaint/${complaint._id}`}
                          className="text-base font-semibold text-slate-900 hover:text-blue-600"
                        >
                          {complaint.title}
                        </Link>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                          <span>{complaint.location?.name || complaint.location || 'Campus location'}</span>
                          <span>•</span>
                          <span>Priority score: {Number(complaint.priorityScore || 0).toFixed(2)}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 xl:justify-end">
                        <StatusBadge
                          label={getStatusLabel(complaint.status)}
                          type={getStatusBadgeType(complaint.status)}
                        />

                        {action ? (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => updateComplaintStatus(complaint._id, action.nextStatus)}
                            className="min-w-[150px]"
                          >
                            {action.label}
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </>
      )}

      {/* Supervisor / Admin */}
      {(role === 'supervisor' || role === 'admin') && (
        <>
          <div className="mb-6 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {supervisorSummaryCards.map((card) => (
              <Card key={card.label} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">{card.label}</p>
                    <div className="mt-4 text-3xl font-bold tracking-[-0.06em] text-slate-900">{card.value}</div>
                  </div>
                  <div className={`flex h-11 w-11 items-center justify-center rounded-2xl text-lg ${card.tint}`}>
                    {card.icon}
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Card className="mb-8 rounded-3xl border border-blue-100 bg-gradient-to-r from-blue-50 via-white to-indigo-50 p-5 shadow-[0_18px_40px_rgba(59,130,246,0.05)]">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-600">Supervisor workflow</p>
            <h2 className="mt-2 text-lg font-semibold text-slate-900">Operational checklist</h2>
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-slate-600">
              <li>Open pending complaints and set priority values.</li>
              <li>Save priority assessment and mark as Reviewed.</li>
              <li>Approve recommendation or override technician.</li>
            </ol>
          </Card>

          <Card className="mb-8 overflow-hidden p-0">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-lg font-semibold text-slate-900">Complaints needing priority review</h2>
            </div>
            <div className="divide-y divide-slate-200">
              {needsReview.length === 0 ? (
                <div className="px-5 py-8 text-center text-sm text-slate-500">
                  No complaints waiting for priority review.
                </div>
              ) : (
                needsReview.map((complaint) => (
                  <div
                    key={complaint._id}
                    className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div>
                      <Link
                        to={`/complaint/${complaint._id}`}
                        className="text-sm font-semibold text-slate-900 hover:text-blue-600"
                      >
                        {complaint.title}
                      </Link>
                      <p className="mt-1 text-sm text-slate-500">
                        {complaint.category?.name || 'No category'} • {complaint.location?.name || complaint.location}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge
                        label={getStatusLabel(complaint.status)}
                        type={getStatusBadgeType(complaint.status)}
                      />
                      <Link
                        to={`/complaint/${complaint._id}`}
                        className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
                      >
                        Review priority
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="mb-8 overflow-hidden p-0">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-lg font-semibold text-slate-900">Technician recommendations</h2>
            </div>
            <div className="divide-y divide-slate-200">
              {recommendations.length === 0 ? (
                <div className="px-5 py-8 text-center text-sm text-slate-500">
                  No recommendations yet. Once priority analysis runs, suggestions appear here.
                </div>
              ) : (
                recommendations.map((item) => (
                  <div
                    key={item.complaintId}
                    className="flex flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{item.complaintTitle}</p>
                      <p className="mt-1 text-sm text-slate-500">
                        Priority Score: {item.priorityScore} • {item.reason}
                      </p>
                      <p className="mt-1 text-sm text-blue-600">Recommended: {item.recommendedTechnicianName}</p>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      {!item.requiresSupervisorAction && item.recommendedTechnicianId && (
                        <Button
                          type="button"
                          size="sm"
                          variant="primary"
                          onClick={() => approveRecommendation(item)}
                          className="min-w-[120px]"
                        >
                          Approve
                        </Button>
                      )}
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          const technicianId = e.target.value;
                          e.target.value = '';
                          if (!technicianId) return;

                          const reason = window.prompt('Reason for overriding the recommendation (required):');
                          if (reason && reason.trim()) {
                            assignComplaint(item.complaintId, technicianId, true, reason.trim());
                          }
                        }}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm transition focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-100"
                      >
                        <option value="">Override technician</option>
                        {users.map((tech) => (
                          <option key={tech._id} value={tech._id}>
                            {tech.name}
                            {Array.isArray(tech.skills) && tech.skills.length
                              ? ` (${tech.skills.join(', ')})`
                              : ''}
                          </option>
                        ))}
                      </select>
                      <Link
                        to={`/complaint/${item.complaintId}`}
                        className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                      >
                        Open details
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          {evaluation && (
            <Card className="mb-8 overflow-hidden p-0">
              <div className="border-b border-slate-200 px-5 py-4">
                <h2 className="text-lg font-semibold text-slate-900">Priority-aware vs FCFS</h2>
              </div>
              <div className="grid gap-4 p-5 md:grid-cols-3">
                <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-700">Priority-aware</p>
                  <p className="mt-3 text-2xl font-bold text-slate-900">
                    {evaluation?.priorityAware?.assignments?.length || evaluation?.priorityAware?.length || 0}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-700">FCFS</p>
                  <p className="mt-3 text-2xl font-bold text-slate-900">
                    {evaluation?.fcfs?.assignments?.length || evaluation?.fcfs?.length || 0}
                  </p>
                </div>
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-emerald-700">Pending</p>
                  <p className="mt-3 text-2xl font-bold text-slate-900">
                    {evaluation?.totalPending || needsReview.length}
                  </p>
                </div>
              </div>
            </Card>
          )}

          <Card className="overflow-hidden p-0">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-lg font-semibold text-slate-900">All complaints</h2>
            </div>
            <div className="divide-y divide-slate-200">
              {complaints.map((complaint) => (
                <div
                  key={complaint._id}
                  className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div>
                    <Link
                      to={`/complaint/${complaint._id}`}
                      className="text-sm font-semibold text-slate-900 hover:text-blue-600"
                    >
                      {complaint.title}
                    </Link>
                    <p className="mt-1 text-sm text-slate-500">
                      {complaint.reporter?.name || 'Unknown'} • {complaint.category?.name || 'No category'} • {complaint.location?.name || complaint.location}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge
                      label={getStatusLabel(complaint.status)}
                      type={getStatusBadgeType(complaint.status)}
                    />
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                      Score: {Number(complaint.priorityScore || 1).toFixed(2)}
                    </span>
                    {['Submitted', 'Reviewed', 'Scheduled', 'Assigned', 'In Progress', 'Resolved'].includes(
                      complaint.status
                    ) && (
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) {
                            updateComplaintStatus(complaint._id, e.target.value);
                          }
                        }}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm transition focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-100"
                      >
                        <option value="">Next status</option>
                        {getSupervisorNextStatuses(complaint.status).map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}