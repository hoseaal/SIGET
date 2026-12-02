import { Router } from 'express';
import { UserRol } from '@prisma/client';
import {
  addTeamMember,
  createAuditoria,
  deleteAuditoria,
  listAuditorias,
  listTeam,
  removeTeamMember,
  updateAuditoria,
} from '../controllers/auditoria.controller.js';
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

const canDelete = authorize(UserRol.DIRECTOR, UserRol.JEFE_DIVISION_GENERAL);

const canManageTeam = authorize(
  UserRol.DIRECTOR,
  UserRol.JEFE_DIVISION_GENERAL,
  UserRol.SUPERVISOR,
);

router.use(authenticate);

router.post('/', canWrite, createAuditoria);
router.get('/', listAuditorias);
router.put('/:id', canWrite, updateAuditoria);
router.delete('/:id', canDelete, deleteAuditoria);

router.get('/:id/team', listTeam);
router.post('/:id/team', canManageTeam, addTeamMember);
router.delete('/:id/team/:teamId', canManageTeam, removeTeamMember);

export default router;
