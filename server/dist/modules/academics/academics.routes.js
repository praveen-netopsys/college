"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_1 = require("@prisma/client");
const zod_1 = require("zod");
const controller = __importStar(require("./academics.controller"));
const auth_middleware_1 = require("../../middleware/auth.middleware");
const rbac_middleware_1 = require("../../middleware/rbac.middleware");
const validate_middleware_1 = require("../../middleware/validate.middleware");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authenticate);
const academicYearSchema = zod_1.z.object({
    name: zod_1.z.string().min(4),
    startDate: zod_1.z.string(),
    endDate: zod_1.z.string(),
    isCurrent: zod_1.z.boolean().optional(),
});
const departmentSchema = zod_1.z.object({
    code: zod_1.z.string().min(2).max(12),
    name: zod_1.z.string().min(3),
    hodName: zod_1.z.string().optional(),
});
const programSchema = zod_1.z.object({
    code: zod_1.z.string().min(2),
    name: zod_1.z.string().min(3),
    degreeType: zod_1.z.enum(['UG', 'PG']),
    durationYears: zod_1.z.coerce.number().int().min(1).max(6),
    totalSemesters: zod_1.z.coerce.number().int().min(1).max(12),
    departmentId: zod_1.z.string().min(1),
});
const courseSchema = zod_1.z.object({
    code: zod_1.z.string().min(2),
    title: zod_1.z.string().min(3),
    credits: zod_1.z.coerce.number().int().min(1).max(10),
    semesterNumber: zod_1.z.coerce.number().int().min(1).max(12),
    programId: zod_1.z.string().min(1),
    departmentId: zod_1.z.string().min(1),
    facultyId: zod_1.z.string().optional(),
});
router.get('/academic-years', controller.getAcademicYears);
router.post('/academic-years', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN), (0, validate_middleware_1.validate)(academicYearSchema), controller.createAcademicYear);
router.get('/departments', controller.getDepartments);
router.post('/departments', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN), (0, validate_middleware_1.validate)(departmentSchema), controller.createDepartment);
router.patch('/departments/:id', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN), controller.updateDepartment);
router.delete('/departments/:id', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN), controller.deleteDepartment);
router.get('/programs', controller.getPrograms);
router.post('/programs', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN), (0, validate_middleware_1.validate)(programSchema), controller.createProgram);
router.patch('/programs/:id', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN), controller.updateProgram);
router.delete('/programs/:id', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN), controller.deleteProgram);
router.get('/courses', controller.getCourses);
router.post('/courses', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN), (0, validate_middleware_1.validate)(courseSchema), controller.createCourse);
router.patch('/courses/:id', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN), controller.updateCourse);
router.delete('/courses/:id', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN), controller.deleteCourse);
router.patch('/courses/:id/assign-faculty', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN), controller.assignFaculty);
exports.default = router;
//# sourceMappingURL=academics.routes.js.map