import { Link, Navigate } from 'react-router-dom';
import { Feather, Zap, Target, Trophy, BookOpen } from 'lucide-react';
import useAuthStore from '../store/authStore';

function Landing() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-ink-50 to-white">
      {/* Hero Section */}
      <nav className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <Feather className="w-8 h-8 text-ink-600" />
              <span className="text-2xl font-display font-bold text-gray-900">
                InkPath
              </span>
            </div>
            <div className="flex items-center space-x-4">
              <Link to="/login" className="btn btn-outline">
                Login
              </Link>
              <Link to="/register" className="btn btn-primary">
                Start Writing
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <main>
        {/* Hero */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
          <h1 className="text-6xl font-display font-bold text-gray-900 mb-6">
            Duolingo for{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-ink-600 to-purple-600">
              Authors
            </span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
            Transform your novel-writing journey into a gamified adventure.
            Stay motivated, build streaks, and complete your manuscript with
            InkPath's innovative approach to creative writing.
          </p>
          <div className="flex justify-center space-x-4">
            <Link to="/register" className="btn btn-primary text-lg px-8 py-3">
              Begin Your Journey
            </Link>
            <a href="#features" className="btn btn-outline text-lg px-8 py-3">
              Learn More
            </a>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="bg-white py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-4xl font-display font-bold text-center mb-12">
              Why InkPath?
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
              <FeatureCard
                icon={<Target className="w-12 h-12 text-ink-600" />}
                title="Daily Goals"
                description="Set achievable word count targets and build a sustainable writing habit."
              />
              <FeatureCard
                icon={<Zap className="w-12 h-12 text-ink-600" />}
                title="Streak System"
                description="Maintain your writing streak and watch your progress grow day by day."
              />
              <FeatureCard
                icon={<Trophy className="w-12 h-12 text-ink-600" />}
                title="Leagues"
                description="Compete with other authors in weekly leagues and climb the ranks."
              />
              <FeatureCard
                icon={<BookOpen className="w-12 h-12 text-ink-600" />}
                title="Smart Editor"
                description="AI-powered consistency checking and character roleplay tools."
              />
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-4xl font-display font-bold text-center mb-12">
              How It Works
            </h2>
            <div className="grid md:grid-cols-3 gap-8">
              <StepCard
                number="1"
                title="Create Your Manuscript"
                description="Start a new project and set your target word count goal."
              />
              <StepCard
                number="2"
                title="Write Daily"
                description="Hit your daily word count goal to maintain your streak and earn XP."
              />
              <StepCard
                number="3"
                title="Complete Your Novel"
                description="Follow the guided path, unlock milestones, and finish your story."
              />
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-gradient-to-r from-ink-600 to-purple-600 py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-4xl font-display font-bold text-white mb-6">
              Ready to Write Your Story?
            </h2>
            <p className="text-xl text-white/90 mb-8">
              Join thousands of authors who are turning their dreams into finished manuscripts.
            </p>
            <Link to="/register" className="btn bg-white text-ink-600 hover:bg-gray-100 text-lg px-8 py-3">
              Get Started Free
            </Link>
          </div>
        </section>
      </main>

      <footer className="bg-gray-900 text-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p>&copy; {new Date().getFullYear()} InkPath. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }) {
  return (
    <div className="card text-center hover:shadow-lg transition-shadow">
      <div className="flex justify-center mb-4">{icon}</div>
      <h3 className="text-xl font-display font-semibold mb-2">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </div>
  );
}

function StepCard({ number, title, description }) {
  return (
    <div className="relative">
      <div className="card hover:shadow-lg transition-shadow">
        <div className="absolute -top-4 -left-4 w-12 h-12 rounded-full bg-gradient-to-r from-ink-600 to-purple-600 text-white flex items-center justify-center text-xl font-bold">
          {number}
        </div>
        <h3 className="text-xl font-display font-semibold mb-2 mt-4">{title}</h3>
        <p className="text-gray-600">{description}</p>
      </div>
    </div>
  );
}

export default Landing;
