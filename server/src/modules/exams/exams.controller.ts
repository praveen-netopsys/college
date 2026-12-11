import { NextFunction, Request, Response } from 'express';
import * as examsService from './exams.service';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await examsService.listExams(req.query.academicYearId as string | undefined);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await examsService.createExam(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createSchedule(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await examsService.createExamSchedule(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getMarks(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await examsService.getScheduleMarks(String(req.params.scheduleId));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function saveMarks(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await examsService.saveMarks(
      String(req.params.scheduleId),
      req.body.entries,
      req.user!.id
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function myResults(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await examsService.getMyExamResults(req.user!.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await examsService.updateExam(String(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await examsService.deleteExam(String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function removeSchedule(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await examsService.deleteExamSchedule(String(req.params.scheduleId));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
