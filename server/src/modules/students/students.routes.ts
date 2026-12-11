import { Router } from 'express';
import { Role } from '@prisma/client';
import * as controller from './students.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validate.middleware';
import { createStudentSchema, updateStudentSchema } from './students.schema';

const router = Router();
router.use(authenticate);

router.get('/', authorize(Role.ADMIN, Role.FINANCE_OFFICER, Role.FACULTY), controller.list);
router.get('/export', authorize(Role.ADMIN, Role.FINANCE_OFFICER), controller.exportExcel);
router.get('/:id', authorize(Role.ADMIN, Role.FINANCE_OFFICER, Role.FACULTY, Role.STUDENT), controller.getOne);
router.post('/', authorize(Role.ADMIN), validate(createStudentSchema), controller.create);
router.patch('/:id', authorize(Role.ADMIN), validate(updateStudentSchema), controller.update);
router.delete('/:id', authorize(Role.ADMIN), controller.remove);

export default router;
