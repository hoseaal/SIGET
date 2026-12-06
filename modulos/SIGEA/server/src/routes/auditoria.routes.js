import { Router } from 'express';
import {
  addTeamMember,
  createAuditoria,
  deleteAuditoria,
  getAuditoria,
  listAuditorias,
  listMyAuditorias,
  listTeam,
  removeTeamMember,
  updateAuditoria,
} from '../controllers/auditoria.controller.js';
import { PERMISSIONS } from '../config/permissions.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';

const router = Router();

const canWrite = authorize(...PERMISSIONS.expedientes.create);
const canDelete = authorize(...PERMISSIONS.expedientes.delete);
const canManageTeam = authorize(...PERMISSIONS.expedientes.team);

router.use(authenticate);

router.post('/', canWrite, createAuditoria);
router.get('/', listAuditorias);
router.get('/mine', listMyAuditorias);
router.get('/:id', getAuditoria);
router.put('/:id', canWrite, updateAuditoria);
router.delete('/:id', canDelete, deleteAuditoria);

router.get('/:id/team', listTeam);
router.post('/:id/team', canManageTeam, addTeamMember);
router.delete('/:id/team/:teamId', canManageTeam, removeTeamMember);

export default router;
