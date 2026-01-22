import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import pool from '../config/database.js';

const router = express.Router();

router.use(authenticateToken);

// Get today's progress
router.get('/today', async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];

    const result = await pool.query(
      `SELECT * FROM daily_logs
       WHERE user_id = $1 AND date = $2`,
      [req.user.id, today]
    );

    const log = result.rows[0] || {
      date: today,
      word_count_delta: 0,
      time_spent_minutes: 0,
      streak_preserved: false
    };

    // Get user's daily goal
    const userResult = await pool.query(
      'SELECT daily_word_goal FROM users WHERE id = $1',
      [req.user.id]
    );

    const dailyGoal = userResult.rows[0]?.daily_word_goal || 500;

    res.json({
      log,
      goal: dailyGoal,
      progress: Math.min((log.word_count_delta / dailyGoal) * 100, 100)
    });
  } catch (error) {
    console.error('Get today error:', error);
    res.status(500).json({ error: { message: 'Failed to get today\'s progress' } });
  }
});

// Use streak freeze
router.post('/freeze', async (req, res) => {
  try {
    const FREEZE_COST = 10;
    const today = new Date().toISOString().split('T')[0];

    // Check if already used today
    const existingFreeze = await pool.query(
      'SELECT id FROM streak_freezes WHERE user_id = $1 AND used_date = $2',
      [req.user.id, today]
    );

    if (existingFreeze.rows.length > 0) {
      return res.status(400).json({
        error: { message: 'Streak freeze already used today' }
      });
    }

    // Check quill balance
    const userResult = await pool.query(
      'SELECT quills_balance FROM users WHERE id = $1',
      [req.user.id]
    );

    const quillsBalance = userResult.rows[0]?.quills_balance || 0;

    if (quillsBalance < FREEZE_COST) {
      return res.status(400).json({
        error: { message: 'Insufficient quills' }
      });
    }

    // Use freeze
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // Deduct quills
      await client.query(
        'UPDATE users SET quills_balance = quills_balance - $1 WHERE id = $2',
        [FREEZE_COST, req.user.id]
      );

      // Record freeze
      await client.query(
        'INSERT INTO streak_freezes (user_id, used_date, quills_spent) VALUES ($1, $2, $3)',
        [req.user.id, today, FREEZE_COST]
      );

      // Update daily log to mark as preserved
      await client.query(
        `INSERT INTO daily_logs (user_id, date, streak_preserved)
         VALUES ($1, $2, TRUE)
         ON CONFLICT (user_id, date)
         DO UPDATE SET streak_preserved = TRUE`,
        [req.user.id, today]
      );

      await client.query('COMMIT');

      res.json({
        message: 'Streak freeze activated',
        quills_remaining: quillsBalance - FREEZE_COST
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Use freeze error:', error);
    res.status(500).json({ error: { message: 'Failed to use streak freeze' } });
  }
});

// Get streak history
router.get('/history', async (req, res) => {
  try {
    const { days = 30 } = req.query;

    const result = await pool.query(
      `SELECT date, word_count_delta, streak_preserved
       FROM daily_logs
       WHERE user_id = $1
       AND date >= CURRENT_DATE - INTERVAL '${parseInt(days)} days'
       ORDER BY date DESC`,
      [req.user.id]
    );

    res.json({ history: result.rows });
  } catch (error) {
    console.error('Get history error:', error);
    res.status(500).json({ error: { message: 'Failed to get streak history' } });
  }
});

export default router;
