import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, BookOpen, TrendingUp, Flame, Target } from 'lucide-react';
import { manuscriptAPI, streakAPI } from '../services/api';
import useAuthStore from '../store/authStore';
import CreateManuscriptModal from '../components/CreateManuscriptModal';
import TodayProgress from '../components/TodayProgress';

function Dashboard() {
  const user = useAuthStore((state) => state.user);
  const [manuscripts, setManuscripts] = useState([]);
  const [todayProgress, setTodayProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const [manuscriptsRes, progressRes] = await Promise.all([
        manuscriptAPI.getAll(),
        streakAPI.getToday(),
      ]);
      setManuscripts(manuscriptsRes.data.manuscripts);
      setTodayProgress(progressRes.data);
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleManuscriptCreated = () => {
    setShowCreateModal(false);
    loadDashboard();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div>
        <h1 className="text-4xl font-display font-bold text-gray-900 mb-2">
          Welcome back, {user?.username}!
        </h1>
        <p className="text-lg text-gray-600">
          Let's continue your writing journey.
        </p>
      </div>

      {/* Today's Progress */}
      <TodayProgress progress={todayProgress} />

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard
          icon={<Flame className="w-8 h-8 text-orange-500" />}
          label="Current Streak"
          value={`${user?.streak_count || 0} days`}
          highlight
        />
        <StatCard
          icon={<Target className="w-8 h-8 text-green-500" />}
          label="Daily Goal"
          value={`${user?.daily_word_goal || 500} words`}
        />
        <StatCard
          icon={<TrendingUp className="w-8 h-8 text-blue-500" />}
          label="Level"
          value={user?.level || 1}
        />
        <StatCard
          icon={<BookOpen className="w-8 h-8 text-purple-500" />}
          label="Manuscripts"
          value={manuscripts.length}
        />
      </div>

      {/* Manuscripts Section */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-display font-bold text-gray-900">
            Your Manuscripts
          </h2>
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn btn-primary flex items-center space-x-2"
          >
            <Plus className="w-5 h-5" />
            <span>New Manuscript</span>
          </button>
        </div>

        {manuscripts.length === 0 ? (
          <div className="card text-center py-12">
            <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-display font-semibold text-gray-900 mb-2">
              No manuscripts yet
            </h3>
            <p className="text-gray-600 mb-6">
              Start your first manuscript and begin your writing journey!
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn btn-primary"
            >
              Create Your First Manuscript
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {manuscripts.map((manuscript) => (
              <ManuscriptCard key={manuscript.id} manuscript={manuscript} />
            ))}
          </div>
        )}
      </div>

      {/* Create Manuscript Modal */}
      {showCreateModal && (
        <CreateManuscriptModal
          onClose={() => setShowCreateModal(false)}
          onCreated={handleManuscriptCreated}
        />
      )}
    </div>
  );
}

function StatCard({ icon, label, value, highlight }) {
  return (
    <div className={`card ${highlight ? 'ring-2 ring-ink-500' : ''}`}>
      <div className="flex items-center space-x-4">
        <div>{icon}</div>
        <div>
          <p className="text-sm text-gray-600">{label}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
      </div>
    </div>
  );
}

function ManuscriptCard({ manuscript }) {
  const progress = manuscript.target_word_count > 0
    ? (manuscript.total_word_count / manuscript.target_word_count) * 100
    : 0;

  return (
    <Link to={`/manuscripts/${manuscript.id}/editor`} className="card hover:shadow-lg transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-xl font-display font-semibold text-gray-900 mb-1">
            {manuscript.title}
          </h3>
          {manuscript.genre && (
            <p className="text-sm text-gray-500">{manuscript.genre}</p>
          )}
        </div>
        <BookOpen className="w-6 h-6 text-ink-600" />
      </div>

      <div className="space-y-3">
        <div>
          <div className="flex justify-between text-sm text-gray-600 mb-1">
            <span>Progress</span>
            <span>{manuscript.total_word_count.toLocaleString()} / {manuscript.target_word_count.toLocaleString()} words</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="ink-bar h-2 rounded-full transition-all duration-300"
              style={{ width: `${Math.min(progress, 100)}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">
            {manuscript.chapter_count || 0} chapters
          </span>
          <span className="text-ink-600 font-medium">
            {Math.round(progress)}% complete
          </span>
        </div>
      </div>
    </Link>
  );
}

export default Dashboard;
