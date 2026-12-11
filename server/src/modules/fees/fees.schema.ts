import { z } from 'zod';

export const createFeeStructureSchema = z.object({
  name: z.string().min(3),
  programId: z.string().min(1),
  academicYearId: z.string().min(1),
  semesterNumber: z.coerce.number().int().min(1).max(12),
  tuitionFee: z.coerce.number().nonnegative(),
  labFee: z.coerce.number().nonnegative().default(0),
  libraryFee: z.coerce.number().nonnegative().default(0),
  examFee: z.coerce.number().nonnegative().default(0),
  otherFee: z.coerce.number().nonnegative().default(0),
  dueDate: z.string(),
});

export const collectPaymentSchema = z.object({
  ledgerId: z.string().min(1),
  amount: z.coerce.number().positive('Payment amount must be greater than 0'),
  paymentMode: z.enum(['UPI', 'CARD', 'NET_BANKING', 'CASH', 'CHEQUE', 'DD']),
  referenceNo: z.string().optional(),
  remarks: z.string().optional(),
});
