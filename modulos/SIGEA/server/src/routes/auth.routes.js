import { Router } from 'express';
import { UserRol } from '@prisma/client';
import { changePassword, currentUser, login, register, updateProfile } from '../controllers/auth.controller.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';

const canUpdateOwnProfile = authorize(
  UserRol.DIRECTOR,
  UserRol.JEFE_DIVISION_GENERAL,
  UserRol.SUPERVISOR,
);

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticate, currentUser);
router.put('/profile', authenticate, canUpdateOwnProfile, updateProfile);
router.put('/password', authenticate, changePassword);

export default router;
