import { Router } from 'express';
import {
  createCedula,
  deleteCedula,
  listCedulas,
  updateCedula,
} from '../controllers/cedula.controller.js';
import { PERMISSIONS } from '../config/permissions.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';

const router = Router();

const canWrite = authorize(...PERMISSIONS.cedulas.create);
const canDelete = authorize(...PERMISSIONS.cedulas.delete);

router.use(authenticate);

router.get('/', listCedulas);
router.post('/', canWrite, createCedula);
router.put('/:id', canWrite, updateCedula);
router.delete('/:id', canDelete, deleteCedula);

export default router;
