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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_1 = require("@prisma/client");
const multer_1 = __importDefault(require("multer"));
const zod_1 = require("zod");
const controller = __importStar(require("./omr.controller"));
const auth_middleware_1 = require("../../middleware/auth.middleware");
const rbac_middleware_1 = require("../../middleware/rbac.middleware");
const validate_middleware_1 = require("../../middleware/validate.middleware");
const router = (0, express_1.Router)();
const upload = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: { fileSize: 25 * 1024 * 1024 },
});
router.use(auth_middleware_1.authenticate, (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN, client_1.Role.FACULTY));
const createKeySchema = zod_1.z.object({
    name: zod_1.z.string().min(3),
    examScheduleId: zod_1.z.string().optional(),
    templateId: zod_1.z.string().default('vizag_sainik_200_5col'),
    totalQuestions: zod_1.z.coerce.number().int().positive().default(200),
    correctMarks: zod_1.z.coerce.number().nonnegative().default(1),
    negativeMarks: zod_1.z.coerce.number().nonnegative().default(0),
    unattemptedMarks: zod_1.z.coerce.number().default(0),
    sets: zod_1.z
        .array(zod_1.z.object({
        setCode: zod_1.z.string().min(1),
        answers: zod_1.z.record(zod_1.z.string()),
        bonusQuestions: zod_1.z.array(zod_1.z.number().int()).optional(),
    }))
        .min(1),
});
router.get('/templates', controller.getTemplates);
router.get('/scanner/devices', controller.getScannerDevices);
router.post('/scanner/scan', controller.scanHardware);
router.post('/parse-key', upload.single('file'), controller.parseKey);
router.get('/keys', controller.listKeys);
router.post('/keys', (0, validate_middleware_1.validate)(createKeySchema), controller.createKey);
router.delete('/keys/:id', controller.removeKey);
router.post('/evaluate', upload.single('file'), controller.evaluate);
router.get('/evaluations', controller.listEvaluations);
router.patch('/evaluations/:id/verify', controller.verifyEvaluation);
router.delete('/evaluations/:id', controller.removeEvaluation);
router.get('/evaluations/export', controller.exportEvaluations);
exports.default = router;
//# sourceMappingURL=omr.routes.js.map