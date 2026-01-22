import { useState } from 'react';
import { X } from 'lucide-react';
import { manuscriptAPI } from '../services/api';

function CreateManuscriptModal({ onClose, onCreated }) {
  const [formData, setFormData] = useState({
    title: '',
    genre: '',
    target_word_count: 80000,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await manuscriptAPI.create(formData);
      onCreated();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to create manuscript');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const value = e.target.type === 'number' ? parseInt(e.target.value) : e.target.value;
    setFormData({ ...formData, [e.target.name]: value });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-display font-bold text-gray-900">
            New Manuscript
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
              Title *
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              className="input"
              placeholder="My Epic Novel"
              required
            />
          </div>

          <div>
            <label htmlFor="genre" className="block text-sm font-medium text-gray-700 mb-2">
              Genre (optional)
            </label>
            <input
              type="text"
              id="genre"
              name="genre"
              value={formData.genre}
              onChange={handleChange}
              className="input"
              placeholder="Fantasy, Sci-Fi, Romance, etc."
            />
          </div>

          <div>
            <label htmlFor="target_word_count" className="block text-sm font-medium text-gray-700 mb-2">
              Target Word Count
            </label>
            <input
              type="number"
              id="target_word_count"
              name="target_word_count"
              value={formData.target_word_count}
              onChange={handleChange}
              className="input"
              min="1000"
              step="1000"
            />
            <p className="text-xs text-gray-500 mt-1">
              Standard novel: 80,000 words
            </p>
          </div>

          <div className="flex space-x-4 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary flex-1"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary flex-1"
              disabled={loading}
            >
              {loading ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateManuscriptModal;
