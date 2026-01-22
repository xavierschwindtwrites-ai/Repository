import { Flame, Snowflake } from 'lucide-react';
import { useState } from 'react';
import { streakAPI } from '../services/api';
import useAuthStore from '../store/authStore';

function TodayProgress({ progress }) {
  const user = useAuthStore((state) => state.user);
  const updateUser = useAuthStore((state) => state.updateUser);
  const [loading, setLoading] = useState(false);

  if (!progress) return null;

  const { log, goal, progress: percentage } = progress;
  const wordsWritten = log.word_count_delta || 0;
  const wordsRemaining = Math.max(goal - wordsWritten, 0);
  const isGoalMet = wordsWritten >= goal;

  const handleUseFreeze = async () => {
    if (window.confirm('Use a Streak Freeze for today? This will cost 10 Quills.')) {
      setLoading(true);
      try {
        const response = await streakAPI.useFreeze();
        updateUser({ quills_balance: response.data.quills_remaining });
        alert('Streak freeze activated!');
      } catch (error) {
        alert(error.response?.data?.error?.message || 'Failed to use streak freeze');
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="card bg-gradient-to-r from-ink-600 to-purple-600 text-white">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-display font-bold">Today's Progress</h2>
        {!isGoalMet && !log.streak_preserved && user?.quills_balance >= 10 && (
          <button
            onClick={handleUseFreeze}
            disabled={loading}
            className="flex items-center space-x-2 bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg transition-colors"
          >
            <Snowflake className="w-5 h-5" />
            <span>{loading ? 'Using...' : 'Use Freeze (10 🪶)'}</span>
          </button>
        )}
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex justify-between text-sm mb-2">
            <span className="flex items-center space-x-2">
              <Flame className="w-5 h-5 text-yellow-300 flame-animation" />
              <span>Daily Goal</span>
            </span>
            <span className="font-semibold">
              {wordsWritten.toLocaleString()} / {goal.toLocaleString()} words
            </span>
          </div>
          <div className="w-full bg-white/20 rounded-full h-4">
            <div
              className="bg-gradient-to-r from-yellow-300 to-orange-400 h-4 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(percentage, 100)}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between">
          {isGoalMet ? (
            <div className="flex items-center space-x-2 text-green-300">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span className="font-semibold">Goal achieved! 🎉</span>
            </div>
          ) : (
            <div>
              <span className="text-white/80">{wordsRemaining.toLocaleString()} words remaining</span>
            </div>
          )}

          {log.streak_preserved && (
            <div className="flex items-center space-x-2 bg-white/20 px-3 py-1 rounded-full">
              <Snowflake className="w-4 h-4 text-blue-300" />
              <span className="text-sm">Freeze Active</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default TodayProgress;
