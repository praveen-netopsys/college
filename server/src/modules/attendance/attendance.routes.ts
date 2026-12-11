import { Router } from 'express';
import { Role } from '@prisma/client';
import { z } from 'zod';
import * as controller from './attendance.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validate.middleware';

const router = Router();
router.use(authenticate);

const markSchema = z.object({
  courseId: z.string().min(1),
  academicYearId: z.string().min(1),
  date: z.string(),
  topic: z.string().optional(),
  records: z
    .array(
      z.object({
        studentId: z.string().min(1),
        status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']),
        remarks: z.string().optional(),
      })
    )
    .min(1),
});

router.get('/sessions', authorize(Role.ADMIN, Role.FACULTY), controller.listSessions);
router.get('/roster/:courseId', authorize(Role.ADMIN, Role.FACULTY), controller.getRoster);
router.post('/mark', authorize(Role.ADMIN, Role.FACULTY), validate(markSchema), controller.mark);
router.get('/my-summary', authorize(Role.STUDENT), controller.myAttendance);

export default router;
