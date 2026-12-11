import { NextFunction, Request, Response } from 'express';
import { AnnouncementCategory } from '@prisma/client';
import * as commService from './communications.service';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await commService.listAnnouncements({
      role: req.user?.role,
      category: req.query.category as AnnouncementCategory | undefined,
    });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await commService.createAnnouncement(req.body, req.user!.id);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await commService.updateAnnouncement(String(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await commService.deleteAnnouncement(String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
