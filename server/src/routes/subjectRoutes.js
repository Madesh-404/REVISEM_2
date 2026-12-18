import { Router } from 'express';
import {
  deleteSubjectHandler,
  getSubject,
  updateSubjectHandler,
} from '../controllers/subjectController.js';
import {
  createTopicHandler,
  listTopicsBySubject,
} from '../controllers/topicController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/:id', getSubject);
router.patch('/:id', updateSubjectHandler);
router.delete('/:id', deleteSubjectHandler);

// Nested topic routes under a subject
router.get('/:subjectId/topics', listTopicsBySubject);
router.post('/:subjectId/topics', createTopicHandler);

export default router;
