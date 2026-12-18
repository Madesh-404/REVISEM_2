import { Router } from 'express';
import {
  createStudyPlanHandler,
  deleteStudyPlanHandler,
  getStudyPlan,
  listStudyPlans,
  updateStudyPlanHandler,
} from '../controllers/studyPlanController.js';
import {
  createSubjectHandler,
  listSubjectsByPlan,
} from '../controllers/subjectController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', listStudyPlans);
router.post('/', createStudyPlanHandler);
router.get('/:id', getStudyPlan);
router.patch('/:id', updateStudyPlanHandler);
router.delete('/:id', deleteStudyPlanHandler);

// Nested subject routes under a study plan
router.get('/:planId/subjects', listSubjectsByPlan);
router.post('/:planId/subjects', createSubjectHandler);

export default router;
