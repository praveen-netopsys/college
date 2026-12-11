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
const controller = __importStar(require("./attendance.controller"));
const auth_middleware_1 = require("../../middleware/auth.middleware");
const rbac_middleware_1 = require("../../middleware/rbac.middleware");
const validate_middleware_1 = require("../../middleware/validate.middleware");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authenticate);
const markSchema = zod_1.z.object({
    courseId: zod_1.z.string().min(1),
    academicYearId: zod_1.z.string().min(1),
    date: zod_1.z.string(),
    topic: zod_1.z.string().optional(),
    records: zod_1.z
        .array(zod_1.z.object({
        studentId: zod_1.z.string().min(1),
        status: zod_1.z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']),
        remarks: zod_1.z.string().optional(),
    }))
        .min(1),
});
router.get('/sessions', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN, client_1.Role.FACULTY), controller.listSessions);
router.get('/roster/:courseId', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN, client_1.Role.FACULTY), controller.getRoster);
router.post('/mark', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN, client_1.Role.FACULTY), (0, validate_middleware_1.validate)(markSchema), controller.mark);
router.get('/my-summary', (0, rbac_middleware_1.authorize)(client_1.Role.STUDENT), controller.myAttendance);
exports.default = router;
//# sourceMappingURL=attendance.routes.js.map