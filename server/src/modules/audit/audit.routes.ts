import { Router } from 'express';
import { Role } from '@prisma/client';
import * as controller from './audit.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';

const router = Router();
router.use(authenticate, authorize(Role.ADMIN));

router.get('/', controller.list);

export default router;
