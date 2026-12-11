"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listAnnouncements = listAnnouncements;
exports.createAnnouncement = createAnnouncement;
exports.updateAnnouncement = updateAnnouncement;
exports.deleteAnnouncement = deleteAnnouncement;
const client_1 = require("@prisma/client");
const prisma_1 = require("../../config/prisma");
async function listAnnouncements(filters) {
    return prisma_1.prisma.announcement.findMany({
        where: {
            ...(filters.category ? { category: filters.category } : {}),
            ...(filters.role && filters.role !== client_1.Role.SUPER_ADMIN && filters.role !== client_1.Role.ADMIN
                ? { OR: [{ targetRole: null }, { targetRole: filters.role }] }
                : {}),
        },
        orderBy: [{ isPinned: 'desc' }, { publishedAt: 'desc' }],
        include: {
            department: { select: { code: true, name: true } },
            publishedBy: { select: { fullName: true, role: true } },
        },
    });
}
async function createAnnouncement(data, publishedById) {
    return prisma_1.prisma.announcement.create({
        data: {
            title: data.title,
            content: data.content,
            category: data.category,
            targetRole: data.targetRole ?? null,
            departmentId: data.departmentId ?? null,
            isPinned: Boolean(data.isPinned),
            publishedById,
        },
        include: {
            department: { select: { code: true, name: true } },
            publishedBy: { select: { fullName: true, role: true } },
        },
    });
}
async function updateAnnouncement(id, data) {
    return prisma_1.prisma.announcement.update({
        where: { id },
        data,
        include: {
            department: { select: { code: true, name: true } },
            publishedBy: { select: { fullName: true, role: true } },
        },
    });
}
async function deleteAnnouncement(id) {
    await prisma_1.prisma.announcement.delete({ where: { id } });
    return { deleted: true };
}
//# sourceMappingURL=communications.service.js.map