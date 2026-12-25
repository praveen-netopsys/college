import { NextFunction, Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { invalidateDashboardCache } from '../modules/dashboard/dashboard.service';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function inferEntity(path: string): string {
  const parts = path.split('/').filter(Boolean);
  // e.g. /api/v1/students/... -> students
  const idx = parts.indexOf('v1');
  if (idx >= 0 && parts[idx + 1]) {
    return parts[idx + 1];
  }
  return parts[0] ?? 'unknown';
}

export function auditLogger(req: Request, res: Response, next: NextFunction): void {
  if (!MUTATING_METHODS.has(req.method)) {
    next();
    return;
  }

  res.on('finish', () => {
    if (res.statusCode < 400) {
      invalidateDashboardCache();
    }
    // Skip logging failed auth probes or healthchecks if needed, but log all API mutations
    const entity = inferEntity(req.originalUrl.split('?')[0]);
    const actionMap: Record<string, string> = {
      POST: 'CREATE',
      PUT: 'UPDATE',
      PATCH: 'UPDATE',
      DELETE: 'DELETE',
    };
    const action = req.originalUrl.includes('/auth/login')
      ? 'LOGIN'
      : req.originalUrl.includes('/auth/logout')
      ? 'LOGOUT'
      : actionMap[req.method] ?? req.method;

    const sanitizedBody = req.body && typeof req.body === 'object' ? { ...req.body } : undefined;
    if (sanitizedBody && 'password' in sanitizedBody) {
      sanitizedBody.password = '[REDACTED]';
    }

    void prisma.auditLog
      .create({
        data: {
          userId: req.user?.id ?? null,
          userEmail: req.user?.email ?? (sanitizedBody?.email as string | undefined) ?? null,
          userRole: req.user?.role ?? null,
          action,
          entity,
          entityId: typeof req.params?.id === 'string' ? req.params.id : null,
          method: req.method,
          path: req.originalUrl,
          statusCode: res.statusCode,
          ipAddress: req.ip ?? null,
          details: sanitizedBody ?? undefined,
        },
      })
      .catch((err) => {
        console.error('Audit log write failed:', err);
      });
  });

  next();
}
