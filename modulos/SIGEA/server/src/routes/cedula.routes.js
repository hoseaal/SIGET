import { Router } from 'express';
import {
  createCedula,
  deleteCedula,
  downloadCedula,
  listCedulas,
  updateCedula,
} from '../controllers/cedula.controller.js';
import { PERMISSIONS } from '../config/permissions.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { uploadCedulaFile } from '../middleware/upload.middleware.js';

const router = Router();

const canWrite = authorize(...PERMISSIONS.cedulas.create);
const canDelete = authorize(...PERMISSIONS.cedulas.delete);

router.use(authenticate);

router.get('/', listCedulas);
router.post('/', canWrite, uploadCedulaFile, createCedula);
router.put('/:id', canWrite, uploadCedulaFile, updateCedula);
router.delete('/:id', canDelete, deleteCedula);
router.get('/:id/file', downloadCedula);

export default router;
