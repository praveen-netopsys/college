"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateStudentSchema = exports.createStudentSchema = void 0;
const zod_1 = require("zod");
exports.createStudentSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(6).default('Student@123'),
    fullName: zod_1.z.string().min(2),
    phone: zod_1.z.string().optional(),
    rollNumber: zod_1.z.string().min(2),
    admissionNumber: zod_1.z.string().min(2),
    programId: zod_1.z.string().min(1),
    departmentId: zod_1.z.string().min(1),
    academicYearId: zod_1.z.string().min(1),
    currentSemester: zod_1.z.coerce.number().int().min(1).max(10).default(1),
    section: zod_1.z.string().default('A'),
    batch: zod_1.z.string().min(2),
    gender: zod_1.z.string().optional(),
    guardianName: zod_1.z.string().optional(),
    guardianPhone: zod_1.z.string().optional(),
    address: zod_1.z.string().optional(),
});
exports.updateStudentSchema = exports.createStudentSchema
    .omit({ email: true, password: true })
    .partial()
    .extend({
    fullName: zod_1.z.string().min(2).optional(),
    phone: zod_1.z.string().optional(),
    status: zod_1.z.enum(['ACTIVE', 'SUSPENDED', 'GRADUATED', 'DROPPED']).optional(),
});
//# sourceMappingURL=students.schema.js.map