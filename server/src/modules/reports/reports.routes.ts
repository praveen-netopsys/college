import { Router } from 'express';
import { Role } from '@prisma/client';
import * as controller from './reports.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';

const router = Router();
router.use(authenticate, authorize(Role.ADMIN, Role.FINANCE_OFFICER, Role.FACULTY));

router.get('/overview', controller.getOverview);
router.get('/fees/export', authorize(Role.ADMIN, Role.FINANCE_OFFICER), controller.exportFeeReport);

export default router;
