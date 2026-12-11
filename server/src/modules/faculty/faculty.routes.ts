import { Router } from 'express';
import { Role } from '@prisma/client';
import * as controller from './faculty.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validate.middleware';
import { createFacultySchema, updateFacultySchema } from './faculty.schema';

const router = Router();
router.use(authenticate);

router.get('/', authorize(Role.ADMIN, Role.FINANCE_OFFICER, Role.FACULTY), controller.list);
router.get('/:id', authorize(Role.ADMIN, Role.FACULTY), controller.getOne);
router.post('/', authorize(Role.ADMIN), validate(createFacultySchema), controller.create);
router.patch('/:id', authorize(Role.ADMIN), validate(updateFacultySchema), controller.update);
router.delete('/:id', authorize(Role.ADMIN), controller.remove);

export default router;
