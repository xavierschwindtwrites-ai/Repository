# InkPath - Complete Setup Guide

This guide will walk you through setting up InkPath from scratch.

## Prerequisites Check

Before starting, make sure you have:

- [ ] Node.js 18 or higher (`node --version`)
- [ ] npm 9 or higher (`npm --version`)
- [ ] PostgreSQL 14 or higher (`psql --version`)
- [ ] Git (`git --version`)

## Step-by-Step Setup

### 1. Database Setup

**Install PostgreSQL** (if not already installed):

**macOS:**
```bash
brew install postgresql@14
brew services start postgresql@14
```

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
```

**Windows:**
Download and install from https://www.postgresql.org/download/windows/

**Create the database:**

```bash
# Connect to PostgreSQL
psql postgres

# In psql shell, create database and user
CREATE DATABASE inkpath_db;
CREATE USER inkpath_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE inkpath_db TO inkpath_user;

# Connect to the new database
\c inkpath_db

# Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS vector;

# Exit psql
\q
```

### 2. Project Setup

**Clone and install dependencies:**

```bash
# Clone the repository
git clone <repository-url>
cd inkpath

# Install root dependencies
npm install

# Install server dependencies
cd server
npm install
cd ..

# Install client dependencies
cd client
npm install
cd ..
```

### 3. Environment Configuration

**Create server environment file:**

```bash
cd server
cp .env.example .env
```

**Edit `server/.env` with your configuration:**

```env
NODE_ENV=development
PORT=5000

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=inkpath_db
DB_USER=inkpath_user
DB_PASSWORD=your_secure_password

# JWT Configuration
# Generate a secure secret: openssl rand -base64 32
JWT_SECRET=your_generated_secret_here
JWT_EXPIRES_IN=7d

# Streak Configuration
STREAK_CHECK_HOUR=0
STREAK_WARNING_HOURS_BEFORE=2

# Client URL (for CORS)
CLIENT_URL=http://localhost:5173

# AI Configuration (Optional - for future features)
# OPENAI_API_KEY=sk-...
# ANTHROPIC_API_KEY=sk-ant-...
```

**Generate a secure JWT secret:**

```bash
# On Mac/Linux
openssl rand -base64 32

# Or use Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### 4. Database Migration

Run the schema migration to create all tables:

```bash
cd server
npm run migrate
```

You should see: "Migration completed successfully!"

### 5. Start the Application

**Option 1: Run both servers from root (recommended)**

Open a terminal in the project root:

```bash
npm run dev
```

This will start both the backend and frontend concurrently.

**Option 2: Run servers separately**

In separate terminals:

**Terminal 1 - Backend:**
```bash
cd server
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd client
npm run dev
```

### 6. Verify Installation

1. **Backend**: Visit http://localhost:5000/api/health
   - You should see: `{"status":"ok","message":"InkPath API is running"}`

2. **Frontend**: Visit http://localhost:5173
   - You should see the InkPath landing page

3. **Create an account**:
   - Click "Start Writing" or "Sign Up"
   - Fill in username, email, and password
   - You should be redirected to the dashboard

## Common Issues

### Port Already in Use

If port 5000 or 5173 is already in use:

1. **Find and kill the process:**
   ```bash
   # macOS/Linux
   lsof -ti:5000 | xargs kill
   lsof -ti:5173 | xargs kill
   ```

2. **Or change the port in .env:**
   ```env
   PORT=5001
   ```

### Database Connection Error

**Check PostgreSQL is running:**
```bash
# macOS
brew services list

# Linux
sudo systemctl status postgresql

# Start if not running
brew services start postgresql@14
# or
sudo systemctl start postgresql
```

**Verify database credentials:**
```bash
psql -U inkpath_user -d inkpath_db -h localhost
```

### Module Not Found Errors

Make sure all dependencies are installed:

```bash
# Root
npm install

# Server
cd server && npm install && cd ..

# Client
cd client && npm install && cd ..
```

### Migration Fails

If migration fails, you can manually run the SQL:

```bash
psql -U inkpath_user -d inkpath_db -h localhost -f server/src/config/schema.sql
```

## Development Workflow

### Making Changes

1. **Backend changes**: Server auto-restarts with nodemon
2. **Frontend changes**: Vite hot-reloads automatically
3. **Database changes**: Update `schema.sql` and re-run migrations

### Testing the Application

1. **Register a new account**
2. **Create a manuscript**
3. **Write some content** in the editor
4. **Check your daily progress** on the dashboard
5. **Join a league** to see competition features
6. **View your profile** to see stats and settings

### Helpful Commands

```bash
# View server logs
cd server && npm run dev

# Build frontend for production
cd client && npm run build

# Access database directly
psql -U inkpath_user -d inkpath_db

# Reset database (WARNING: deletes all data)
dropdb inkpath_db && createdb inkpath_db
cd server && npm run migrate
```

## Production Deployment

### Environment Variables for Production

Create `server/.env.production`:

```env
NODE_ENV=production
PORT=5000

# Use production database
DB_HOST=your-production-db-host
DB_NAME=inkpath_db_prod
DB_USER=inkpath_prod_user
DB_PASSWORD=strong_production_password

# Use strong JWT secret
JWT_SECRET=your_strong_production_secret

# Production client URL
CLIENT_URL=https://your-domain.com

# AI API Keys
OPENAI_API_KEY=your_production_key
ANTHROPIC_API_KEY=your_production_key
```

### Build Steps

```bash
# 1. Build frontend
cd client
npm run build
# Output will be in client/dist

# 2. Set up server environment
cd ../server
cp .env.production .env

# 3. Run migrations
npm run migrate

# 4. Start server
npm start
```

### Deployment Options

- **Heroku**: Use Heroku Postgres add-on
- **Vercel/Netlify**: Deploy frontend separately
- **DigitalOcean**: Use App Platform or Droplets
- **AWS**: EC2 + RDS
- **Render**: Combined deployment with PostgreSQL

## Next Steps

Once setup is complete:

1. **Explore the features**: Create manuscripts, write content, track streaks
2. **Join a league**: Compete with other authors (requires multiple users)
3. **Customize your goals**: Adjust daily word count in profile settings
4. **Implement AI features**: Add API keys to enable consistency checking (Phase 3)

## Support

For issues or questions:
- Check the main README.md
- Review the API documentation
- Check database schema in `server/src/config/schema.sql`

## Security Notes

- Never commit `.env` files
- Use strong passwords for production
- Rotate JWT secrets regularly
- Enable HTTPS in production
- Use environment-specific database credentials

---

Happy writing! 🪶
