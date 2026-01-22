import { useState, useEffect } from 'react';
import { Trophy, TrendingUp, Crown, Medal } from 'lucide-react';
import { leagueAPI } from '../services/api';
import useAuthStore from '../store/authStore';

function League() {
  const user = useAuthStore((state) => state.user);
  const [league, setLeague] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [userRank, setUserRank] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLeague();
  }, []);

  const loadLeague = async () => {
    try {
      const response = await leagueAPI.getCurrent();
      if (response.data.league) {
        setLeague(response.data.league);
        setParticipants(response.data.participants);
        setUserRank(response.data.user_rank);
      }
    } catch (error) {
      console.error('Failed to load league:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinLeague = async () => {
    try {
      await leagueAPI.join();
      loadLeague();
    } catch (error) {
      console.error('Failed to join league:', error);
      alert('Failed to join league');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-500">Loading league...</div>
      </div>
    );
  }

  if (!league) {
    return (
      <div className="space-y-6">
        <h1 className="text-4xl font-display font-bold text-gray-900">
          Writing Leagues
        </h1>

        <div className="card text-center py-12">
          <Trophy className="w-20 h-20 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-display font-bold text-gray-900 mb-2">
            Join a League
          </h2>
          <p className="text-gray-600 mb-6 max-w-md mx-auto">
            Compete with other authors in weekly writing challenges. Write the most words
            to climb the ranks and earn rewards!
          </p>
          <button onClick={handleJoinLeague} className="btn btn-primary">
            Join This Week's League
          </button>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <InfoCard
            icon={<Trophy className="w-8 h-8 text-yellow-500" />}
            title="Weekly Competition"
            description="Leagues run from Sunday to Saturday. Join anytime!"
          />
          <InfoCard
            icon={<TrendingUp className="w-8 h-8 text-green-500" />}
            title="Climb the Ranks"
            description="Write more words to move up the leaderboard and earn prizes."
          />
          <InfoCard
            icon={<Crown className="w-8 h-8 text-purple-500" />}
            title="Tier System"
            description="Progress through Bronze, Silver, Gold, Platinum, and Diamond tiers."
          />
        </div>
      </div>
    );
  }

  const weekStart = new Date(league.week_start).toLocaleDateString();
  const weekEnd = new Date(league.week_end).toLocaleDateString();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-display font-bold text-gray-900 mb-2">
          {league.name}
        </h1>
        <p className="text-gray-600">
          {weekStart} - {weekEnd}
        </p>
      </div>

      {/* User Standing */}
      {userRank && (
        <div className="card bg-gradient-to-r from-ink-600 to-purple-600 text-white">
          <div className="grid grid-cols-3 gap-6">
            <div>
              <p className="text-white/80 text-sm mb-1">Your Rank</p>
              <p className="text-4xl font-bold">#{userRank}</p>
            </div>
            <div>
              <p className="text-white/80 text-sm mb-1">Words This Week</p>
              <p className="text-4xl font-bold">
                {participants
                  .find((p) => p.user_id === user?.id)
                  ?.weekly_word_count?.toLocaleString() || 0}
              </p>
            </div>
            <div>
              <p className="text-white/80 text-sm mb-1">Tier</p>
              <p className="text-4xl font-bold capitalize">{league.tier}</p>
            </div>
          </div>
        </div>
      )}

      {/* Leaderboard */}
      <div className="card">
        <h2 className="text-2xl font-display font-bold text-gray-900 mb-6">
          Leaderboard
        </h2>

        <div className="space-y-2">
          {participants.map((participant, index) => (
            <LeaderboardRow
              key={participant.user_id}
              participant={participant}
              rank={index + 1}
              isCurrentUser={participant.user_id === user?.id}
            />
          ))}

          {participants.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No participants yet
            </div>
          )}
        </div>
      </div>

      {/* Info */}
      <div className="card bg-blue-50">
        <h3 className="font-display font-semibold text-lg mb-2">How It Works</h3>
        <ul className="space-y-2 text-sm text-gray-700">
          <li>• Leagues run from Sunday to Saturday</li>
          <li>• Top 3 writers earn bonus Quills and XP</li>
          <li>• Top 10 advance to the next tier</li>
          <li>• Bottom 5 move down a tier (except Bronze)</li>
          <li>• Keep writing to maintain your position!</li>
        </ul>
      </div>
    </div>
  );
}

function LeaderboardRow({ participant, rank, isCurrentUser }) {
  const getMedalIcon = () => {
    switch (rank) {
      case 1:
        return <Crown className="w-6 h-6 text-yellow-500" />;
      case 2:
        return <Medal className="w-6 h-6 text-gray-400" />;
      case 3:
        return <Medal className="w-6 h-6 text-orange-600" />;
      default:
        return <span className="text-gray-500 font-bold">#{rank}</span>;
    }
  };

  return (
    <div
      className={`flex items-center justify-between p-4 rounded-lg ${
        isCurrentUser
          ? 'bg-ink-100 border-2 border-ink-600'
          : 'bg-gray-50 hover:bg-gray-100'
      } transition-colors`}
    >
      <div className="flex items-center space-x-4">
        <div className="w-10 flex items-center justify-center">
          {getMedalIcon()}
        </div>
        <div>
          <p className="font-medium text-gray-900">
            {participant.username}
            {isCurrentUser && (
              <span className="ml-2 text-xs bg-ink-600 text-white px-2 py-1 rounded-full">
                You
              </span>
            )}
          </p>
        </div>
      </div>
      <div className="text-right">
        <p className="text-lg font-bold text-gray-900">
          {participant.weekly_word_count?.toLocaleString() || 0}
        </p>
        <p className="text-xs text-gray-500">words</p>
      </div>
    </div>
  );
}

function InfoCard({ icon, title, description }) {
  return (
    <div className="card text-center">
      <div className="flex justify-center mb-3">{icon}</div>
      <h3 className="font-display font-semibold text-lg mb-2">{title}</h3>
      <p className="text-sm text-gray-600">{description}</p>
    </div>
  );
}

export default League;
