import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import API_BASE_URL from '../config.js';

const API = `${API_BASE_URL}/api/admin/setup`;
const field = 'flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm';

export default function Setup() {
  const { token } = useAuth();
  const [data, setData] = useState({ categories: [], locations: [], technicians: [] });
  const [names, setNames] = useState({ categories: '', locations: '' });
  const [message, setMessage] = useState('');

  const call = useCallback(
    async (path, method = 'GET', body) => {
      const response = await fetch(`${API}${path}`, {
        method,
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Request failed.');
      return result;
    },
    [token]
  );

  const load = useCallback(() => call('').then(setData).catch((err) => setMessage(err.message)), [call]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (action) => {
    setMessage('');
    try {
      await action();
      await load();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const toggleSkill = (tech, name) => {
    const skills = tech.skills.includes(name) ? tech.skills.filter((s) => s !== name) : [...tech.skills, name];
    act(() => call(`/technicians/${tech._id}`, 'PATCH', { skills }));
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10">
      <h1 className="text-3xl font-bold text-slate-900">System setup</h1>
      {message && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{message}</p>}

      <div className="grid gap-6 md:grid-cols-2">
        {[['categories', 'Categories'], ['locations', 'Locations']].map(([type, title]) => (
          <Card key={type}>
            <h2 className="font-semibold text-slate-900">{title}</h2>
            <form
              className="mt-3 flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                act(async () => {
                  await call(`/${type}`, 'POST', { name: names[type] });
                  setNames({ ...names, [type]: '' });
                });
              }}
            >
              <input
                value={names[type]}
                onChange={(e) => setNames({ ...names, [type]: e.target.value })}
                placeholder={`New ${title.toLowerCase().slice(0, -1)}`}
                className={field}
              />
              <Button type="submit">Add</Button>
            </form>
            <ul className="mt-3 divide-y divide-slate-100">
              {data[type].map((item) => (
                <li key={item._id} className="flex items-center justify-between py-2 text-sm">
                  {item.name}
                  <button type="button" onClick={() => act(() => call(`/${type}/${item._id}`, 'DELETE'))} className="text-red-600">
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      <Card>
        <h2 className="font-semibold text-slate-900">Technicians: skills and availability</h2>
        <p className="mt-1 text-xs text-slate-500">A technician is only recommended for categories ticked here, and only while available.</p>
        {data.technicians.map((tech) => (
          <div key={tech._id} className="mt-4 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-900">{tech.name}</p>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={tech.isAvailable}
                  onChange={(e) => act(() => call(`/technicians/${tech._id}`, 'PATCH', { isAvailable: e.target.checked }))}
                />
                Available
              </label>
            </div>
            <div className="mt-2 flex flex-wrap gap-4">
              {data.categories.map((category) => (
                <label key={category._id} className="flex items-center gap-2 text-sm text-slate-600">
                  <input type="checkbox" checked={tech.skills.includes(category.name)} onChange={() => toggleSkill(tech, category.name)} />
                  {category.name}
                </label>
              ))}
            </div>
          </div>
        ))}
        {!data.technicians.length && <p className="mt-3 text-sm text-slate-500">No technicians yet.</p>}
      </Card>
    </div>
  );
}