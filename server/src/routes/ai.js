import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import pool from '../config/database.js';

const router = express.Router();

router.use(authenticateToken);

// Get story bible entries for a manuscript
router.get('/manuscripts/:manuscriptId/bible', async (req, res) => {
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
      'SELECT * FROM story_bible WHERE manuscript_id = $1 ORDER BY entity_type, entity_name',
      [manuscriptId]
    );

    res.json({ entries: result.rows });
  } catch (error) {
    console.error('Get bible error:', error);
    res.status(500).json({ error: { message: 'Failed to get story bible' } });
  }
});

// Add story bible entry
router.post('/manuscripts/:manuscriptId/bible', async (req, res) => {
  try {
    const { manuscriptId } = req.params;
    const { entity_type, entity_name, attributes, description } = req.body;

    // Verify ownership
    const ownerCheck = await pool.query(
      'SELECT id FROM manuscripts WHERE id = $1 AND user_id = $2',
      [manuscriptId, req.user.id]
    );

    if (ownerCheck.rows.length === 0) {
      return res.status(404).json({ error: { message: 'Manuscript not found' } });
    }

    const result = await pool.query(
      `INSERT INTO story_bible (manuscript_id, entity_type, entity_name, attributes, description)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (manuscript_id, entity_type, entity_name)
       DO UPDATE SET attributes = $4, description = $5
       RETURNING *`,
      [manuscriptId, entity_type, entity_name, JSON.stringify(attributes), description]
    );

    res.status(201).json({ entry: result.rows[0] });
  } catch (error) {
    console.error('Add bible entry error:', error);
    res.status(500).json({ error: { message: 'Failed to add bible entry' } });
  }
});

// Character roleplay chat (placeholder for AI integration)
router.post('/manuscripts/:manuscriptId/roleplay', async (req, res) => {
  try {
    const { manuscriptId } = req.params;
    const { character_name, message } = req.body;

    // Verify ownership
    const ownerCheck = await pool.query(
      'SELECT id FROM manuscripts WHERE id = $1 AND user_id = $2',
      [manuscriptId, req.user.id]
    );

    if (ownerCheck.rows.length === 0) {
      return res.status(404).json({ error: { message: 'Manuscript not found' } });
    }

    // Get character from story bible
    const characterResult = await pool.query(
      'SELECT * FROM story_bible WHERE manuscript_id = $1 AND entity_type = $2 AND entity_name = $3',
      [manuscriptId, 'character', character_name]
    );

    if (characterResult.rows.length === 0) {
      return res.status(404).json({ error: { message: 'Character not found in story bible' } });
    }

    const character = characterResult.rows[0];

    // TODO: Integrate with LLM API (GPT-4 or Claude)
    // For now, return a placeholder response
    const response = {
      character: character_name,
      message: `[AI Roleplay Response - To be implemented with ${process.env.OPENAI_API_KEY ? 'OpenAI' : 'Anthropic'} API]`,
      context: character.attributes
    };

    res.json(response);
  } catch (error) {
    console.error('Roleplay error:', error);
    res.status(500).json({ error: { message: 'Failed to process roleplay' } });
  }
});

// Consistency check (placeholder for AI integration)
router.post('/manuscripts/:manuscriptId/consistency-check', async (req, res) => {
  try {
    const { manuscriptId } = req.params;
    const { chapter_id } = req.body;

    // Verify ownership
    const ownerCheck = await pool.query(
      'SELECT id FROM manuscripts WHERE id = $1 AND user_id = $2',
      [manuscriptId, req.user.id]
    );

    if (ownerCheck.rows.length === 0) {
      return res.status(404).json({ error: { message: 'Manuscript not found' } });
    }

    // Get active alerts
    const alertsResult = await pool.query(
      `SELECT * FROM consistency_alerts
       WHERE manuscript_id = $1 AND status = 'active'
       ORDER BY created_at DESC`,
      [manuscriptId]
    );

    // TODO: Implement AI consistency checking with vector search
    res.json({
      alerts: alertsResult.rows,
      message: 'AI consistency checking to be implemented'
    });
  } catch (error) {
    console.error('Consistency check error:', error);
    res.status(500).json({ error: { message: 'Failed to check consistency' } });
  }
});

export default router;
