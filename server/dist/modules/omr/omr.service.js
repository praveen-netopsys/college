"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listTemplates = listTemplates;
exports.listScannerDevices = listScannerDevices;
exports.parseAnswerKeyWithEngine = parseAnswerKeyWithEngine;
exports.listAnswerKeys = listAnswerKeys;
exports.createAnswerKey = createAnswerKey;
exports.evaluateOmrSheet = evaluateOmrSheet;
exports.scanFromHardwareAndEvaluate = scanFromHardwareAndEvaluate;
exports.listEvaluations = listEvaluations;
exports.deleteAnswerKey = deleteAnswerKey;
exports.deleteEvaluation = deleteEvaluation;
exports.verifyAndSyncEvaluation = verifyAndSyncEvaluation;
const prisma_1 = require("../../config/prisma");
const env_1 = require("../../config/env");
const error_middleware_1 = require("../../middleware/error.middleware");
function computeGrade(marks, maxMarks) {
    const pct = maxMarks > 0 ? (marks / maxMarks) * 100 : 0;
    if (pct >= 90)
        return 'A+';
    if (pct >= 80)
        return 'A';
    if (pct >= 70)
        return 'B+';
    if (pct >= 60)
        return 'B';
    if (pct >= 50)
        return 'C';
    if (pct >= 40)
        return 'D';
    return 'F';
}
async function listTemplates() {
    try {
        const resp = await fetch(`${env_1.env.OMR_ENGINE_URL}/api/omr/templates`, {
            headers: { 'x-internal-api-key': env_1.env.OMR_ENGINE_API_KEY },
        });
        if (!resp.ok)
            throw new Error('OMR engine unavailable');
        return await resp.json();
    }
    catch {
        return {
            templates: [
                {
                    templateId: 'vizag_sainik_200_5col',
                    name: 'Vizag Sainik Academy — 200-Question 5-Column Sheet',
                    totalQuestions: 200,
                },
                {
                    templateId: 'aissee_125_5col',
                    name: '125-Question 5-Column OMR Sheet',
                    totalQuestions: 125,
                },
            ],
        };
    }
}
async function listScannerDevices() {
    try {
        const resp = await fetch(`${env_1.env.OMR_ENGINE_URL}/api/omr/scanner/devices`, {
            headers: { 'x-internal-api-key': env_1.env.OMR_ENGINE_API_KEY },
        });
        if (!resp.ok)
            throw new Error('OMR engine unavailable');
        return await resp.json();
    }
    catch {
        return {
            devices: [
                {
                    id: 'hot-folder',
                    name: 'Scanner Hot-Folder (Start OMR Engine on port 8000 for WIA hardware)',
                    type: 'OFFLINE',
                },
            ],
        };
    }
}
async function parseAnswerKeyWithEngine(file, templateId = 'vizag_sainik_200_5col') {
    const form = new FormData();
    const blob = new Blob([new Uint8Array(file.buffer)], { type: file.mimetype });
    form.append('file', blob, file.originalname);
    form.append('templateId', templateId);
    let resp;
    try {
        resp = await fetch(`${env_1.env.OMR_ENGINE_URL}/api/omr/parse-key`, {
            method: 'POST',
            headers: { 'x-internal-api-key': env_1.env.OMR_ENGINE_API_KEY },
            body: form,
        });
    }
    catch {
        throw new error_middleware_1.AppError(503, `Python OMR Engine is not reachable at ${env_1.env.OMR_ENGINE_URL}. Start it with uvicorn app.main:app --port 8000.`);
    }
    if (!resp.ok) {
        const errText = await resp.text();
        throw new error_middleware_1.AppError(resp.status, `OMR Engine error: ${errText}`);
    }
    return resp.json();
}
async function listAnswerKeys() {
    return prisma_1.prisma.omrAnswerKey.findMany({
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { evaluations: true } } },
    });
}
async function createAnswerKey(data, userId) {
    return prisma_1.prisma.omrAnswerKey.create({
        data: {
            name: data.name,
            examScheduleId: data.examScheduleId || null,
            templateId: data.templateId ?? 'vizag_sainik_200_5col',
            totalQuestions: data.totalQuestions ?? 200,
            correctMarks: data.correctMarks ?? 1.0,
            negativeMarks: data.negativeMarks ?? 0.0,
            unattemptedMarks: data.unattemptedMarks ?? 0.0,
            setsJson: data.sets,
            createdById: userId,
        },
    });
}
async function resolveAnswerKey(examScheduleId, answerKeyId) {
    if (answerKeyId) {
        const key = await prisma_1.prisma.omrAnswerKey.findUnique({ where: { id: answerKeyId } });
        if (key)
            return key;
    }
    if (examScheduleId) {
        const linked = await prisma_1.prisma.omrAnswerKey.findFirst({
            where: { examScheduleId },
            orderBy: { createdAt: 'desc' },
        });
        if (linked)
            return linked;
    }
    const latest = await prisma_1.prisma.omrAnswerKey.findFirst({ orderBy: { createdAt: 'desc' } });
    if (!latest) {
        throw new error_middleware_1.AppError(404, 'No multi-set Answer Key found for this exam. Create or upload an Answer Key first.');
    }
    return latest;
}
async function persistEvaluationWithStudentAndMarks(result, keyId, examScheduleId, enteredById) {
    // Recognize student by bubbled roll number (exact or cleaned digits match)
    const cleanRoll = result.rollNumber.replace(/\?/g, '').trim();
    const student = cleanRoll
        ? await prisma_1.prisma.student.findFirst({
            where: {
                OR: [
                    { rollNumber: { equals: result.rollNumber, mode: 'insensitive' } },
                    { rollNumber: { contains: cleanRoll.slice(-4), mode: 'insensitive' } },
                ],
            },
            include: { user: { select: { fullName: true } } },
        })
        : null;
    let marksSynced = false;
    if (student && examScheduleId) {
        const schedule = await prisma_1.prisma.examSchedule.findUnique({ where: { id: examScheduleId } });
        if (schedule) {
            const scaledMarks = result.maxScore > 0
                ? Math.round(((result.totalScore / result.maxScore) * schedule.maxMarks) * 100) / 100
                : 0;
            const grade = computeGrade(scaledMarks, schedule.maxMarks);
            await prisma_1.prisma.examMark.upsert({
                where: {
                    examScheduleId_studentId: { examScheduleId, studentId: student.id },
                },
                update: {
                    marksObtained: Math.max(0, scaledMarks),
                    isAbsent: false,
                    grade,
                    remarks: `Auto-graded via OMR (Set ${result.detectedSet})`,
                    enteredById,
                },
                create: {
                    examScheduleId,
                    studentId: student.id,
                    marksObtained: Math.max(0, scaledMarks),
                    isAbsent: false,
                    grade,
                    remarks: `Auto-graded via OMR (Set ${result.detectedSet})`,
                    enteredById,
                },
            });
            marksSynced = true;
        }
    }
    return prisma_1.prisma.omrEvaluation.create({
        data: {
            answerKeyId: keyId,
            examScheduleId,
            studentId: student?.id ?? null,
            studentName: student?.user.fullName ?? null,
            rollNumber: result.rollNumber,
            examCentreCode: result.examCentreCode,
            bookletCode: result.bookletCode,
            detectedSet: result.detectedSet,
            totalQuestions: result.totalQuestions,
            correctCount: result.correctCount,
            wrongCount: result.wrongCount,
            unattemptedCount: result.unattemptedCount,
            ambiguousCount: result.ambiguousCount,
            bonusCount: result.bonusCount,
            totalScore: result.totalScore,
            maxScore: result.maxScore,
            percentage: result.percentage,
            overallConfidence: result.overallConfidence,
            alignmentMethod: result.alignmentMethod,
            marksSynced,
            questionsJson: result.questions,
            annotatedImageBase64: result.annotatedImageBase64,
        },
        include: { answerKey: { select: { name: true } } },
    });
}
async function evaluateOmrSheet(file, enteredById, options) {
    const key = await resolveAnswerKey(options.examScheduleId, options.answerKeyId);
    const form = new FormData();
    const blob = new Blob([new Uint8Array(file.buffer)], { type: file.mimetype });
    form.append('file', blob, file.originalname);
    form.append('templateId', key.templateId);
    form.append('answerSetsJson', JSON.stringify(key.setsJson));
    form.append('correctMarks', String(key.correctMarks));
    form.append('negativeMarks', String(key.negativeMarks));
    form.append('unattemptedMarks', String(key.unattemptedMarks));
    if (options.overrideSetCode) {
        form.append('overrideSetCode', options.overrideSetCode);
    }
    let resp;
    try {
        resp = await fetch(`${env_1.env.OMR_ENGINE_URL}/api/omr/evaluate`, {
            method: 'POST',
            headers: { 'x-internal-api-key': env_1.env.OMR_ENGINE_API_KEY },
            body: form,
        });
    }
    catch {
        throw new error_middleware_1.AppError(503, `Python OMR Engine is not reachable at ${env_1.env.OMR_ENGINE_URL}. Start it with uvicorn app.main:app --port 8000.`);
    }
    if (!resp.ok) {
        const errText = await resp.text();
        throw new error_middleware_1.AppError(resp.status, `OMR Engine evaluation error: ${errText}`);
    }
    const result = (await resp.json());
    return persistEvaluationWithStudentAndMarks(result, key.id, options.examScheduleId ?? key.examScheduleId ?? null, enteredById);
}
async function scanFromHardwareAndEvaluate(enteredById, options) {
    const key = await resolveAnswerKey(options.examScheduleId, options.answerKeyId);
    const form = new FormData();
    if (options.deviceId)
        form.append('deviceId', options.deviceId);
    form.append('templateId', key.templateId);
    form.append('answerSetsJson', JSON.stringify(key.setsJson));
    form.append('correctMarks', String(key.correctMarks));
    form.append('negativeMarks', String(key.negativeMarks));
    form.append('unattemptedMarks', String(key.unattemptedMarks));
    let resp;
    try {
        resp = await fetch(`${env_1.env.OMR_ENGINE_URL}/api/omr/scanner/acquire-and-evaluate`, {
            method: 'POST',
            headers: { 'x-internal-api-key': env_1.env.OMR_ENGINE_API_KEY },
            body: form,
        });
    }
    catch {
        throw new error_middleware_1.AppError(503, `Python OMR Engine is not reachable at ${env_1.env.OMR_ENGINE_URL}. Start it with uvicorn app.main:app --port 8000.`);
    }
    if (!resp.ok) {
        const errText = await resp.text();
        throw new error_middleware_1.AppError(resp.status, errText);
    }
    const result = (await resp.json());
    return persistEvaluationWithStudentAndMarks(result, key.id, options.examScheduleId ?? key.examScheduleId ?? null, enteredById);
}
async function listEvaluations(answerKeyId) {
    return prisma_1.prisma.omrEvaluation.findMany({
        where: answerKeyId ? { answerKeyId } : undefined,
        orderBy: { createdAt: 'desc' },
        include: { answerKey: { select: { name: true } } },
    });
}
async function deleteAnswerKey(id) {
    await prisma_1.prisma.omrAnswerKey.delete({ where: { id } });
    return { deleted: true };
}
async function deleteEvaluation(id) {
    await prisma_1.prisma.omrEvaluation.delete({ where: { id } });
    return { deleted: true };
}
async function verifyAndSyncEvaluation(id, payload, enteredById) {
    const evaluation = await prisma_1.prisma.omrEvaluation.findUnique({
        where: { id },
        include: { answerKey: true },
    });
    if (!evaluation)
        throw new error_middleware_1.AppError(404, 'Evaluation not found');
    const questions = evaluation.questionsJson ?? [];
    const correctMarks = Number(evaluation.answerKey.correctMarks);
    const negativeMarks = Number(evaluation.answerKey.negativeMarks);
    const unattemptedMarks = Number(evaluation.answerKey.unattemptedMarks);
    if (payload.overrides?.length) {
        const overrideMap = new Map(payload.overrides.map((o) => [o.questionNo, o.selectedOption]));
        for (const q of questions) {
            if (!overrideMap.has(q.questionNo))
                continue;
            const newOpt = overrideMap.get(q.questionNo) ?? null;
            q.selectedOption = newOpt;
            if (!newOpt) {
                q.status = 'UNATTEMPTED';
                q.marksAwarded = unattemptedMarks;
            }
            else if (q.correctOption && newOpt.toUpperCase() === q.correctOption.toUpperCase()) {
                q.status = 'CORRECT';
                q.marksAwarded = correctMarks;
            }
            else {
                q.status = 'WRONG';
                q.marksAwarded = -negativeMarks;
            }
            q.confidence = 1;
        }
    }
    let correctCount = 0;
    let wrongCount = 0;
    let unattemptedCount = 0;
    let ambiguousCount = 0;
    let totalScore = 0;
    for (const q of questions) {
        totalScore += Number(q.marksAwarded);
        if (q.status === 'CORRECT' || q.status === 'BONUS')
            correctCount++;
        else if (q.status === 'WRONG')
            wrongCount++;
        else if (q.status === 'AMBIGUOUS')
            ambiguousCount++;
        else
            unattemptedCount++;
    }
    const maxScore = Number(evaluation.maxScore);
    const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 10000) / 100 : 0;
    let student = payload.studentId
        ? await prisma_1.prisma.student.findUnique({
            where: { id: payload.studentId },
            include: { user: { select: { fullName: true } } },
        })
        : null;
    const rollToLookup = payload.rollNumber ?? evaluation.rollNumber;
    if (!student && rollToLookup) {
        const clean = rollToLookup.replace(/\?/g, '').trim();
        if (clean) {
            student = await prisma_1.prisma.student.findFirst({
                where: {
                    OR: [
                        { rollNumber: { equals: rollToLookup, mode: 'insensitive' } },
                        { rollNumber: { contains: clean.slice(-4), mode: 'insensitive' } },
                    ],
                },
                include: { user: { select: { fullName: true } } },
            });
        }
    }
    let marksSynced = evaluation.marksSynced;
    const scheduleId = evaluation.examScheduleId ?? evaluation.answerKey.examScheduleId;
    if (student && scheduleId) {
        const schedule = await prisma_1.prisma.examSchedule.findUnique({ where: { id: scheduleId } });
        if (schedule) {
            const scaled = maxScore > 0 ? Math.round((totalScore / maxScore) * schedule.maxMarks * 100) / 100 : 0;
            const grade = computeGrade(scaled, schedule.maxMarks);
            await prisma_1.prisma.examMark.upsert({
                where: { examScheduleId_studentId: { examScheduleId: scheduleId, studentId: student.id } },
                update: {
                    marksObtained: Math.max(0, scaled),
                    isAbsent: false,
                    grade,
                    remarks: `Verified OMR (Set ${evaluation.detectedSet})`,
                    enteredById,
                },
                create: {
                    examScheduleId: scheduleId,
                    studentId: student.id,
                    marksObtained: Math.max(0, scaled),
                    isAbsent: false,
                    grade,
                    remarks: `Verified OMR (Set ${evaluation.detectedSet})`,
                    enteredById,
                },
            });
            marksSynced = true;
        }
    }
    return prisma_1.prisma.omrEvaluation.update({
        where: { id },
        data: {
            rollNumber: rollToLookup,
            studentId: student?.id ?? evaluation.studentId,
            studentName: student?.user.fullName ?? evaluation.studentName,
            correctCount,
            wrongCount,
            unattemptedCount,
            ambiguousCount,
            totalScore,
            percentage,
            marksSynced,
            questionsJson: questions,
        },
        include: { answerKey: { select: { name: true } } },
    });
}
//# sourceMappingURL=omr.service.js.map