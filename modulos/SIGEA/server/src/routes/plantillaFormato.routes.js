import { Router } from 'express';
import {
  createPlantilla,
  deletePlantilla,
  downloadPlantilla,
  listPlantillas,
} from '../controllers/plantillaFormato.controller.js';
import { PERMISSIONS } from '../config/permissions.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { uploadPlantillaFile } from '../middleware/upload.middleware.js';

const router = Router();

const canManage = authorize(...PERMISSIONS.plantillas.manage);

router.use(authenticate);

router.get('/', listPlantillas);
router.post('/', canManage, uploadPlantillaFile, createPlantilla);
router.delete('/:id', canManage, deletePlantilla);
router.get('/:id/file', downloadPlantilla);

export default router;
