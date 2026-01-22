import pool from '../config/database.js';
import bcrypt from 'bcrypt';

class User {
  static async create({ username, email, password }) {
    const hashedPassword = await bcrypt.hash(password, 10);

    const query = `
      INSERT INTO users (username, email, password_hash)
      VALUES ($1, $2, $3)
      RETURNING id, username, email, streak_count, quills_balance, daily_word_goal, created_at
    `;

    const result = await pool.query(query, [username, email, hashedPassword]);

    // Create initial XP record
    await pool.query(
      'INSERT INTO user_xp (user_id) VALUES ($1)',
      [result.rows[0].id]
    );

    return result.rows[0];
  }

  static async findByEmail(email) {
    const query = 'SELECT * FROM users WHERE email = $1';
    const result = await pool.query(query, [email]);
    return result.rows[0];
  }

  static async findById(id) {
    const query = `
      SELECT u.id, u.username, u.email, u.streak_count, u.max_streak,
             u.quills_balance, u.daily_word_goal, u.timezone, u.created_at,
             ux.total_xp, ux.level, ux.xp_to_next_level
      FROM users u
      LEFT JOIN user_xp ux ON u.id = ux.user_id
      WHERE u.id = $1
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async findByUsername(username) {
    const query = 'SELECT * FROM users WHERE username = $1';
    const result = await pool.query(query, [username]);
    return result.rows[0];
  }

  static async updateStreak(userId, streakCount) {
    const query = `
      UPDATE users
      SET streak_count = $1,
          max_streak = GREATEST(max_streak, $1)
      WHERE id = $2
      RETURNING streak_count, max_streak
    `;
    const result = await pool.query(query, [streakCount, userId]);
    return result.rows[0];
  }

  static async updateQuills(userId, amount) {
    const query = `
      UPDATE users
      SET quills_balance = quills_balance + $1
      WHERE id = $2
      RETURNING quills_balance
    `;
    const result = await pool.query(query, [amount, userId]);
    return result.rows[0];
  }

  static async validatePassword(email, password) {
    const user = await this.findByEmail(email);
    if (!user) return null;

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) return null;

    // Don't return password hash
    const { password_hash, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  static async updateSettings(userId, settings) {
    const { daily_word_goal, timezone } = settings;
    const query = `
      UPDATE users
      SET daily_word_goal = COALESCE($1, daily_word_goal),
          timezone = COALESCE($2, timezone)
      WHERE id = $3
      RETURNING id, username, email, daily_word_goal, timezone
    `;
    const result = await pool.query(query, [daily_word_goal, timezone, userId]);
    return result.rows[0];
  }
}

export default User;
