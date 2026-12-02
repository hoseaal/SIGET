import { Router } from 'express';
import { changePassword, currentUser, login, register } from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticate, currentUser);
router.put('/password', authenticate, changePassword);

export default router;
