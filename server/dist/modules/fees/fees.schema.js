"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.collectPaymentSchema = exports.createFeeStructureSchema = void 0;
const zod_1 = require("zod");
exports.createFeeStructureSchema = zod_1.z.object({
    name: zod_1.z.string().min(3),
    programId: zod_1.z.string().min(1),
    academicYearId: zod_1.z.string().min(1),
    semesterNumber: zod_1.z.coerce.number().int().min(1).max(12),
    tuitionFee: zod_1.z.coerce.number().nonnegative(),
    labFee: zod_1.z.coerce.number().nonnegative().default(0),
    libraryFee: zod_1.z.coerce.number().nonnegative().default(0),
    examFee: zod_1.z.coerce.number().nonnegative().default(0),
    otherFee: zod_1.z.coerce.number().nonnegative().default(0),
    dueDate: zod_1.z.string(),
});
exports.collectPaymentSchema = zod_1.z.object({
    ledgerId: zod_1.z.string().min(1),
    amount: zod_1.z.coerce.number().positive('Payment amount must be greater than 0'),
    paymentMode: zod_1.z.enum(['UPI', 'CARD', 'NET_BANKING', 'CASH', 'CHEQUE', 'DD']),
    referenceNo: zod_1.z.string().optional(),
    remarks: zod_1.z.string().optional(),
});
//# sourceMappingURL=fees.schema.js.map