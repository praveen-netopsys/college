import { NextFunction, Request, Response } from 'express';
import * as reportsService from './reports.service';
import { generateExcelBuffer } from '../../utils/export';

export async function getOverview(req: Request, res: Response, next: NextFunction) {
  try {
    const academicYearId = req.query.academicYearId as string | undefined;
    const [feeByDepartment, attendanceByCourse, gradeDistribution] = await Promise.all([
      reportsService.getFeeCollectionReport(academicYearId),
      reportsService.getAttendanceReport(),
      reportsService.getExamPerformanceReport(),
    ]);
    res.json({
      success: true,
      data: { feeByDepartment, attendanceByCourse, gradeDistribution },
    });
  } catch (err) {
    next(err);
  }
}

export async function exportFeeReport(req: Request, res: Response, next: NextFunction) {
  try {
    const rows = await reportsService.getFeeCollectionReport(
      req.query.academicYearId as string | undefined
    );
    const buffer = await generateExcelBuffer(
      'Fee Collection Report',
      [
        { header: 'Department', key: 'department', width: 16 },
        { header: 'Students', key: 'studentCount', width: 12 },
        { header: 'Total Due', key: 'totalDue', width: 16 },
        { header: 'Total Paid', key: 'totalPaid', width: 16 },
        { header: 'Pending Balance', key: 'balance', width: 16 },
      ],
      rows
    );
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename="department-fee-report.xlsx"');
    res.send(buffer);
  } catch (err) {
    next(err);
  }
}
