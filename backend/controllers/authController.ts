import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { Request, Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest, signAuthToken } from '../middleware/authMiddleware.js';
import { Trip } from '../models/Trip.js';
import { User } from '../models/User.js';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  password: z.string().min(6).max(100),
  homeCity: z.string().trim().min(2).max(60).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(120),
  password: z.string().min(1).max(100),
});

export async function registerUser(req: Request, res: Response): Promise<void> {
  try {
    const { name, email, password, homeCity } = req.body as z.infer<typeof registerSchema>;
    const normalizedEmail = email.toLowerCase();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      res.status(409).json({ success: false, error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email: normalizedEmail,
      passwordHash,
      homeCity: homeCity || 'Bengaluru',
      isDemo: false,
    });

    const token = signAuthToken({
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      isDemo: false,
    });

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        homeCity: user.homeCity,
        isDemo: false,
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : 'Registration failed.',
    });
  }
}

export async function loginUser(req: Request, res: Response): Promise<void> {
  try {
    const { email, password } = req.body as z.infer<typeof loginSchema>;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || user.isDemo) {
      res.status(401).json({ success: false, error: 'Invalid email or password.' });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ success: false, error: 'Invalid email or password.' });
      return;
    }

    const token = signAuthToken({
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      isDemo: false,
    });

    res.json({
      success: true,
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        homeCity: user.homeCity,
        isDemo: false,
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : 'Sign-in failed.',
    });
  }
}

export async function createDemoSession(_req: Request, res: Response): Promise<void> {
  try {
    const suffix = crypto.randomBytes(4).toString('hex');
    const demoEmail = `guest-${suffix}@demo.tripwise.local`;
    const user = await User.create({
      name: 'Guest Traveler',
      email: demoEmail,
      passwordHash: '!DEMO_NO_PASSWORD_LOGIN',
      homeCity: 'Bengaluru',
      isDemo: true,
    });

    // Seed one sample planned trip for this isolated demo traveler so My Trips & Trip Details have immediate data
    await Trip.create({
      userId: user._id,
      title: '3-Day Ooty Hill Retreat',
      destinationSlug: 'ooty',
      destinationName: 'Ooty',
      originCity: 'Bengaluru',
      durationDays: 3,
      travelers: 2,
      budgetLimit: 15000,
      budgetCurrency: 'INR',
      travelStyle: 'balanced',
      transportMode: 'train',
      expenses: {
        transport: 4450,
        accommodation: 4800,
        food: 3300,
        sightseeing: 1950,
        miscellaneous: 870,
        total: 15370,
      },
      itinerary: [
        {
          day: 1,
          theme: 'Arrival & Ooty Central Orientation',
          activities: [
            { timeSlot: '09:30 AM', title: 'Arrival in Ooty & Check-in', zone: 'Town Center', category: 'logistics', estimatedCost: 0, notes: 'Settle in and grab cardamom tea.' },
            { timeSlot: '02:30 PM', title: 'Government Botanical Garden', zone: 'Ooty Central', category: 'nature', estimatedCost: 300, notes: '55-acre terraced garden established in 1848.' },
            { timeSlot: '05:30 PM', title: 'Charing Cross Handmade Chocolate & Spice Bazaar', zone: 'Ooty Central', category: 'shopping', estimatedCost: 800, notes: 'Local dark chocolates and eucalyptus oil.' },
          ],
          meals: 'South Indian breakfast · Cafe lunch · Hot Nilgiri thali dinner',
          restNote: 'Keep afternoon relaxed after hill ascent.',
          estimatedDayCost: 1100,
        },
        {
          day: 2,
          theme: 'Coonoor Corridor Deep Exploration',
          activities: [
            { timeSlot: '09:00 AM', title: 'Nilgiri Mountain Railway Toy Train Ride', zone: 'Coonoor Corridor', category: 'heritage', estimatedCost: 700, notes: 'UNESCO rack-and-pinion train through 16 tunnels.' },
            { timeSlot: '02:00 PM', title: 'Highfield Tea Factory & Estate Tasting', zone: 'Coonoor Corridor', category: 'food', estimatedCost: 500, notes: 'Orthodox Nilgiri tea processing walkthrough.' },
            { timeSlot: '05:15 PM', title: 'Doddabetta Peak & Ridge Trail', zone: 'Ooty Central', category: 'nature', estimatedCost: 240, notes: 'Highest Nilgiri summit at 2,637m.' },
          ],
          meals: 'Estate breakfast · Coonoor heritage cafe lunch · Wood-fired dinner',
          restNote: 'Midday tea break at Coonoor.',
          estimatedDayCost: 1440,
        },
        {
          day: 3,
          theme: 'Morning Highlights & Departure',
          activities: [
            { timeSlot: '09:30 AM', title: 'Pykara Falls & Pine Forest Walk', zone: 'Pykara West', category: 'adventure', estimatedCost: 800, notes: 'Quiet trail through tall pine groves.' },
            { timeSlot: '04:30 PM', title: 'Local Market Walk & Departure from Ooty', zone: 'Town Center', category: 'shopping', estimatedCost: 0, notes: 'Pick up Nilgiri frost tea before departure.' },
          ],
          meals: 'Breakfast at stay · Highway lunch on return',
          restNote: 'Allow buffer time for downhill ghat traffic.',
          estimatedDayCost: 800,
        },
      ],
      packingList: [
        { category: 'Documents & Essentials', item: 'Government photo ID & booking PDFs', essential: true, packed: true },
        { category: 'Mountain & Cold Layers', item: 'Insulated fleece jacket & walking shoes', essential: true, packed: false },
        { category: 'Weather Protection', item: 'Compact folding umbrella', essential: true, packed: false },
      ],
      researchSummary: {
        bestTimeToVisit: 'October to June',
        culturalNote: 'Home to indigenous Toda and Badaga communities and Nilgiri frost-tea estates.',
        transportGuidance: 'Book Toy Train tickets early; shared TNSTC buses connect Ooty and Coonoor.',
        precautions: ['Carry warm evening layers', 'Avoid driving hairpin bends in heavy fog'],
      },
      status: 'planned',
      aiGenerated: true,
    });

    const token = signAuthToken({
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      isDemo: true,
    });

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        homeCity: user.homeCity,
        isDemo: true,
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : 'Unable to start guest session.',
    });
  }
}

export async function getCurrentUser(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, error: 'Not authenticated.' });
    return;
  }
  const user = await User.findById(req.user.id).select('-passwordHash').lean();
  if (!user) {
    res.status(404).json({ success: false, error: 'User not found.' });
    return;
  }
  res.json({ success: true, user });
}
