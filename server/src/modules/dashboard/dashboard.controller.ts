import { NextFunction, Request, Response } from 'express';
import * as dashboardService from './dashboard.service';
import { Role } from '@prisma/client';

export async function getDashboard(req: Request, res: Response, next: NextFunction) {
  try {
    const academicYearId = req.query.academicYearId as string | undefined;
    const role = req.user!.role;

    if (role === Role.FACULTY) {
      const data = await dashboardService.getFacultyDashboard(req.user!.id);
      res.json({ success: true, data });
      return;
    }

    if (role === Role.STUDENT) {
      const data = await dashboardService.getStudentDashboard(req.user!.id);
      res.json({ success: true, data });
      return;
    }

    const data = await dashboardService.getAdminDashboard(academicYearId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
