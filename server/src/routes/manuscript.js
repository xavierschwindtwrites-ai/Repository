import express from 'express';
import {
  createManuscript,
  getManuscripts,
  getManuscript,
  updateManuscript,
  deleteManuscript,
  getNodes
} from '../controllers/manuscriptController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);

router.post('/', createManuscript);
router.get('/', getManuscripts);
router.get('/:id', getManuscript);
router.put('/:id', updateManuscript);
router.delete('/:id', deleteManuscript);
router.get('/:id/nodes', getNodes);

export default router;
