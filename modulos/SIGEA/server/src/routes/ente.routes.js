import { Router } from 'express';
import { UserRol } from '@prisma/client';
import { createEnte, deleteEnte, listEntes, updateEnte } from '../controllers/ente.controller.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';

const router = Router();

const canWrite = authorize(
  UserRol.DIRECTOR,
  UserRol.JEFE_DIVISION_GENERAL,
  UserRol.SUPERVISOR,
  UserRol.ANALISTA_ADMINISTRATIVO,
);

const canDelete = authorize(UserRol.DIRECTOR, UserRol.JEFE_DIVISION_GENERAL);

router.use(authenticate);

router.post('/', canWrite, createEnte);
router.get('/', listEntes);
router.put('/:id', canWrite, updateEnte);
router.delete('/:id', canDelete, deleteEnte);

export default router;
