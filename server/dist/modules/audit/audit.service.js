"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listAuditLogs = listAuditLogs;
const prisma_1 = require("../../config/prisma");
const pagination_1 = require("../../utils/pagination");
async function listAuditLogs(query) {
    const { page, limit, skip, search } = (0, pagination_1.getPagination)(query);
    const where = {
        ...(query.entity ? { entity: query.entity } : {}),
        ...(query.action ? { action: query.action } : {}),
        ...(search
            ? {
                OR: [
                    { userEmail: { contains: search, mode: 'insensitive' } },
                    { entity: { contains: search, mode: 'insensitive' } },
                    { path: { contains: search, mode: 'insensitive' } },
                ],
            }
            : {}),
    };
    const [items, total] = await Promise.all([
        prisma_1.prisma.auditLog.findMany({
            where,
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: {
                user: { select: { fullName: true, email: true, role: true } },
            },
        }),
        prisma_1.prisma.auditLog.count({ where }),
    ]);
    return (0, pagination_1.paginatedResponse)(items, total, page, limit);
}
//# sourceMappingURL=audit.service.js.map