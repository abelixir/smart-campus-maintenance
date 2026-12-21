import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';

const API = 'http://localhost:5000/api/complaints';
const field = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm';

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
    return <p className="p-8 text-sm text-slate-600">{message || 'Loading...'}</p>;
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
    <div className="mx-auto max-w-4xl space-y-5 px-4 py-10">
      <Link to="/dashboard" className="text-sm text-blue-600">
        ← Back
      </Link>

      {/* Main Info */}
      <Card>
        <p className="text-sm font-semibold text-blue-600">
          {complaint.referenceNumber} • {complaint.status}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">{complaint.title}</h1>
        <p className="mt-3 text-sm text-slate-600">{complaint.description}</p>
        <p className="mt-3 text-sm text-slate-500">
          {complaint.category?.name} • {complaint.location?.name} • Reported by{' '}
          {complaint.reporter?.name} • Technician:{' '}
          {complaint.assignedTo?.name || 'Unassigned'}
        </p>

        <div className="mt-4 flex flex-wrap gap-4">
          {photos.map(
            ([label, url]) =>
              url && (
                <a key={label} href={url} target="_blank" rel="noreferrer">
                  <img src={url} alt={label} className="h-48 w-64 rounded-xl object-cover" />
                  <span className="text-xs text-slate-500">{label}</span>
                </a>
              )
          )}
        </div>
      </Card>

      {message && (
        <p className="rounded-xl bg-blue-50 p-3 text-sm text-blue-700">{message}</p>
      )}

      {/* Priority Section */}
      <Card>
        <h2 className="font-semibold">
          Priority score: {complaint.priorityScore?.toFixed(2) ?? 'Not set'}
        </h2>

        {/* Detailed calculation - only for Supervisor & Admin */}
        {isStaff && (
          <div className="mt-3 space-y-1">
            {WEIGHTS.map(([key, label, weight]) => (
              <p key={key} className="text-sm text-slate-600">
                {label}: {complaint[key]} × {weight} ={' '}
                {(complaint[key] * weight).toFixed(2)}
              </p>
            ))}
          </div>
        )}

        {/* Edit form - only for Supervisor & Admin */}
        {isStaff && (
          <form onSubmit={savePriority} className="mt-5 grid gap-3 sm:grid-cols-2">
            {[...WEIGHTS.slice(0, 3), ['estimatedDuration', 'Estimated minutes']].map(
              ([key, label]) => (
                <label key={key} className="text-sm">
                  {label}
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

      {/* Work Notes */}
      <Card>
        <h2 className="font-semibold">Work notes</h2>
        {complaint.workNotes?.length > 0 ? (
          complaint.workNotes.map((entry) => (
            <p key={entry.at} className="mt-2 text-sm text-slate-600">
              {entry.text}{' '}
              <span className="text-xs text-slate-400">
                — {entry.byName}, {new Date(entry.at).toLocaleString()}
              </span>
            </p>
          ))
        ) : (
          <p className="mt-2 text-sm text-slate-500">No work notes yet.</p>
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
              Completion photo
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

      {/* Status History */}
      <Card>
        <h2 className="font-semibold">Status history</h2>
        {complaint.statusHistory?.length > 0 ? (
          complaint.statusHistory.map((entry, index) => (
            <p key={index} className="mt-2 text-sm text-slate-600">
              <b>{entry.status}</b>
              {entry.note ? `: ${entry.note}` : ''} (
              {entry.changedBy?.name || 'System'},{' '}
              {new Date(entry.changedAt).toLocaleString()})
            </p>
          ))
        ) : (
          <p className="mt-2 text-sm text-slate-500">No history yet.</p>
        )}
      </Card>
    </div>
  );
}