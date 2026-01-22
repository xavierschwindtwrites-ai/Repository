import pool from '../config/database.js';

export async function checkStreaks() {
  try {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    // Get all users
    const usersResult = await pool.query('SELECT id, daily_word_goal FROM users');
    const users = usersResult.rows;

    for (const user of users) {
      // Check yesterday's log
      const logResult = await pool.query(
        'SELECT word_count_delta, streak_preserved FROM daily_logs WHERE user_id = $1 AND date = $2',
        [user.id, yesterdayStr]
      );

      const log = logResult.rows[0];

      // If no log exists or goal not met and not preserved
      if (!log || (log.word_count_delta < user.daily_word_goal && !log.streak_preserved)) {
        // Reset streak
        await pool.query(
          'UPDATE users SET streak_count = 0 WHERE id = $1',
          [user.id]
        );
        console.log(`Streak reset for user ${user.id}`);
      } else {
        // Increment streak
        await pool.query(
          'UPDATE users SET streak_count = streak_count + 1, max_streak = GREATEST(max_streak, streak_count + 1) WHERE id = $1',
          [user.id]
        );
        console.log(`Streak incremented for user ${user.id}`);
      }
    }

    console.log('Streak check completed');
  } catch (error) {
    console.error('Streak check error:', error);
  }
}
