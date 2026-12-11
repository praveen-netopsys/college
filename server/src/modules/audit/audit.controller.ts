import { NextFunction, Request, Response } from 'express';
import * as auditService from './audit.service';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await auditService.listAuditLogs(req.query as Record<string, string>);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
