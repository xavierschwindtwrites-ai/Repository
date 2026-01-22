import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import User from '../models/User.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/stats', async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    res.json({ stats: user });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: { message: 'Failed to get stats' } });
  }
});

router.put('/settings', async (req, res) => {
  try {
    const user = await User.updateSettings(req.user.id, req.body);
    res.json({ message: 'Settings updated', user });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: { message: 'Failed to update settings' } });
  }
});

export default router;
