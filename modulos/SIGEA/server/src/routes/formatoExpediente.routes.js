import { Router } from 'express';
import {
  createFormato,
  deleteFormato,
  downloadFormato,
  listFormatos,
} from '../controllers/formatoExpediente.controller.js';
import { PERMISSIONS } from '../config/permissions.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { uploadFormatoFile } from '../middleware/upload.middleware.js';

const router = Router();

const canWrite = authorize(...PERMISSIONS.formatos.create);
const canDelete = authorize(...PERMISSIONS.formatos.delete);

router.use(authenticate);

router.get('/', listFormatos);
router.post('/', canWrite, uploadFormatoFile, createFormato);
router.delete('/:id', canDelete, deleteFormato);
router.get('/:id/file', downloadFormato);

export default router;
