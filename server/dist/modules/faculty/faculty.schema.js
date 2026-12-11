"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateFacultySchema = exports.createFacultySchema = void 0;
const zod_1 = require("zod");
exports.createFacultySchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(6).default('Faculty@123'),
    fullName: zod_1.z.string().min(2),
    phone: zod_1.z.string().optional(),
    employeeId: zod_1.z.string().min(2),
    departmentId: zod_1.z.string().min(1),
    designation: zod_1.z.string().min(2),
    qualification: zod_1.z.string().min(2),
    specialization: zod_1.z.string().optional(),
    salary: zod_1.z.coerce.number().positive(),
});
exports.updateFacultySchema = exports.createFacultySchema
    .omit({ email: true, password: true })
    .partial()
    .extend({
    fullName: zod_1.z.string().min(2).optional(),
    phone: zod_1.z.string().optional(),
    status: zod_1.z.enum(['ACTIVE', 'ON_LEAVE', 'RESIGNED']).optional(),
});
//# sourceMappingURL=faculty.schema.js.map