import { useState, useEffect } from 'react';
import { User, Settings, Trophy, TrendingUp } from 'lucide-react';
import { userAPI, streakAPI } from '../services/api';
import useAuthStore from '../store/authStore';

function Profile() {
  const { user, updateUser } = useAuthStore();
  const [stats, setStats] = useState(null);
  const [streakHistory, setStreakHistory] = useState([]);
  const [settings, setSettings] = useState({
    daily_word_goal: user?.daily_word_goal || 500,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const [statsRes, historyRes] = await Promise.all([
        userAPI.getStats(),
        streakAPI.getHistory(30),
      ]);
      setStats(statsRes.data.stats);
      setStreakHistory(historyRes.data.history);
    } catch (error) {
      console.error('Failed to load profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      const response = await userAPI.updateSettings(settings);
      updateUser(response.data.user);
      alert('Settings saved!');
    } catch (error) {
      console.error('Failed to save settings:', error);
      alert('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-500">Loading profile...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-display font-bold text-gray-900">
        Profile & Settings
      </h1>

      {/* User Info */}
      <div className="card">
        <div className="flex items-start space-x-6">
          <div className="w-20 h-20 rounded-full bg-gradient-to-r from-ink-600 to-purple-600 flex items-center justify-center">
            <User className="w-10 h-10 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-display font-bold text-gray-900">
              {user?.username}
            </h2>
            <p className="text-gray-600">{user?.email}</p>
            <div className="flex items-center space-x-4 mt-2 text-sm">
              <span className="flex items-center space-x-1">
                <Trophy className="w-4 h-4 text-yellow-500" />
                <span>Level {user?.level || 1}</span>
              </span>
              <span className="flex items-center space-x-1">
                <TrendingUp className="w-4 h-4 text-green-500" />
                <span>{user?.total_xp || 0} XP</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard
          title="Current Streak"
          value={`${user?.streak_count || 0} days`}
          icon="🔥"
        />
        <StatCard
          title="Max Streak"
          value={`${user?.max_streak || 0} days`}
          icon="⭐"
        />
        <StatCard
          title="Quills"
          value={user?.quills_balance || 0}
          icon="🪶"
        />
        <StatCard
          title="Level"
          value={user?.level || 1}
          icon="🏆"
        />
      </div>

      {/* Settings */}
      <div className="card">
        <div className="flex items-center space-x-2 mb-6">
          <Settings className="w-6 h-6 text-gray-700" />
          <h2 className="text-2xl font-display font-bold text-gray-900">
            Settings
          </h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Daily Word Goal
            </label>
            <input
              type="number"
              value={settings.daily_word_goal}
              onChange={(e) =>
                setSettings({ ...settings, daily_word_goal: parseInt(e.target.value) })
              }
              className="input max-w-xs"
              min="100"
              step="50"
            />
            <p className="text-sm text-gray-500 mt-1">
              Set your daily writing goal in words
            </p>
          </div>

          <button
            onClick={handleSaveSettings}
            disabled={saving}
            className="btn btn-primary"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>

      {/* Streak Calendar */}
      <div className="card">
        <h2 className="text-2xl font-display font-bold text-gray-900 mb-6">
          Streak History (Last 30 Days)
        </h2>
        <div className="grid grid-cols-7 gap-2">
          {streakHistory.slice(0, 28).map((day, index) => (
            <div
              key={index}
              className={`aspect-square rounded-lg flex items-center justify-center text-xs font-medium ${
                day.word_count_delta >= (user?.daily_word_goal || 500)
                  ? 'bg-green-500 text-white'
                  : day.streak_preserved
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-200 text-gray-600'
              }`}
              title={`${new Date(day.date).toLocaleDateString()}: ${day.word_count_delta} words`}
            >
              {new Date(day.date).getDate()}
            </div>
          ))}
        </div>
        <div className="flex items-center space-x-6 mt-4 text-sm text-gray-600">
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-green-500 rounded"></div>
            <span>Goal met</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-blue-500 rounded"></div>
            <span>Freeze used</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-gray-200 rounded"></div>
            <span>No activity</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon }) {
  return (
    <div className="card text-center">
      <div className="text-4xl mb-2">{icon}</div>
      <p className="text-sm text-gray-600 mb-1">{title}</p>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
    </div>
  );
}

export default Profile;
