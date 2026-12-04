import { Router } from 'express';
import {
  answerDetail,
  createSolicitud,
  listSolicitudes,
  ratifyDetail,
} from '../controllers/solicitud.controller.js';
import { PERMISSIONS } from '../config/permissions.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';

const router = Router();

const canCreate = authorize(...PERMISSIONS.solicitudes.create);
const canAnswer = authorize(...PERMISSIONS.solicitudes.answer);
const canRatify = authorize(...PERMISSIONS.solicitudes.ratify);

router.use(authenticate);

router.post('/', canCreate, createSolicitud);
router.get('/', listSolicitudes);
router.put('/detalles/:id/responder', canAnswer, answerDetail);
router.post('/detalles/:id/ratificar', canRatify, ratifyDetail);

export default router;
