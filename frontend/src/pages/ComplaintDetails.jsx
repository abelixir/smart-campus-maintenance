import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import StatusBadge from '../components/ui/StatusBadge';
import API_BASE_URL from '../config.js';

const API = `${API_BASE_URL}/api/complaints`;
const field = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100';

const WEIGHTS = [
  ['severity', 'Severity', 0.35],
  ['safetyRisk', 'Safety risk', 0.3],
  ['affectedPeople', 'Affected people', 0.2],
  ['waitingLevel', 'Waiting level (automatic)', 0.15],
];

export default function ComplaintDetails() {
  const { id } = useParams();
  const { token, user } = useAuth();
  const [complaint, setComplaint] = useState(null);
  const [form, setForm] = useState({});
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const request = useCallback(
    async (path, options = {}) => {
      const response = await fetch(`${API}/${id}${path}`, {
        ...options,
        headers: { Authorization: `Bearer ${token}`, ...options.headers },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Request failed.');
      return data;
    },
    [id, token]
  );

  const load = useCallback(async () => {
    const data = await request('');
    setComplaint(data);
    setForm({
      severity: data.severity,
      safetyRisk: data.safetyRisk,
      affectedPeople: data.affectedPeople,
      estimatedDuration: data.estimatedDuration ?? '',
    });
  }, [request]);

  useEffect(() => {
    load().catch((err) => setMessage(err.message));
  }, [load]);

  const run = async (action, success) => {
    setBusy(true);
    setMessage('');
    try {
      await action();
      await load();
      setMessage(success);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  };

  const json = (method, body) => ({
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const savePriority = (event) => {
    event.preventDefault();
    const body = {
      ...form,
      estimatedDuration: form.estimatedDuration === '' ? undefined : form.estimatedDuration,
    };
    run(() => request('/priority', json('PATCH', body)), 'Priority saved.');
  };

  const saveWork = (event) => {
    event.preventDefault();
    const element = event.target;
    const body = new FormData();
    body.append('note', note);
    if (photo) body.append('photo', photo);

    run(async () => {
      await request('/work', { method: 'POST', body });
      setNote('');
      setPhoto(null);
      element.reset();
    }, 'Work update saved.');
  };

  const changeStatus = (status) =>
    run(() => request('/status', json('PATCH', { status })), `Marked ${status}.`);

  if (!complaint) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <Card className="flex min-h-52 flex-col items-center justify-center text-center">
          {message ? (
            <p role="alert" className="text-sm text-red-700">{message}</p>
          ) : (
            <>
              <div className="mb-4 h-9 w-9 animate-spin rounded-full border-[3px] border-blue-100 border-t-blue-700" />
              <p className="text-sm font-medium text-slate-700">Loading complaint details</p>
            </>
          )}
        </Card>
      </div>
    );
  }

  const isStaff = ['supervisor', 'admin'].includes(user.role);
  const canWork =
    user.role === 'technician' &&
    ['Assigned', 'In Progress', 'Resolved'].includes(complaint.status);

  const photos = [
    ['Reported problem', complaint.image],
    ['Completed work', complaint.completionImage],
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-blue-700">
        <span aria-hidden="true">←</span> Back to dashboard
      </Link>

      <Card className="overflow-hidden p-0">
        <div className="border-b border-slate-100 p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-700">
              {complaint.referenceNumber}
            </span>
            <StatusBadge label={complaint.status} type={complaint.status === 'In Progress' ? 'InProgress' : complaint.status} />
          </div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">{complaint.title}</h1>
          <p className="mt-3 max-w-3xl whitespace-pre-wrap text-sm leading-7 text-slate-600">{complaint.description}</p>
          <div className="mt-5 grid gap-4 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Category</p>
              <p className="mt-1 font-medium text-slate-800">{complaint.category?.name || 'Uncategorized'}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Location</p>
              <p className="mt-1 font-medium text-slate-800">{complaint.location?.name || 'Not specified'}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Reported by</p>
              <p className="mt-1 font-medium text-slate-800">{complaint.reporter?.name || 'Unknown'}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Assigned technician</p>
              <p className="mt-1 font-medium text-slate-800">{complaint.assignedTo?.name || 'Unassigned'}</p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-7">
          {photos.map(
            ([label, url]) =>
              url && (
                <a key={label} href={url} target="_blank" rel="noreferrer" className="group overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                  <img src={url} alt={label} className="h-56 w-full object-cover transition duration-300 group-hover:scale-[1.02]" />
                  <span className="block px-3.5 py-2.5 text-xs font-medium text-slate-600">{label} · Open image</span>
                </a>
              )
          )}
        </div>
      </Card>

      {message && (
        <p role="status" className={`rounded-xl border px-4 py-3 text-sm ${message.includes('failed') || message.includes('Failed') ? 'border-red-200 bg-red-50 text-red-700' : 'border-blue-100 bg-blue-50 text-blue-700'}`}>{message}</p>
      )}

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Prioritization</p>
            <h2 className="mt-1 text-lg font-semibold text-slate-900">Priority score</h2>
          </div>
          <span className="rounded-xl bg-blue-50 px-4 py-2 text-lg font-bold tabular-nums text-blue-800">
            {complaint.priorityScore?.toFixed(2) ?? 'Not set'}
          </span>
        </div>

        {isStaff && (
          <div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
            {WEIGHTS.map(([key, label, weight]) => (
              <div key={key} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-3 text-sm">
                <span className="text-slate-600">{label}</span>
                <span className="font-medium tabular-nums text-slate-800">
                  {complaint[key]} × {weight} = {(complaint[key] * weight).toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        )}

        {isStaff && (
          <form onSubmit={savePriority} className="mt-5 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
            {[...WEIGHTS.slice(0, 3), ['estimatedDuration', 'Estimated minutes']].map(
              ([key, label]) => (
                <label key={key} className="space-y-2 text-sm font-medium text-slate-700">
                  <span className="block">{label}</span>
                  <input
                    type="number"
                    min={key === 'estimatedDuration' ? 0 : 1}
                    max={key === 'estimatedDuration' ? undefined : 5}
                    value={form[key] ?? ''}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    className={field}
                  />
                </label>
              )
            )}
            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <Button type="submit" disabled={busy}>
                Save priority
              </Button>
              {complaint.status === 'Submitted' && (
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => changeStatus('Reviewed')}
                >
                  Mark as Reviewed
                </Button>
              )}
            </div>
          </form>
        )}
      </Card>

      <Card>
      <h2 className="text-lg font-semibold text-slate-900">Work notes</h2>
        {complaint.workNotes?.length > 0 ? (
        <div className="mt-4 space-y-3">
          {complaint.workNotes.map((entry) => (
            <div key={entry.at} className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
              <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{entry.text}</p>
              <p className="mt-2 text-xs text-slate-500">
                {entry.byName} <span className="px-1 text-slate-300">·</span> {new Date(entry.at).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
        ) : (
        <p className="mt-3 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">No work notes have been added yet.</p>
        )}

        {canWork && (
          <form onSubmit={saveWork} className="mt-4 space-y-3">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What did you do?"
              rows="3"
              className={field}
            />
            <label className="block text-sm">
              <span className="mb-2 block font-medium text-slate-700">Completion photo</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setPhoto(e.target.files[0] || null)}
                className={field}
              />
            </label>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={busy}>
                Save work update
              </Button>
              {complaint.status === 'Assigned' && (
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => changeStatus('In Progress')}
                >
                  Start work
                </Button>
              )}
              {complaint.status === 'In Progress' && (
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => changeStatus('Resolved')}
                >
                  Mark resolved
                </Button>
              )}
            </div>
          </form>
        )}
      </Card>

      <Card>
        <h2 className="text-lg font-semibold text-slate-900">Status history</h2>
        {complaint.statusHistory?.length > 0 ? (
          <ol className="mt-4 space-y-4">
            {complaint.statusHistory.map((entry, index) => (
              <li key={index} className="relative flex gap-3">
                <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-blue-600 ring-4 ring-blue-50" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800">{entry.status}</p>
                  {entry.note && <p className="mt-0.5 text-sm text-slate-600">{entry.note}</p>}
                  <p className="mt-1 text-xs text-slate-500">
                    {entry.changedBy?.name || 'System'} <span className="px-1 text-slate-300">·</span> {new Date(entry.changedAt).toLocaleString()}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-3 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">No status updates have been recorded yet.</p>
        )}
      </Card>
    </div>
  );
}