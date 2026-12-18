import { Router } from 'express';
import {
  deleteTopicHandler,
  getTopic,
  updateTopicHandler,
} from '../controllers/topicController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/:id', getTopic);
router.patch('/:id', updateTopicHandler);
router.delete('/:id', deleteTopicHandler);

export default router;
