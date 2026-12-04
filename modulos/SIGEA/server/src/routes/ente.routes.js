import { Router } from 'express';
import { createEnte, deleteEnte, listEntes, updateEnte } from '../controllers/ente.controller.js';
import { PERMISSIONS } from '../config/permissions.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';

const router = Router();

const canWrite = authorize(...PERMISSIONS.entes.create);
const canDelete = authorize(...PERMISSIONS.entes.delete);

router.use(authenticate);

router.post('/', canWrite, createEnte);
router.get('/', listEntes);
router.put('/:id', canWrite, updateEnte);
router.delete('/:id', canDelete, deleteEnte);

export default router;
