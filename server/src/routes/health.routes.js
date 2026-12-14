import { Router } from 'express';
import { checkSupabase, getHealth } from '../controllers/health.controller.js';

const router = Router();

router.get('/', getHealth);
router.get('/supabase', checkSupabase);

export default router;
