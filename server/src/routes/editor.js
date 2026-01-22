import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import pool from '../config/database.js';

const router = express.Router();

router.use(authenticateToken);

// Get chapters for a manuscript
router.get('/manuscripts/:manuscriptId/chapters', async (req, res) => {
  try {
    const { manuscriptId } = req.params;

    // Verify ownership
    const ownerCheck = await pool.query(
      'SELECT id FROM manuscripts WHERE id = $1 AND user_id = $2',
      [manuscriptId, req.user.id]
    );

    if (ownerCheck.rows.length === 0) {
      return res.status(404).json({ error: { message: 'Manuscript not found' } });
    }

    const result = await pool.query(
      'SELECT * FROM chapters WHERE manuscript_id = $1 ORDER BY position',
      [manuscriptId]
    );

    res.json({ chapters: result.rows });
  } catch (error) {
    console.error('Get chapters error:', error);
    res.status(500).json({ error: { message: 'Failed to get chapters' } });
  }
});

// Create a new chapter
router.post('/manuscripts/:manuscriptId/chapters', async (req, res) => {
  try {
    const { manuscriptId } = req.params;
    const { title, position } = req.body;

    // Verify ownership
    const ownerCheck = await pool.query(
      'SELECT id FROM manuscripts WHERE id = $1 AND user_id = $2',
      [manuscriptId, req.user.id]
    );

    if (ownerCheck.rows.length === 0) {
      return res.status(404).json({ error: { message: 'Manuscript not found' } });
    }

    const result = await pool.query(
      `INSERT INTO chapters (manuscript_id, title, position, content, word_count)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [manuscriptId, title, position || 0, '', 0]
    );

    res.status(201).json({ chapter: result.rows[0] });
  } catch (error) {
    console.error('Create chapter error:', error);
    res.status(500).json({ error: { message: 'Failed to create chapter' } });
  }
});

// Update chapter content
router.put('/chapters/:chapterId', async (req, res) => {
  try {
    const { chapterId } = req.params;
    const { content, title } = req.body;

    // Calculate word count (simple split by whitespace)
    const wordCount = content ? content.trim().split(/\s+/).filter(word => word.length > 0).length : 0;

    // Verify ownership through manuscript
    const ownerCheck = await pool.query(
      `SELECT c.id FROM chapters c
       JOIN manuscripts m ON c.manuscript_id = m.id
       WHERE c.id = $1 AND m.user_id = $2`,
      [chapterId, req.user.id]
    );

    if (ownerCheck.rows.length === 0) {
      return res.status(404).json({ error: { message: 'Chapter not found' } });
    }

    const result = await pool.query(
      `UPDATE chapters
       SET content = COALESCE($1, content),
           title = COALESCE($2, title),
           word_count = $3
       WHERE id = $4
       RETURNING *`,
      [content, title, wordCount, chapterId]
    );

    const chapter = result.rows[0];

    // Update manuscript total word count
    await pool.query(
      `UPDATE manuscripts
       SET total_word_count = (
         SELECT COALESCE(SUM(word_count), 0)
         FROM chapters
         WHERE manuscript_id = $1
       )
       WHERE id = $1`,
      [chapter.manuscript_id]
    );

    // Update daily log
    const today = new Date().toISOString().split('T')[0];
    await pool.query(
      `INSERT INTO daily_logs (user_id, manuscript_id, date, word_count_delta)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, date)
       DO UPDATE SET word_count_delta = daily_logs.word_count_delta + $4`,
      [req.user.id, chapter.manuscript_id, today, wordCount]
    );

    res.json({ chapter });
  } catch (error) {
    console.error('Update chapter error:', error);
    res.status(500).json({ error: { message: 'Failed to update chapter' } });
  }
});

// Get a specific chapter
router.get('/chapters/:chapterId', async (req, res) => {
  try {
    const { chapterId } = req.params;

    const result = await pool.query(
      `SELECT c.* FROM chapters c
       JOIN manuscripts m ON c.manuscript_id = m.id
       WHERE c.id = $1 AND m.user_id = $2`,
      [chapterId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: { message: 'Chapter not found' } });
    }

    res.json({ chapter: result.rows[0] });
  } catch (error) {
    console.error('Get chapter error:', error);
    res.status(500).json({ error: { message: 'Failed to get chapter' } });
  }
});

// Delete a chapter
router.delete('/chapters/:chapterId', async (req, res) => {
  try {
    const { chapterId } = req.params;

    const result = await pool.query(
      `DELETE FROM chapters c
       USING manuscripts m
       WHERE c.manuscript_id = m.id
       AND c.id = $1 AND m.user_id = $2
       RETURNING c.manuscript_id`,
      [chapterId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: { message: 'Chapter not found' } });
    }

    // Update manuscript total word count
    await pool.query(
      `UPDATE manuscripts
       SET total_word_count = (
         SELECT COALESCE(SUM(word_count), 0)
         FROM chapters
         WHERE manuscript_id = $1
       )
       WHERE id = $1`,
      [result.rows[0].manuscript_id]
    );

    res.json({ message: 'Chapter deleted successfully' });
  } catch (error) {
    console.error('Delete chapter error:', error);
    res.status(500).json({ error: { message: 'Failed to delete chapter' } });
  }
});

export default router;
