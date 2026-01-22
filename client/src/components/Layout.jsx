import { Outlet, Link, useNavigate } from 'react-router-dom';
import { Feather, User, Trophy, LogOut, Home } from 'lucide-react';
import useAuthStore from '../store/authStore';

function Layout() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/dashboard" className="flex items-center space-x-2">
              <Feather className="w-8 h-8 text-ink-600" />
              <span className="text-2xl font-display font-bold text-gray-900">
                InkPath
              </span>
            </Link>

            <div className="flex items-center space-x-6">
              <Link
                to="/dashboard"
                className="flex items-center space-x-2 text-gray-600 hover:text-ink-600 transition-colors"
              >
                <Home className="w-5 h-5" />
                <span>Dashboard</span>
              </Link>

              <Link
                to="/league"
                className="flex items-center space-x-2 text-gray-600 hover:text-ink-600 transition-colors"
              >
                <Trophy className="w-5 h-5" />
                <span>League</span>
              </Link>

              <Link
                to="/profile"
                className="flex items-center space-x-2 text-gray-600 hover:text-ink-600 transition-colors"
              >
                <User className="w-5 h-5" />
                <span>{user?.username || 'Profile'}</span>
              </Link>

              <button
                onClick={handleLogout}
                className="flex items-center space-x-2 text-gray-600 hover:text-red-600 transition-colors"
              >
                <LogOut className="w-5 h-5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* User Stats Bar */}
      <div className="bg-gradient-to-r from-ink-600 to-purple-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-8">
              <div className="flex items-center space-x-2">
                <span className="text-yellow-300 text-xl flame-animation">🔥</span>
                <span className="font-semibold">{user?.streak_count || 0} Day Streak</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-yellow-300">🪶</span>
                <span className="font-semibold">{user?.quills_balance || 0} Quills</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-yellow-300">⭐</span>
                <span className="font-semibold">Level {user?.level || 1}</span>
              </div>
            </div>
            <div className="text-xs opacity-90">
              Daily Goal: {user?.daily_word_goal || 500} words
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-gray-500 text-sm">
            &copy; {new Date().getFullYear()} InkPath. Write your story, one word at a time.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default Layout;
