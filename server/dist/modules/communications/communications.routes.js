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
const controller = __importStar(require("./communications.controller"));
const auth_middleware_1 = require("../../middleware/auth.middleware");
const rbac_middleware_1 = require("../../middleware/rbac.middleware");
const validate_middleware_1 = require("../../middleware/validate.middleware");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authenticate);
const announcementSchema = zod_1.z.object({
    title: zod_1.z.string().min(3),
    content: zod_1.z.string().min(5),
    category: zod_1.z.enum(['GENERAL', 'ACADEMIC', 'EXAM', 'FEES', 'EVENT']).default('GENERAL'),
    targetRole: zod_1.z.enum(['SUPER_ADMIN', 'ADMIN', 'FINANCE_OFFICER', 'FACULTY', 'STUDENT']).nullable().optional(),
    departmentId: zod_1.z.string().nullable().optional(),
    isPinned: zod_1.z.boolean().optional(),
});
router.get('/', controller.list);
router.post('/', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN, client_1.Role.FINANCE_OFFICER, client_1.Role.FACULTY), (0, validate_middleware_1.validate)(announcementSchema), controller.create);
router.patch('/:id', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN, client_1.Role.FINANCE_OFFICER, client_1.Role.FACULTY), controller.update);
router.delete('/:id', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN), controller.remove);
exports.default = router;
//# sourceMappingURL=communications.routes.js.map