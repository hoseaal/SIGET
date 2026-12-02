import { Router } from 'express';
import { UserRol } from '@prisma/client';
import {
  answerDetail,
  createSolicitud,
  listSolicitudes,
  ratifyDetail,
} from '../controllers/solicitud.controller.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';

const router = Router();

const canCreate = authorize(
  UserRol.DIRECTOR,
  UserRol.JEFE_DIVISION_GENERAL,
  UserRol.SUPERVISOR,
  UserRol.ABOGADO,
  UserRol.ANALISTA_ADMINISTRATIVO,
);

const canAnswer = authorize(
  UserRol.DIRECTOR,
  UserRol.JEFE_DIVISION_GENERAL,
  UserRol.SUPERVISOR,
  UserRol.ABOGADO,
  UserRol.ANALISTA_ADMINISTRATIVO,
  UserRol.AUDITOR,
  UserRol.ASISTENTE_ADMINISTRATIVO,
);

const canRatify = authorize(
  UserRol.DIRECTOR,
  UserRol.JEFE_DIVISION_GENERAL,
  UserRol.SUPERVISOR,
  UserRol.ABOGADO,
);

router.use(authenticate);

router.post('/', canCreate, createSolicitud);
router.get('/', listSolicitudes);
router.put('/detalles/:id/responder', canAnswer, answerDetail);
router.post('/detalles/:id/ratificar', canRatify, ratifyDetail);

export default router;
