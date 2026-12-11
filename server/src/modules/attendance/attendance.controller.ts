import { NextFunction, Request, Response } from 'express';
import * as attendanceService from './attendance.service';

export async function listSessions(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await attendanceService.listSessions({
      courseId: req.query.courseId as string | undefined,
      facultyId: req.query.facultyId as string | undefined,
      academicYearId: req.query.academicYearId as string | undefined,
    });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getRoster(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await attendanceService.getCourseRoster(String(req.params.courseId));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function mark(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await attendanceService.markAttendance(req.body, req.user!.id);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function myAttendance(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await attendanceService.getStudentAttendanceSummary(req.user!.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
