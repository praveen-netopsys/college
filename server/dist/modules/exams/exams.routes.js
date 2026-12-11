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
const controller = __importStar(require("./exams.controller"));
const auth_middleware_1 = require("../../middleware/auth.middleware");
const rbac_middleware_1 = require("../../middleware/rbac.middleware");
const validate_middleware_1 = require("../../middleware/validate.middleware");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authenticate);
const createExamSchema = zod_1.z.object({
    name: zod_1.z.string().min(3),
    examType: zod_1.z.enum(['INTERNAL', 'MID_TERM', 'END_SEM', 'PRACTICAL']),
    academicYearId: zod_1.z.string().min(1),
    semesterNumber: zod_1.z.coerce.number().int().min(1).max(12),
    startDate: zod_1.z.string(),
    endDate: zod_1.z.string(),
});
const scheduleSchema = zod_1.z.object({
    examId: zod_1.z.string().min(1),
    courseId: zod_1.z.string().min(1),
    examDate: zod_1.z.string(),
    startTime: zod_1.z.string(),
    endTime: zod_1.z.string(),
    room: zod_1.z.string().min(1),
    maxMarks: zod_1.z.coerce.number().int().positive().default(100),
    passingMarks: zod_1.z.coerce.number().int().positive().default(40),
});
const marksSchema = zod_1.z.object({
    entries: zod_1.z
        .array(zod_1.z.object({
        studentId: zod_1.z.string().min(1),
        marksObtained: zod_1.z.coerce.number().min(0),
        isAbsent: zod_1.z.boolean().default(false),
        remarks: zod_1.z.string().optional(),
    }))
        .min(1),
});
router.get('/', controller.list);
router.post('/', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN), (0, validate_middleware_1.validate)(createExamSchema), controller.create);
router.patch('/:id', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN), controller.update);
router.delete('/:id', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN), controller.remove);
router.post('/schedules', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN), (0, validate_middleware_1.validate)(scheduleSchema), controller.createSchedule);
router.delete('/schedules/:scheduleId', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN), controller.removeSchedule);
router.get('/schedules/:scheduleId/marks', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN, client_1.Role.FACULTY), controller.getMarks);
router.post('/schedules/:scheduleId/marks', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN, client_1.Role.FACULTY), (0, validate_middleware_1.validate)(marksSchema), controller.saveMarks);
router.get('/my-results', (0, rbac_middleware_1.authorize)(client_1.Role.STUDENT), controller.myResults);
exports.default = router;
//# sourceMappingURL=exams.routes.js.map