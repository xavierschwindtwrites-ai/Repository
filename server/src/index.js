import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import cron from 'node-cron';

// Import routes
import authRoutes from './routes/auth.js';
import userRoutes from './routes/user.js';
import manuscriptRoutes from './routes/manuscript.js';
import editorRoutes from './routes/editor.js';
import streakRoutes from './routes/streak.js';
import leagueRoutes from './routes/league.js';
import aiRoutes from './routes/ai.js';

// Import jobs
import { checkStreaks } from './jobs/streakChecker.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/manuscripts', manuscriptRoutes);
app.use('/api/editor', editorRoutes);
app.use('/api/streak', streakRoutes);
app.use('/api/leagues', leagueRoutes);
app.use('/api/ai', aiRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'InkPath API is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: {
      message: err.message || 'Internal server error',
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: { message: 'Route not found' } });
});

// Schedule streak checker to run daily at midnight
cron.schedule('0 0 * * *', async () => {
  console.log('Running daily streak checker...');
  await checkStreaks();
});

// Schedule streak warning notification (2 hours before midnight)
cron.schedule('0 22 * * *', async () => {
  console.log('Running streak warning notifications...');
  // TODO: Implement streak warning notifications
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 InkPath server running on port ${PORT}`);
  console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 Client URL: ${process.env.CLIENT_URL || 'http://localhost:5173'}`);
});

export default app;
