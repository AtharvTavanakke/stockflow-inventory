import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { queryInventoryAi } from '../services/aiService.js';

export const aiRouter = Router();

aiRouter.use(requireAuth);

const querySchema = z.object({
  question: z.string().min(2).max(500),
});

aiRouter.post('/query', async (req, res, next) => {
  try {
    const { question } = querySchema.parse(req.body);
    const result = await queryInventoryAi(question);
    res.json(result);
  } catch (err) {
    next(err);
  }
});
