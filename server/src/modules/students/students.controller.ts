import { NextFunction, Request, Response } from 'express';
import * as studentsService from './students.service';
import { generateExcelBuffer } from '../../utils/export';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await studentsService.listStudents(req.query as Record<string, string>);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getOne(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await studentsService.getStudentById(String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await studentsService.createStudent(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await studentsService.updateStudent(String(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await studentsService.deleteStudent(String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function exportExcel(req: Request, res: Response, next: NextFunction) {
  try {
    const { items } = await studentsService.listStudents({
      ...(req.query as Record<string, string>),
      limit: '100',
    });
    const rows = items.map((s) => ({
      rollNumber: s.rollNumber,
      admissionNumber: s.admissionNumber,
      fullName: s.user.fullName,
      email: s.user.email,
      department: s.department.code,
      program: s.program.code,
      semester: s.currentSemester,
      section: s.section,
      batch: s.batch,
      status: s.status,
    }));

    const buffer = await generateExcelBuffer(
      'Students',
      [
        { header: 'Roll Number', key: 'rollNumber', width: 16 },
        { header: 'Admission No', key: 'admissionNumber', width: 18 },
        { header: 'Full Name', key: 'fullName', width: 24 },
        { header: 'Email', key: 'email', width: 28 },
        { header: 'Department', key: 'department', width: 14 },
        { header: 'Program', key: 'program', width: 16 },
        { header: 'Semester', key: 'semester', width: 12 },
        { header: 'Section', key: 'section', width: 10 },
        { header: 'Batch', key: 'batch', width: 14 },
        { header: 'Status', key: 'status', width: 12 },
      ],
      rows
    );

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename="students-directory.xlsx"');
    res.send(buffer);
  } catch (err) {
    next(err);
  }
}
