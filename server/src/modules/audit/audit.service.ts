import { prisma } from '../../config/prisma';
import { getPagination, paginatedResponse } from '../../utils/pagination';

export async function listAuditLogs(query: {
  page?: string;
  limit?: string;
  search?: string;
  entity?: string;
  action?: string;
}) {
  const { page, limit, skip, search } = getPagination(query);

  const where = {
    ...(query.entity ? { entity: query.entity } : {}),
    ...(query.action ? { action: query.action } : {}),
    ...(search
      ? {
          OR: [
            { userEmail: { contains: search, mode: 'insensitive' as const } },
            { entity: { contains: search, mode: 'insensitive' as const } },
            { path: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { fullName: true, email: true, role: true } },
      },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return paginatedResponse(items, total, page, limit);
}
