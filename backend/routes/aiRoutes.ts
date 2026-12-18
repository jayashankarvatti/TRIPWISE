import { Router } from 'express';
import {
  chatSchema,
  generateItinerarySchema,
  handleChat,
  handleDeleteConversation,
  handleGenerateItinerary,
  handleGetConversation,
  handleGetProviderStatus,
  handleListConversations,
  handleListExecutions,
  handleOptimizeBudget,
  handlePackingList,
  handlePlanTrip,
  handleRecommendDestinations,
  handleResearchDestination,
  optimizeBudgetSchema,
  packingSchema,
  planTripSchema,
  recommendSchema,
  researchSchema,
} from '../controllers/aiController.js';
import { optionalAuth, requireAuth } from '../middleware/authMiddleware.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validateRequest.js';

const router = Router();

router.get('/status', handleGetProviderStatus);

router.post('/chat', aiRateLimiter, optionalAuth, validateBody(chatSchema), handleChat);
router.post('/plan-trip', aiRateLimiter, optionalAuth, validateBody(planTripSchema), handlePlanTrip);
router.post(
  '/recommend-destinations',
  aiRateLimiter,
  optionalAuth,
  validateBody(recommendSchema),
  handleRecommendDestinations
);
router.post(
  '/optimize-budget',
  aiRateLimiter,
  optionalAuth,
  validateBody(optimizeBudgetSchema),
  handleOptimizeBudget
);
router.post(
  '/generate-itinerary',
  aiRateLimiter,
  optionalAuth,
  validateBody(generateItinerarySchema),
  handleGenerateItinerary
);
router.post(
  '/research-destination',
  aiRateLimiter,
  optionalAuth,
  validateBody(researchSchema),
  handleResearchDestination
);
router.post('/packing-list', aiRateLimiter, optionalAuth, validateBody(packingSchema), handlePackingList);

router.get('/conversations', requireAuth, handleListConversations);
router.get('/conversations/:id', requireAuth, handleGetConversation);
router.delete('/conversations/:id', requireAuth, handleDeleteConversation);
router.get('/executions', requireAuth, handleListExecutions);

export default router;
