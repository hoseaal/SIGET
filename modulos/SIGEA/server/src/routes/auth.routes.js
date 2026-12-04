import { Router } from 'express';
import { PERMISSIONS } from '../config/permissions.js';
import { changePassword, currentUser, login, register, updateProfile } from '../controllers/auth.controller.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';

const canUpdateOwnProfile = authorize(...PERMISSIONS.profile.updateName);

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticate, currentUser);
router.put('/profile', authenticate, canUpdateOwnProfile, updateProfile);
router.put('/password', authenticate, changePassword);

export default router;
