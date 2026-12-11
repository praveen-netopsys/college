import { NextFunction, Request, Response } from 'express';
import * as academicsService from './academics.service';

export async function getAcademicYears(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await academicsService.listAcademicYears();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createAcademicYear(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await academicsService.createAcademicYear(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getDepartments(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await academicsService.listDepartments();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createDepartment(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await academicsService.createDepartment(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getPrograms(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await academicsService.listPrograms(req.query.departmentId as string | undefined);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createProgram(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await academicsService.createProgram(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getCourses(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await academicsService.listCourses({
      departmentId: req.query.departmentId as string | undefined,
      programId: req.query.programId as string | undefined,
      facultyId: req.query.facultyId as string | undefined,
    });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createCourse(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await academicsService.createCourse(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function assignFaculty(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await academicsService.assignCourseFaculty(
      String(req.params.id),
      req.body.facultyId ?? null
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateDepartment(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await academicsService.updateDepartment(String(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function deleteDepartment(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await academicsService.deleteDepartment(String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateProgram(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await academicsService.updateProgram(String(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function deleteProgram(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await academicsService.deleteProgram(String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateCourse(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await academicsService.updateCourse(String(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function deleteCourse(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await academicsService.deleteCourse(String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
