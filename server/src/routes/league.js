import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import pool from '../config/database.js';

const router = express.Router();

router.use(authenticateToken);

// Get current league
router.get('/current', async (req, res) => {
  try {
    const userResult = await pool.query(
      'SELECT current_league_id FROM users WHERE id = $1',
      [req.user.id]
    );

    const leagueId = userResult.rows[0]?.current_league_id;

    if (!leagueId) {
      return res.json({ league: null, message: 'Not in a league yet' });
    }

    // Get league details
    const leagueResult = await pool.query(
      'SELECT * FROM leagues WHERE id = $1',
      [leagueId]
    );

    // Get participants with ranking
    const participantsResult = await pool.query(
      `SELECT lp.*, u.username
       FROM league_participants lp
       JOIN users u ON lp.user_id = u.id
       WHERE lp.league_id = $1
       ORDER BY lp.weekly_word_count DESC`,
      [leagueId]
    );

    const participants = participantsResult.rows.map((p, index) => ({
      ...p,
      rank: index + 1
    }));

    res.json({
      league: leagueResult.rows[0],
      participants,
      user_rank: participants.find(p => p.user_id === req.user.id)?.rank || null
    });
  } catch (error) {
    console.error('Get current league error:', error);
    res.status(500).json({ error: { message: 'Failed to get league' } });
  }
});

// Join a league (auto-match)
router.post('/join', async (req, res) => {
  try {
    // Check if already in a league
    const userResult = await pool.query(
      'SELECT current_league_id FROM users WHERE id = $1',
      [req.user.id]
    );

    if (userResult.rows[0]?.current_league_id) {
      return res.status(400).json({
        error: { message: 'Already in a league' }
      });
    }

    // Find or create a league for current week
    const today = new Date();
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay()); // Start of week (Sunday)
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);

    const weekStartStr = weekStart.toISOString().split('T')[0];
    const weekEndStr = weekEnd.toISOString().split('T')[0];

    // Find available league (less than 30 participants)
    const availableLeagueResult = await pool.query(
      `SELECT l.id FROM leagues l
       LEFT JOIN league_participants lp ON l.id = lp.league_id
       WHERE l.week_start = $1 AND l.tier = 'bronze'
       GROUP BY l.id
       HAVING COUNT(lp.id) < 30
       LIMIT 1`,
      [weekStartStr]
    );

    let leagueId;

    if (availableLeagueResult.rows.length > 0) {
      leagueId = availableLeagueResult.rows[0].id;
    } else {
      // Create new league
      const newLeagueResult = await pool.query(
        `INSERT INTO leagues (name, tier, week_start, week_end)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [`Bronze League ${weekStartStr}`, 'bronze', weekStartStr, weekEndStr]
      );
      leagueId = newLeagueResult.rows[0].id;
    }

    // Add user to league
    await pool.query(
      'INSERT INTO league_participants (league_id, user_id) VALUES ($1, $2)',
      [leagueId, req.user.id]
    );

    // Update user's current league
    await pool.query(
      'UPDATE users SET current_league_id = $1 WHERE id = $2',
      [leagueId, req.user.id]
    );

    res.json({
      message: 'Successfully joined league',
      league_id: leagueId
    });
  } catch (error) {
    console.error('Join league error:', error);
    res.status(500).json({ error: { message: 'Failed to join league' } });
  }
});

export default router;
