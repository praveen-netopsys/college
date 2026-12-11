import { Router } from 'express';
import { Role } from '@prisma/client';
import { z } from 'zod';
import * as controller from './academics.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validate.middleware';

const router = Router();
router.use(authenticate);

const academicYearSchema = z.object({
  name: z.string().min(4),
  startDate: z.string(),
  endDate: z.string(),
  isCurrent: z.boolean().optional(),
});

const departmentSchema = z.object({
  code: z.string().min(2).max(12),
  name: z.string().min(3),
  hodName: z.string().optional(),
});

const programSchema = z.object({
  code: z.string().min(2),
  name: z.string().min(3),
  degreeType: z.enum(['UG', 'PG']),
  durationYears: z.coerce.number().int().min(1).max(6),
  totalSemesters: z.coerce.number().int().min(1).max(12),
  departmentId: z.string().min(1),
});

const courseSchema = z.object({
  code: z.string().min(2),
  title: z.string().min(3),
  credits: z.coerce.number().int().min(1).max(10),
  semesterNumber: z.coerce.number().int().min(1).max(12),
  programId: z.string().min(1),
  departmentId: z.string().min(1),
  facultyId: z.string().optional(),
});

router.get('/academic-years', controller.getAcademicYears);
router.post('/academic-years', authorize(Role.ADMIN), validate(academicYearSchema), controller.createAcademicYear);

router.get('/departments', controller.getDepartments);
router.post('/departments', authorize(Role.ADMIN), validate(departmentSchema), controller.createDepartment);
router.patch('/departments/:id', authorize(Role.ADMIN), controller.updateDepartment);
router.delete('/departments/:id', authorize(Role.ADMIN), controller.deleteDepartment);

router.get('/programs', controller.getPrograms);
router.post('/programs', authorize(Role.ADMIN), validate(programSchema), controller.createProgram);
router.patch('/programs/:id', authorize(Role.ADMIN), controller.updateProgram);
router.delete('/programs/:id', authorize(Role.ADMIN), controller.deleteProgram);

router.get('/courses', controller.getCourses);
router.post('/courses', authorize(Role.ADMIN), validate(courseSchema), controller.createCourse);
router.patch('/courses/:id', authorize(Role.ADMIN), controller.updateCourse);
router.delete('/courses/:id', authorize(Role.ADMIN), controller.deleteCourse);
router.patch('/courses/:id/assign-faculty', authorize(Role.ADMIN), controller.assignFaculty);

export default router;
