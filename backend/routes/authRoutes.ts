import { Router } from 'express';
import {
  createDemoSession,
  getCurrentUser,
  loginSchema,
  loginUser,
  registerSchema,
  registerUser,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validateRequest.js';

const router = Router();

router.post('/register', authRateLimiter, validateBody(registerSchema), registerUser);
router.post('/login', authRateLimiter, validateBody(loginSchema), loginUser);
router.post('/demo', authRateLimiter, createDemoSession);
router.get('/me', requireAuth, getCurrentUser);

export default router;
