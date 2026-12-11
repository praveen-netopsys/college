import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { AppError } from '../../middleware/error.middleware';

function computeGrade(marks: number, maxMarks: number): string {
  const pct = maxMarks > 0 ? (marks / maxMarks) * 100 : 0;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B+';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  if (pct >= 40) return 'D';
  return 'F';
}

export async function listTemplates() {
  try {
    const resp = await fetch(`${env.OMR_ENGINE_URL}/api/omr/templates`, {
      headers: { 'x-internal-api-key': env.OMR_ENGINE_API_KEY },
    });
    if (!resp.ok) throw new Error('OMR engine unavailable');
    return await resp.json();
  } catch {
    return {
      templates: [
        {
          templateId: 'aissee_125_5col',
          name: '125-Question 5-Column OMR Sheet',
          totalQuestions: 125,
        },
      ],
    };
  }
}

export async function listScannerDevices() {
  try {
    const resp = await fetch(`${env.OMR_ENGINE_URL}/api/omr/scanner/devices`, {
      headers: { 'x-internal-api-key': env.OMR_ENGINE_API_KEY },
    });
    if (!resp.ok) throw new Error('OMR engine unavailable');
    return await resp.json();
  } catch {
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

export async function parseAnswerKeyWithEngine(file: Express.Multer.File) {
  const form = new FormData();
  const blob = new Blob([new Uint8Array(file.buffer)], { type: file.mimetype });
  form.append('file', blob, file.originalname);

  let resp: Response;
  try {
    resp = await fetch(`${env.OMR_ENGINE_URL}/api/omr/parse-key`, {
      method: 'POST',
      headers: { 'x-internal-api-key': env.OMR_ENGINE_API_KEY },
      body: form,
    });
  } catch {
    throw new AppError(
      503,
      `Python OMR Engine is not reachable at ${env.OMR_ENGINE_URL}. Start it with uvicorn app.main:app --port 8000.`
    );
  }

  if (!resp.ok) {
    const errText = await resp.text();
    throw new AppError(resp.status, `OMR Engine error: ${errText}`);
  }

  return resp.json();
}

export async function listAnswerKeys() {
  return prisma.omrAnswerKey.findMany({
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { evaluations: true } } },
  });
}

export async function createAnswerKey(
  data: {
    name: string;
    examScheduleId?: string;
    templateId?: string;
    totalQuestions?: number;
    correctMarks?: number;
    negativeMarks?: number;
    unattemptedMarks?: number;
    sets: Array<{ setCode: string; answers: Record<string, string>; bonusQuestions?: number[] }>;
  },
  userId: string
) {
  return prisma.omrAnswerKey.create({
    data: {
      name: data.name,
      examScheduleId: data.examScheduleId || null,
      templateId: data.templateId ?? 'aissee_125_5col',
      totalQuestions: data.totalQuestions ?? 125,
      correctMarks: data.correctMarks ?? 4.0,
      negativeMarks: data.negativeMarks ?? 1.0,
      unattemptedMarks: data.unattemptedMarks ?? 0.0,
      setsJson: data.sets as unknown as Prisma.InputJsonValue,
      createdById: userId,
    },
  });
}

async function resolveAnswerKey(examScheduleId?: string, answerKeyId?: string) {
  if (answerKeyId) {
    const key = await prisma.omrAnswerKey.findUnique({ where: { id: answerKeyId } });
    if (key) return key;
  }
  if (examScheduleId) {
    const linked = await prisma.omrAnswerKey.findFirst({
      where: { examScheduleId },
      orderBy: { createdAt: 'desc' },
    });
    if (linked) return linked;
  }
  const latest = await prisma.omrAnswerKey.findFirst({ orderBy: { createdAt: 'desc' } });
  if (!latest) {
    throw new AppError(
      404,
      'No multi-set Answer Key found for this exam. Create or upload an Answer Key first.'
    );
  }
  return latest;
}

async function persistEvaluationWithStudentAndMarks(
  result: {
    rollNumber: string;
    examCentreCode: string;
    bookletCode: string;
    detectedSet: string;
    totalQuestions: number;
    correctCount: number;
    wrongCount: number;
    unattemptedCount: number;
    ambiguousCount: number;
    bonusCount: number;
    totalScore: number;
    maxScore: number;
    percentage: number;
    overallConfidence: number;
    alignmentMethod: string;
    questions: unknown;
    annotatedImageBase64: string;
  },
  keyId: string,
  examScheduleId: string | null,
  enteredById: string
) {
  // Recognize student by bubbled roll number (exact or cleaned digits match)
  const cleanRoll = result.rollNumber.replace(/\?/g, '').trim();
  const student = cleanRoll
    ? await prisma.student.findFirst({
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
    const schedule = await prisma.examSchedule.findUnique({ where: { id: examScheduleId } });
    if (schedule) {
      const scaledMarks =
        result.maxScore > 0
          ? Math.round(((result.totalScore / result.maxScore) * schedule.maxMarks) * 100) / 100
          : 0;
      const grade = computeGrade(scaledMarks, schedule.maxMarks);

      await prisma.examMark.upsert({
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

  return prisma.omrEvaluation.create({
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
      questionsJson: result.questions as Prisma.InputJsonValue,
      annotatedImageBase64: result.annotatedImageBase64,
    },
    include: { answerKey: { select: { name: true } } },
  });
}

export async function evaluateOmrSheet(
  file: Express.Multer.File,
  enteredById: string,
  options: { examScheduleId?: string; answerKeyId?: string; overrideSetCode?: string }
) {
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

  let resp: Response;
  try {
    resp = await fetch(`${env.OMR_ENGINE_URL}/api/omr/evaluate`, {
      method: 'POST',
      headers: { 'x-internal-api-key': env.OMR_ENGINE_API_KEY },
      body: form,
    });
  } catch {
    throw new AppError(
      503,
      `Python OMR Engine is not reachable at ${env.OMR_ENGINE_URL}. Start it with uvicorn app.main:app --port 8000.`
    );
  }

  if (!resp.ok) {
    const errText = await resp.text();
    throw new AppError(resp.status, `OMR Engine evaluation error: ${errText}`);
  }

  const result = (await resp.json()) as Parameters<typeof persistEvaluationWithStudentAndMarks>[0];
  return persistEvaluationWithStudentAndMarks(
    result,
    key.id,
    options.examScheduleId ?? key.examScheduleId ?? null,
    enteredById
  );
}

export async function scanFromHardwareAndEvaluate(
  enteredById: string,
  options: { deviceId?: string; examScheduleId?: string; answerKeyId?: string }
) {
  const key = await resolveAnswerKey(options.examScheduleId, options.answerKeyId);

  const form = new FormData();
  if (options.deviceId) form.append('deviceId', options.deviceId);
  form.append('templateId', key.templateId);
  form.append('answerSetsJson', JSON.stringify(key.setsJson));
  form.append('correctMarks', String(key.correctMarks));
  form.append('negativeMarks', String(key.negativeMarks));
  form.append('unattemptedMarks', String(key.unattemptedMarks));

  let resp: Response;
  try {
    resp = await fetch(`${env.OMR_ENGINE_URL}/api/omr/scanner/acquire-and-evaluate`, {
      method: 'POST',
      headers: { 'x-internal-api-key': env.OMR_ENGINE_API_KEY },
      body: form,
    });
  } catch {
    throw new AppError(
      503,
      `Python OMR Engine is not reachable at ${env.OMR_ENGINE_URL}. Start it with uvicorn app.main:app --port 8000.`
    );
  }

  if (!resp.ok) {
    const errText = await resp.text();
    throw new AppError(resp.status, errText);
  }

  const result = (await resp.json()) as Parameters<typeof persistEvaluationWithStudentAndMarks>[0];
  return persistEvaluationWithStudentAndMarks(
    result,
    key.id,
    options.examScheduleId ?? key.examScheduleId ?? null,
    enteredById
  );
}

export async function listEvaluations(answerKeyId?: string) {
  return prisma.omrEvaluation.findMany({
    where: answerKeyId ? { answerKeyId } : undefined,
    orderBy: { createdAt: 'desc' },
    include: { answerKey: { select: { name: true } } },
  });
}

export async function deleteAnswerKey(id: string) {
  await prisma.omrAnswerKey.delete({ where: { id } });
  return { deleted: true };
}

export async function deleteEvaluation(id: string) {
  await prisma.omrEvaluation.delete({ where: { id } });
  return { deleted: true };
}
