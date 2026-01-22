# InkPath - Duolingo for Authors

A gamified web application designed to turn the solitary process of writing a novel into a structured, high-engagement journey. InkPath merges Duolingo's linear learning path with Habitica's RPG-style accountability to help authors complete their manuscripts.

## Features

### Core Features (MVP)

- **Authentication System**: Secure JWT-based authentication
- **Manuscript Management**: Create and manage multiple writing projects
- **Markdown Editor**: TipTap-powered distraction-free writing environment
- **Word Count Tracking**: Real-time word count with automatic saving
- **Streak System**: Daily writing goals with streak tracking
- **Quill Economy**: In-app currency for streak freezes and rewards
- **The Path**: Visual progression system with nodes for lessons, drafts, and milestones
- **Leagues**: Weekly writing competitions with other authors
- **XP & Levels**: Gamified progression system

### Planned Features (Future Phases)

- **AI Consistency Checking**: RAG-based system to detect story inconsistencies
- **Character Roleplay**: Chat with your characters using AI
- **Story Bible**: Structured database for characters, locations, and world details
- **Writing Sprints**: Real-time collaborative writing sessions

## Tech Stack

### Backend
- **Runtime**: Node.js with ES6 modules
- **Framework**: Express.js
- **Database**: PostgreSQL with pgvector extension
- **Authentication**: JWT (jsonwebtoken)
- **Scheduled Jobs**: node-cron
- **AI Integration**: OpenAI & Anthropic SDKs (ready for integration)

### Frontend
- **Framework**: React 18
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Routing**: React Router v6
- **State Management**: Zustand
- **Editor**: TipTap (React)
- **Animations**: Framer Motion
- **Icons**: Lucide React

## Project Structure

```
inkpath/
├── server/                 # Backend application
│   ├── src/
│   │   ├── config/        # Database & environment config
│   │   ├── controllers/   # Request handlers
│   │   ├── models/        # Database models
│   │   ├── routes/        # API routes
│   │   ├── middleware/    # Auth & validation middleware
│   │   ├── jobs/          # Cron jobs (streak checker)
│   │   └── index.js       # Server entry point
│   └── package.json
│
├── client/                # Frontend application
│   ├── src/
│   │   ├── components/    # Reusable React components
│   │   ├── pages/         # Page components
│   │   ├── services/      # API services
│   │   ├── store/         # Zustand stores
│   │   ├── styles/        # CSS & Tailwind
│   │   ├── App.jsx        # App router
│   │   └── main.jsx       # React entry point
│   ├── index.html
│   └── package.json
│
└── package.json           # Root package.json
```

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL 14+
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd inkpath
   ```

2. **Install dependencies**
   ```bash
   npm install
   cd server && npm install
   cd ../client && npm install
   cd ..
   ```

3. **Set up PostgreSQL**
   ```bash
   # Create database
   createdb inkpath_db

   # Enable extensions (run in psql)
   psql inkpath_db
   CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
   CREATE EXTENSION IF NOT EXISTS vector;
   \q
   ```

4. **Configure environment variables**
   ```bash
   # Server configuration
   cd server
   cp .env.example .env
   # Edit .env with your configuration
   ```

   Required environment variables:
   ```env
   NODE_ENV=development
   PORT=5000

   # Database
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=inkpath_db
   DB_USER=postgres
   DB_PASSWORD=your_password

   # JWT
   JWT_SECRET=your_secure_random_string
   JWT_EXPIRES_IN=7d

   # Client
   CLIENT_URL=http://localhost:5173

   # AI (Optional - for future features)
   OPENAI_API_KEY=your_key
   ANTHROPIC_API_KEY=your_key
   ```

5. **Run database migrations**
   ```bash
   cd server
   npm run migrate
   ```

6. **Start the application**

   In separate terminals:

   **Terminal 1 - Start backend:**
   ```bash
   cd server
   npm run dev
   ```

   **Terminal 2 - Start frontend:**
   ```bash
   cd client
   npm run dev
   ```

   Or use the convenience script from root:
   ```bash
   npm run dev
   ```

7. **Access the application**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:5000

## Database Schema

### Core Tables

- **users**: User accounts with streak and quill tracking
- **manuscripts**: Writing projects with word count goals
- **chapters**: Individual chapters with content and word count
- **nodes**: Path progression elements (lessons, drafts, milestones)
- **daily_logs**: Daily writing activity tracking
- **story_bible**: Character and world information
- **leagues**: Weekly writing competitions
- **league_participants**: League membership and rankings
- **streak_freezes**: Streak preservation history
- **user_xp**: Experience points and levels
- **achievements**: Achievement definitions
- **user_achievements**: Earned achievements
- **consistency_alerts**: AI-detected story inconsistencies

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/profile` - Get user profile
- `GET /api/auth/verify` - Verify JWT token

### Manuscripts
- `GET /api/manuscripts` - Get all user manuscripts
- `POST /api/manuscripts` - Create new manuscript
- `GET /api/manuscripts/:id` - Get manuscript details
- `PUT /api/manuscripts/:id` - Update manuscript
- `DELETE /api/manuscripts/:id` - Delete manuscript
- `GET /api/manuscripts/:id/nodes` - Get manuscript path nodes

### Editor
- `GET /api/editor/manuscripts/:id/chapters` - Get all chapters
- `POST /api/editor/manuscripts/:id/chapters` - Create chapter
- `GET /api/editor/chapters/:id` - Get chapter content
- `PUT /api/editor/chapters/:id` - Update chapter
- `DELETE /api/editor/chapters/:id` - Delete chapter

### Streak
- `GET /api/streak/today` - Get today's progress
- `POST /api/streak/freeze` - Use streak freeze
- `GET /api/streak/history` - Get streak history

### Leagues
- `GET /api/leagues/current` - Get current league
- `POST /api/leagues/join` - Join a league

### AI (Placeholder)
- `GET /api/ai/manuscripts/:id/bible` - Get story bible
- `POST /api/ai/manuscripts/:id/bible` - Add story bible entry
- `POST /api/ai/manuscripts/:id/roleplay` - Character roleplay
- `POST /api/ai/manuscripts/:id/consistency-check` - Run consistency check

## Development

### Running Tests
```bash
# Backend tests (to be implemented)
cd server
npm test

# Frontend tests (to be implemented)
cd client
npm test
```

### Building for Production

```bash
# Build frontend
cd client
npm run build

# The built files will be in client/dist
```

### Environment Variables

See `server/.env.example` for all available configuration options.

## Gamification System

### Streak System
- Users must write their daily word goal to maintain streaks
- Streak freezes can be purchased with Quills (10 Quills = 1 freeze)
- Streaks are checked daily at midnight (user's timezone)

### XP & Leveling
- +10 XP per 100 words written
- Achievements grant bonus XP and Quills
- Levels unlock new features and rewards

### Quills (In-app Currency)
- Starting balance: 100 Quills
- Earn through achievements and milestones
- Spend on streak freezes and future features

### Leagues
- Weekly competitions (Sunday-Saturday)
- Bronze, Silver, Gold, Platinum, Diamond tiers
- Top 10 advance, bottom 5 demote
- Rewards based on final ranking

## Contributing

This is a product implementation for InkPath. For feature requests or bug reports, please create an issue in the repository.

## Future Roadmap

### Phase 3 - AI Integration
- [ ] Implement vector embeddings for story bible
- [ ] Build RAG-based consistency checking
- [ ] Add character roleplay with LLM
- [ ] Smart writing suggestions

### Phase 4 - Social Features
- [ ] Real-time writing sprints (WebSockets)
- [ ] Author community features
- [ ] Sharing and feedback system
- [ ] Writing challenges and events

### Phase 5 - Advanced Features
- [ ] Export to various formats (EPUB, PDF)
- [ ] Advanced analytics and insights
- [ ] Mobile app (React Native)
- [ ] Integration with publishing platforms

## License

MIT License - See LICENSE file for details

## Credits

Built with modern web technologies and inspired by Duolingo's gamification approach to learning.

---

**Happy Writing! 🪶**
