import { Router } from 'express';
import healthRoutes from './health.routes.js';
import coursesRoutes from './courses.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/courses', coursesRoutes);

export default router;
