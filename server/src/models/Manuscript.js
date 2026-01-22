import pool from '../config/database.js';

class Manuscript {
  static async create(userId, { title, genre, target_word_count }) {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // Create manuscript
      const manuscriptQuery = `
        INSERT INTO manuscripts (user_id, title, genre, target_word_count)
        VALUES ($1, $2, $3, $4)
        RETURNING *
      `;
      const manuscriptResult = await client.query(manuscriptQuery, [
        userId,
        title,
        genre || null,
        target_word_count || 80000
      ]);
      const manuscript = manuscriptResult.rows[0];

      // Create initial path nodes
      const initialNodes = [
        { type: 'lesson', title: 'Introduction to Your Journey', position: 0, status: 'active' },
        { type: 'draft', title: 'Chapter 1: The Beginning', position: 1, status: 'locked', required_word_count: 2000 },
        { type: 'lesson', title: 'Character Development', position: 2, status: 'locked' },
        { type: 'draft', title: 'Chapter 2: Rising Action', position: 3, status: 'locked', required_word_count: 2000 },
        { type: 'milestone', title: 'First 10,000 Words', position: 4, status: 'locked', required_word_count: 10000 },
      ];

      for (const node of initialNodes) {
        await client.query(
          `INSERT INTO nodes (manuscript_id, type, title, position, status, required_word_count)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [manuscript.id, node.type, node.title, node.position, node.status, node.required_word_count || null]
        );
      }

      await client.query('COMMIT');
      return manuscript;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async findByUserId(userId) {
    const query = `
      SELECT m.*,
             COUNT(DISTINCT c.id) as chapter_count,
             COUNT(DISTINCT n.id) FILTER (WHERE n.status = 'completed') as completed_nodes
      FROM manuscripts m
      LEFT JOIN chapters c ON m.id = c.manuscript_id
      LEFT JOIN nodes n ON m.id = n.manuscript_id
      WHERE m.user_id = $1
      GROUP BY m.id
      ORDER BY m.created_at DESC
    `;
    const result = await pool.query(query, [userId]);
    return result.rows;
  }

  static async findById(id, userId) {
    const query = `
      SELECT m.*,
             COUNT(DISTINCT c.id) as chapter_count
      FROM manuscripts m
      LEFT JOIN chapters c ON m.id = c.manuscript_id
      WHERE m.id = $1 AND m.user_id = $2
      GROUP BY m.id
    `;
    const result = await pool.query(query, [id, userId]);
    return result.rows[0];
  }

  static async update(id, userId, updates) {
    const { title, genre, target_word_count, status } = updates;

    const query = `
      UPDATE manuscripts
      SET title = COALESCE($1, title),
          genre = COALESCE($2, genre),
          target_word_count = COALESCE($3, target_word_count),
          status = COALESCE($4, status)
      WHERE id = $5 AND user_id = $6
      RETURNING *
    `;

    const result = await pool.query(query, [
      title,
      genre,
      target_word_count,
      status,
      id,
      userId
    ]);

    return result.rows[0];
  }

  static async delete(id, userId) {
    const query = 'DELETE FROM manuscripts WHERE id = $1 AND user_id = $2 RETURNING *';
    const result = await pool.query(query, [id, userId]);
    return result.rows[0];
  }

  static async updateWordCount(id) {
    const query = `
      UPDATE manuscripts
      SET total_word_count = (
        SELECT COALESCE(SUM(word_count), 0)
        FROM chapters
        WHERE manuscript_id = $1
      )
      WHERE id = $1
      RETURNING total_word_count
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async getNodes(manuscriptId, userId) {
    // First verify user owns this manuscript
    const ownerCheck = await pool.query(
      'SELECT id FROM manuscripts WHERE id = $1 AND user_id = $2',
      [manuscriptId, userId]
    );

    if (ownerCheck.rows.length === 0) {
      return null;
    }

    const query = `
      SELECT *
      FROM nodes
      WHERE manuscript_id = $1
      ORDER BY position
    `;
    const result = await pool.query(query, [manuscriptId]);
    return result.rows;
  }

  static async updateNode(nodeId, updates) {
    const { status, current_word_count } = updates;

    const query = `
      UPDATE nodes
      SET status = COALESCE($1, status),
          current_word_count = COALESCE($2, current_word_count)
      WHERE id = $3
      RETURNING *
    `;

    const result = await pool.query(query, [status, current_word_count, nodeId]);
    return result.rows[0];
  }
}

export default Manuscript;
