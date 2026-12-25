import { NextFunction, Request, Response } from 'express';
import * as omrService from './omr.service';
import { AppError } from '../../middleware/error.middleware';
import { generateExcelBuffer } from '../../utils/export';

export async function getTemplates(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await omrService.listTemplates();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getScannerDevices(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await omrService.listScannerDevices();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function parseKey(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.file) throw new AppError(400, 'Answer key file is required');
    const templateId = req.body.templateId ? String(req.body.templateId) : 'vizag_sainik_200_5col';
    const data = await omrService.parseAnswerKeyWithEngine(req.file, templateId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listKeys(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await omrService.listAnswerKeys();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createKey(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await omrService.createAnswerKey(req.body, req.user!.id);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function evaluate(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.file) throw new AppError(400, 'OMR sheet image or PDF is required');
    const data = await omrService.evaluateOmrSheet(req.file, req.user!.id, {
      examScheduleId: req.body.examScheduleId ? String(req.body.examScheduleId) : undefined,
      answerKeyId: req.body.answerKeyId ? String(req.body.answerKeyId) : undefined,
      overrideSetCode: req.body.overrideSetCode ? String(req.body.overrideSetCode) : undefined,
    });
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function scanHardware(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await omrService.scanFromHardwareAndEvaluate(req.user!.id, {
      deviceId: req.body.deviceId ? String(req.body.deviceId) : undefined,
      examScheduleId: req.body.examScheduleId ? String(req.body.examScheduleId) : undefined,
      answerKeyId: req.body.answerKeyId ? String(req.body.answerKeyId) : undefined,
    });
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listEvaluations(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await omrService.listEvaluations(req.query.answerKeyId as string | undefined);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function removeKey(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await omrService.deleteAnswerKey(String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function removeEvaluation(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await omrService.deleteEvaluation(String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function verifyEvaluation(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await omrService.verifyAndSyncEvaluation(
      String(req.params.id),
      req.body,
      req.user!.id
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function exportEvaluations(req: Request, res: Response, next: NextFunction) {
  try {
    const items = await omrService.listEvaluations(req.query.answerKeyId as string | undefined);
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

    const buffer = await generateExcelBuffer(
      'OMR Results',
      [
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
      ],
      rows
    );

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename="omr-evaluations.xlsx"');
    res.send(buffer);
  } catch (err) {
    next(err);
  }
}
