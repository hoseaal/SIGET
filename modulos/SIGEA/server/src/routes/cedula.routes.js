import { Router } from 'express';
import { UserRol } from '@prisma/client';
import {
  createCedula,
  deleteCedula,
  listCedulas,
  updateCedula,
} from '../controllers/cedula.controller.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';

const router = Router();

const canWrite = authorize(
  UserRol.DIRECTOR,
  UserRol.JEFE_DIVISION_GENERAL,
  UserRol.SUPERVISOR,
  UserRol.ABOGADO,
  UserRol.ANALISTA_ADMINISTRATIVO,
  UserRol.AUDITOR,
);

const canDelete = authorize(
  UserRol.DIRECTOR,
  UserRol.JEFE_DIVISION_GENERAL,
  UserRol.SUPERVISOR,
);

router.use(authenticate);

router.get('/', listCedulas);
router.post('/', canWrite, createCedula);
router.put('/:id', canWrite, updateCedula);
router.delete('/:id', canDelete, deleteCedula);

export default router;
