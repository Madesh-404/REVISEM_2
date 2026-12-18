import { Router } from 'express';
import {
  completeRevisionHandler,
  listRevisionsHandler,
  rescheduleRevisionHandler,
  scheduleMissingHandler,
  skipRevisionHandler,
  startRevisionHandler,
} from '../controllers/revisionController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', listRevisionsHandler);
router.post('/schedule-missing', scheduleMissingHandler);
router.post('/:id/start', startRevisionHandler);
router.post('/:id/complete', completeRevisionHandler);
router.post('/:id/skip', skipRevisionHandler);
router.patch('/:id/reschedule', rescheduleRevisionHandler);

export default router;
