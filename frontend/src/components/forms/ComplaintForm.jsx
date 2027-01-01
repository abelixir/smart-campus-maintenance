import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Button from '../ui/Button';
import Input from '../ui/Input';
import API_BASE_URL from '../../config.js';

const DEFAULT_CATEGORIES = ['Electrical', 'Plumbing', 'HVAC', 'Security', 'Cleaning', 'Furniture'];
const fieldClass =
  'w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.75 text-sm text-slate-800 shadow-sm transition focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-100';

export default function ComplaintForm() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [formData, setFormData] = useState({ title: '', description: '', category: '', location: '', priority: 'Medium' });
  const [options, setOptions] = useState({ categories: DEFAULT_CATEGORIES, locations: [] });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/complaints/options`, { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => response.json())
      .then((data) => {
        const categories = data.categories?.length ? data.categories : DEFAULT_CATEGORIES;
        setOptions({ categories, locations: data.locations || [] });
        setFormData((prev) => ({ ...prev, category: prev.category || categories[0] }));
      })
      .catch(() => setFormData((prev) => ({ ...prev, category: prev.category || DEFAULT_CATEGORIES[0] })));
  }, [token]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      setImageFile(null);
      setImagePreview('');
      return;
    }

    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'error', message: 'Please select a valid image file.' });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ type: 'error', message: 'Image must be smaller than 5MB.' });
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setFeedback({ type: '', message: '' });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setFeedback({ type: '', message: '' });

    try {
      const body = new FormData();
      Object.entries(formData).forEach(([key, value]) => body.append(key, value));
      if (imageFile) body.append('image', imageFile);

      const response = await fetch(`${API_BASE_URL}/api/complaints`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || 'Unable to submit complaint. Please try again.');
      }

      setFeedback({ type: 'success', message: 'Complaint submitted successfully.' });
      setFormData({ title: '', description: '', category: options.categories[0] || '', location: '', priority: 'Medium' });
      setImageFile(null);
      setImagePreview('');

      window.setTimeout(() => {
        navigate('/my-complaints');
      }, 600);
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error.message || 'Something went wrong while submitting the complaint.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-[28px] border border-slate-200 bg-white/85 p-6 shadow-[0_20px_50px_rgba(15,23,42,0.04)] backdrop-blur-sm sm:p-8"
    >
      <div className="grid gap-6 md:grid-cols-2">
        <Input
          label="Complaint Title"
          id="title"
          name="title"
          placeholder="e.g. Broken lighting in lecture hall"
          value={formData.title}
          onChange={handleChange}
          required
        />

        <div className="space-y-2">
          <label htmlFor="category" className="block text-sm font-medium text-slate-700">
            Category
          </label>
          <select id="category" name="category" value={formData.category} onChange={handleChange} className={fieldClass}>
            {options.categories.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="description" className="block text-sm font-medium text-slate-700">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows="5"
          value={formData.description}
          onChange={handleChange}
          placeholder="Provide detailed information about the issue, impact, and any relevant observations."
          className={`${fieldClass} placeholder:text-slate-400`}
          required
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="location" className="block text-sm font-medium text-slate-700">
            Location / Building
          </label>
          <input
            id="location"
            name="location"
            list="location-options"
            value={formData.location}
            onChange={handleChange}
            placeholder="Pick a location or type your own"
            className={`${fieldClass} placeholder:text-slate-400`}
            required
          />
          <datalist id="location-options">
            {options.locations.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>

        <div className="space-y-2">
          <label htmlFor="priority" className="block text-sm font-medium text-slate-700">
            Priority
          </label>
          <select id="priority" name="priority" value={formData.priority} onChange={handleChange} className={fieldClass}>
            <option>Low</option>
            <option>Medium</option>
            <option>High</option>
            <option>Urgent</option>
          </select>
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="photo" className="block text-sm font-medium text-slate-700">
          Photo Upload (optional)
        </label>
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-600 transition hover:border-blue-300 hover:bg-blue-50">
          <span className="truncate">{imageFile?.name || 'Upload a reference image'}</span>
          <span className="rounded-lg bg-white px-3 py-1.5 font-medium text-slate-700 shadow-sm">Browse</span>
          <input id="photo" type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
        </label>

        {imagePreview && (
          <div className="mt-3 overflow-hidden rounded-2xl border border-slate-200">
            <img src={imagePreview} alt="Selected complaint" className="h-48 w-full object-cover" />
          </div>
        )}
      </div>

      {feedback.message && (
        <div
          className={`rounded-xl border px-3 py-2 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="flex justify-end">
        <Button type="submit" className="sm:min-w-40" disabled={loading}>
          {loading ? 'Submitting...' : 'Submit Complaint'}
        </Button>
      </div>
    </form>
  );
}