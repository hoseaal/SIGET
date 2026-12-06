import { Router } from 'express';
import {
  changeUserPassword,
  createUser,
  deleteUser,
  listUserOptions,
  listUsers,
  updateUser,
} from '../controllers/user.controller.js';
import { PERMISSIONS } from '../config/permissions.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';

const router = Router();

const canManage = authorize(...PERMISSIONS.users.create);

router.use(authenticate);

router.get('/options', listUserOptions);
router.get('/', authorize(...PERMISSIONS.users.view), listUsers);
router.post('/', canManage, createUser);
router.put('/:id', canManage, updateUser);
router.put('/:id/password', canManage, changeUserPassword);
router.delete('/:id', authorize(...PERMISSIONS.users.delete), deleteUser);

export default router;
