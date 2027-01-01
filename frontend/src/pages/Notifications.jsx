import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Card from '../components/ui/Card';
import API_BASE_URL from '../config.js';

const API = `${API_BASE_URL}/api/notifications`;

export default function Notifications() {
  const { token } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const headers = { Authorization: `Bearer ${token}` };

    fetch(API, { headers })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Unable to load notifications.');
        setItems(data.notifications);
        await fetch(`${API}/read-all`, { method: 'PATCH', headers });
        window.dispatchEvent(new Event('notifications-read'));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <div className="mx-auto max-w-3xl space-y-3 px-4 py-10">
      <h1 className="text-3xl font-bold text-slate-900">Notifications</h1>

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {loading && <p className="text-sm text-slate-600">Loading...</p>}
      {!loading && !error && !items.length && <p className="text-sm text-slate-500">No notifications yet.</p>}

      {items.map((item) => (
        <Card key={item._id} className={item.read ? '' : 'border-blue-300 bg-blue-50'}>
          <Link to={item.complaint ? `/complaint/${item.complaint}` : '/dashboard'} className="block">
            <p className="text-sm font-medium text-slate-900">{item.message}</p>
            <p className="mt-1 text-xs text-slate-500">{new Date(item.createdAt).toLocaleString()}</p>
          </Link>
        </Card>
      ))}
    </div>
  );
}