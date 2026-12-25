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
exports.getTemplates = getTemplates;
exports.getScannerDevices = getScannerDevices;
exports.parseKey = parseKey;
exports.listKeys = listKeys;
exports.createKey = createKey;
exports.evaluate = evaluate;
exports.scanHardware = scanHardware;
exports.listEvaluations = listEvaluations;
exports.removeKey = removeKey;
exports.removeEvaluation = removeEvaluation;
exports.verifyEvaluation = verifyEvaluation;
exports.exportEvaluations = exportEvaluations;
const omrService = __importStar(require("./omr.service"));
const error_middleware_1 = require("../../middleware/error.middleware");
const export_1 = require("../../utils/export");
async function getTemplates(_req, res, next) {
    try {
        const data = await omrService.listTemplates();
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function getScannerDevices(_req, res, next) {
    try {
        const data = await omrService.listScannerDevices();
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function parseKey(req, res, next) {
    try {
        if (!req.file)
            throw new error_middleware_1.AppError(400, 'Answer key file is required');
        const templateId = req.body.templateId ? String(req.body.templateId) : 'vizag_sainik_200_5col';
        const data = await omrService.parseAnswerKeyWithEngine(req.file, templateId);
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function listKeys(_req, res, next) {
    try {
        const data = await omrService.listAnswerKeys();
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function createKey(req, res, next) {
    try {
        const data = await omrService.createAnswerKey(req.body, req.user.id);
        res.status(201).json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function evaluate(req, res, next) {
    try {
        if (!req.file)
            throw new error_middleware_1.AppError(400, 'OMR sheet image or PDF is required');
        const data = await omrService.evaluateOmrSheet(req.file, req.user.id, {
            examScheduleId: req.body.examScheduleId ? String(req.body.examScheduleId) : undefined,
            answerKeyId: req.body.answerKeyId ? String(req.body.answerKeyId) : undefined,
            overrideSetCode: req.body.overrideSetCode ? String(req.body.overrideSetCode) : undefined,
        });
        res.status(201).json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function scanHardware(req, res, next) {
    try {
        const data = await omrService.scanFromHardwareAndEvaluate(req.user.id, {
            deviceId: req.body.deviceId ? String(req.body.deviceId) : undefined,
            examScheduleId: req.body.examScheduleId ? String(req.body.examScheduleId) : undefined,
            answerKeyId: req.body.answerKeyId ? String(req.body.answerKeyId) : undefined,
        });
        res.status(201).json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function listEvaluations(req, res, next) {
    try {
        const data = await omrService.listEvaluations(req.query.answerKeyId);
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function removeKey(req, res, next) {
    try {
        const data = await omrService.deleteAnswerKey(String(req.params.id));
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function removeEvaluation(req, res, next) {
    try {
        const data = await omrService.deleteEvaluation(String(req.params.id));
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function verifyEvaluation(req, res, next) {
    try {
        const data = await omrService.verifyAndSyncEvaluation(String(req.params.id), req.body, req.user.id);
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function exportEvaluations(req, res, next) {
    try {
        const items = await omrService.listEvaluations(req.query.answerKeyId);
        const rows = items.map((e) => ({
            studentName: e.studentName ?? 'Unmatched',
            rollNumber: e.rollNumber,
            centreCode: e.examCentreCode ?? '',
            bookletCode: e.bookletCode ?? '',
            setCode: e.detectedSet,
            correct: e.correctCount,
            wrong: e.wrongCount,
            unattempted: e.unattemptedCount,
            score: Number(e.totalScore),
            maxScore: Number(e.maxScore),
            percentage: Number(e.percentage),
            marksSynced: e.marksSynced ? 'Yes' : 'No',
        }));
        const buffer = await (0, export_1.generateExcelBuffer)('OMR Results', [
            { header: 'Student Name', key: 'studentName', width: 22 },
            { header: 'Roll Number', key: 'rollNumber', width: 16 },
            { header: 'Centre Code', key: 'centreCode', width: 14 },
            { header: 'Booklet Code', key: 'bookletCode', width: 14 },
            { header: 'Set', key: 'setCode', width: 8 },
            { header: 'Correct', key: 'correct', width: 10 },
            { header: 'Wrong', key: 'wrong', width: 10 },
            { header: 'Unattempted', key: 'unattempted', width: 12 },
            { header: 'Score', key: 'score', width: 10 },
            { header: 'Max Score', key: 'maxScore', width: 12 },
            { header: 'Percentage', key: 'percentage', width: 12 },
            { header: 'Synced to Marks', key: 'marksSynced', width: 14 },
        ], rows);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename="omr-evaluations.xlsx"');
        res.send(buffer);
    }
    catch (err) {
        next(err);
    }
}
//# sourceMappingURL=omr.controller.js.map