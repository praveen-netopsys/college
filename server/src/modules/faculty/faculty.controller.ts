import { NextFunction, Request, Response } from 'express';
import * as facultyService from './faculty.service';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await facultyService.listFaculty(req.query as Record<string, string>);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getOne(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await facultyService.getFacultyById(String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await facultyService.createFaculty(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await facultyService.updateFaculty(String(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await facultyService.deleteFaculty(String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
