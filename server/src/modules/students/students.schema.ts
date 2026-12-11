import { z } from 'zod';

export const createStudentSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).default('Student@123'),
  fullName: z.string().min(2),
  phone: z.string().optional(),
  rollNumber: z.string().min(2),
  admissionNumber: z.string().min(2),
  programId: z.string().min(1),
  departmentId: z.string().min(1),
  academicYearId: z.string().min(1),
  currentSemester: z.coerce.number().int().min(1).max(10).default(1),
  section: z.string().default('A'),
  batch: z.string().min(2),
  gender: z.string().optional(),
  guardianName: z.string().optional(),
  guardianPhone: z.string().optional(),
  address: z.string().optional(),
});

export const updateStudentSchema = createStudentSchema
  .omit({ email: true, password: true })
  .partial()
  .extend({
    fullName: z.string().min(2).optional(),
    phone: z.string().optional(),
    status: z.enum(['ACTIVE', 'SUSPENDED', 'GRADUATED', 'DROPPED']).optional(),
  });
