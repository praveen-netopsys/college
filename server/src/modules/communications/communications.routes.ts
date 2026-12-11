import { Router } from 'express';
import { Role } from '@prisma/client';
import { z } from 'zod';
import * as controller from './communications.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validate.middleware';

const router = Router();
router.use(authenticate);

const announcementSchema = z.object({
  title: z.string().min(3),
  content: z.string().min(5),
  category: z.enum(['GENERAL', 'ACADEMIC', 'EXAM', 'FEES', 'EVENT']).default('GENERAL'),
  targetRole: z.enum(['SUPER_ADMIN', 'ADMIN', 'FINANCE_OFFICER', 'FACULTY', 'STUDENT']).nullable().optional(),
  departmentId: z.string().nullable().optional(),
  isPinned: z.boolean().optional(),
});

router.get('/', controller.list);
router.post('/', authorize(Role.ADMIN, Role.FINANCE_OFFICER, Role.FACULTY), validate(announcementSchema), controller.create);
router.patch('/:id', authorize(Role.ADMIN, Role.FINANCE_OFFICER, Role.FACULTY), controller.update);
router.delete('/:id', authorize(Role.ADMIN), controller.remove);

export default router;
