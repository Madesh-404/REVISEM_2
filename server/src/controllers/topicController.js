import {
  createSubjectTopic,
  deleteUserTopic,
  getSubjectTopics,
  getUserTopicById,
  updateUserTopic,
} from '../services/topicService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const listTopicsBySubject = asyncHandler(async (req, res) => {
  const topics = await getSubjectTopics(req.params.subjectId, req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Topics retrieved.',
    data: { topics },
  });
});

export const getTopic = asyncHandler(async (req, res) => {
  const topic = await getUserTopicById(req.params.id, req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Topic retrieved.',
    data: { topic },
  });
});

export const createTopicHandler = asyncHandler(async (req, res) => {
  const result = await createSubjectTopic(req.params.subjectId, req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Topic created successfully.',
    data: result,
  });
});

export const updateTopicHandler = asyncHandler(async (req, res) => {
  const topic = await updateUserTopic(req.params.id, req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Topic updated successfully.',
    data: { topic },
  });
});

export const deleteTopicHandler = asyncHandler(async (req, res) => {
  await deleteUserTopic(req.params.id, req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Topic deleted successfully.',
  });
});
