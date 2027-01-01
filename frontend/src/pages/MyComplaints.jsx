import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Card from '../components/ui/Card';
import StatusBadge from '../components/ui/StatusBadge';
import API_BASE_URL from '../config.js';

const STATUSES = ['Submitted', 'Reviewed', 'Scheduled', 'Assigned', 'In Progress', 'Resolved', 'Closed', 'Rejected'];
const CATEGORIES = ['Electrical', 'Plumbing', 'HVAC', 'Security', 'Cleaning', 'Furniture', 'Other'];
const field = 'rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700';

const getReference = (c) =>
  c.referenceNumber || `CC-${new Date(c.createdAt).getFullYear()}-${c._id.slice(-8).toUpperCase()}`;

export default function MyComplaints() {
  const { token } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/complaints/my`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Unable to load your complaints.');
        setComplaints(data.complaints || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  const term = search.trim().toLowerCase();
  const visible = complaints.filter(
    (c) =>
      (!status || c.status === status) &&
      (!category || c.category?.name === category) &&
      `${c.title} ${getReference(c)} ${c.location?.name || ''}`.toLowerCase().includes(term)
  );

  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-slate-900">My complaints</h1>
        <Link to="/submit-complaint" className="rounded-full bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white">
          Submit new report
        </Link>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search title, reference or location"
          className={`${field} min-w-60 flex-1`}
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={field}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className={field}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      {error && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {loading && <p className="text-sm text-slate-600">Loading your complaints...</p>}
      {!loading && !error && !visible.length && <p className="text-sm text-slate-500">No complaints found.</p>}

      {visible.map((c) => (
        <Card key={c._id}>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            {c.image && (
              <a href={c.image} target="_blank" rel="noreferrer" className="shrink-0">
                <img src={c.image} alt={c.title} className="h-24 w-36 rounded-xl border border-slate-200 object-cover" />
              </a>
            )}
            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-semibold text-blue-600">{getReference(c)}</span>
                <StatusBadge label={c.status} type={c.status === 'In Progress' ? 'InProgress' : c.status} />
              </div>
              <Link to={`/complaint/${c._id}`} className="block text-xl font-semibold text-slate-900 hover:text-blue-600">
                {c.title}
              </Link>
              <p className="text-sm text-slate-500">
                {c.category?.name || 'Uncategorized'} • {c.location?.name || 'Not specified'} •{' '}
                {new Date(c.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </p>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}