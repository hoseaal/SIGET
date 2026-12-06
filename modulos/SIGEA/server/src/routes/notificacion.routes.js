import { Router } from 'express';
import {
  listNotifications,
  markAllNotificationsRead,
  markAuditNotificationsRead,
  markNotificationRead,
} from '../controllers/notificacion.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/', listNotifications);
router.patch('/read-all', markAllNotificationsRead);
router.patch('/audit/:auditId/read', markAuditNotificationsRead);
router.patch('/:id/read', markNotificationRead);

export default router;
