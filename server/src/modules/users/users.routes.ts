import { Router } from 'express';
import { Role } from '@prisma/client';
import { z } from 'zod';
import * as controller from './users.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validate.middleware';

const router = Router();
router.use(authenticate, authorize(Role.ADMIN));

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  fullName: z.string().min(2),
  phone: z.string().optional(),
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'FINANCE_OFFICER', 'FACULTY', 'STUDENT']),
});

router.get('/', controller.list);
router.post('/', validate(createUserSchema), controller.create);
router.patch('/:id', controller.update);
router.delete('/:id', controller.remove);
router.patch('/:id/status', controller.updateStatus);
router.patch('/:id/role', controller.updateRole);

export default router;
