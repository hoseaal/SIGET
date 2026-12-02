import { Router } from 'express';
import { UserRol } from '@prisma/client';
import {
  createAuditoriaType,
  listAuditoriaTypes,
} from '../controllers/auditoriaType.controller.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/', listAuditoriaTypes);
router.post(
  '/',
  authorize(UserRol.DIRECTOR, UserRol.JEFE_DIVISION_GENERAL),
  createAuditoriaType,
);

export default router;
