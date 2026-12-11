import { Router } from 'express';
import { Role } from '@prisma/client';
import { z } from 'zod';
import * as controller from './exams.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validate.middleware';

const router = Router();
router.use(authenticate);

const createExamSchema = z.object({
  name: z.string().min(3),
  examType: z.enum(['INTERNAL', 'MID_TERM', 'END_SEM', 'PRACTICAL']),
  academicYearId: z.string().min(1),
  semesterNumber: z.coerce.number().int().min(1).max(12),
  startDate: z.string(),
  endDate: z.string(),
});

const scheduleSchema = z.object({
  examId: z.string().min(1),
  courseId: z.string().min(1),
  examDate: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  room: z.string().min(1),
  maxMarks: z.coerce.number().int().positive().default(100),
  passingMarks: z.coerce.number().int().positive().default(40),
});

const marksSchema = z.object({
  entries: z
    .array(
      z.object({
        studentId: z.string().min(1),
        marksObtained: z.coerce.number().min(0),
        isAbsent: z.boolean().default(false),
        remarks: z.string().optional(),
      })
    )
    .min(1),
});

router.get('/', controller.list);
router.post('/', authorize(Role.ADMIN), validate(createExamSchema), controller.create);
router.patch('/:id', authorize(Role.ADMIN), controller.update);
router.delete('/:id', authorize(Role.ADMIN), controller.remove);
router.post('/schedules', authorize(Role.ADMIN), validate(scheduleSchema), controller.createSchedule);
router.delete('/schedules/:scheduleId', authorize(Role.ADMIN), controller.removeSchedule);
router.get('/schedules/:scheduleId/marks', authorize(Role.ADMIN, Role.FACULTY), controller.getMarks);
router.post('/schedules/:scheduleId/marks', authorize(Role.ADMIN, Role.FACULTY), validate(marksSchema), controller.saveMarks);
router.get('/my-results', authorize(Role.STUDENT), controller.myResults);

export default router;
