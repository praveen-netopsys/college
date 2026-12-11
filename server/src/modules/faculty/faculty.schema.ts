import { z } from 'zod';

export const createFacultySchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).default('Faculty@123'),
  fullName: z.string().min(2),
  phone: z.string().optional(),
  employeeId: z.string().min(2),
  departmentId: z.string().min(1),
  designation: z.string().min(2),
  qualification: z.string().min(2),
  specialization: z.string().optional(),
  salary: z.coerce.number().positive(),
});

export const updateFacultySchema = createFacultySchema
  .omit({ email: true, password: true })
  .partial()
  .extend({
    fullName: z.string().min(2).optional(),
    phone: z.string().optional(),
    status: z.enum(['ACTIVE', 'ON_LEAVE', 'RESIGNED']).optional(),
  });
