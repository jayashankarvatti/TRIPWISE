import { Router } from 'express';
import {
  createTrip,
  deleteTrip,
  getDestinationBySlug,
  getTripById,
  listDestinations,
  listUserTrips,
  saveTripSchema,
  updateTrip,
  updateTripSchema,
} from '../controllers/tripController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateRequest.js';

const router = Router();

router.get('/destinations', listDestinations);
router.get('/destinations/:slug', getDestinationBySlug);

router.get('/trips', requireAuth, listUserTrips);
router.post('/trips', requireAuth, validateBody(saveTripSchema), createTrip);
router.get('/trips/:id', requireAuth, getTripById);
router.patch('/trips/:id', requireAuth, validateBody(updateTripSchema), updateTrip);
router.delete('/trips/:id', requireAuth, deleteTrip);

export default router;
