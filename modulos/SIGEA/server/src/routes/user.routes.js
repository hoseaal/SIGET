import { Router } from 'express';
import {
  changeUserPassword,
  createUser,
  deleteUser,
  listUsers,
  updateUser,
} from '../controllers/user.controller.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { UserRol } from '@prisma/client';

const router = Router();

const canManage = authorize(UserRol.DIRECTOR, UserRol.JEFE_DIVISION_GENERAL);

router.use(authenticate);

router.get('/', authorize(UserRol.DIRECTOR, UserRol.JEFE_DIVISION_GENERAL, UserRol.SUPERVISOR), listUsers);
router.post('/', canManage, createUser);
router.put('/:id', canManage, updateUser);
router.put('/:id/password', canManage, changeUserPassword);
router.delete('/:id', authorize(UserRol.DIRECTOR), deleteUser);

export default router;
