"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.listUsers = listUsers;
exports.createUser = createUser;
exports.toggleUserStatus = toggleUserStatus;
exports.updateUserRole = updateUserRole;
exports.updateUser = updateUser;
exports.deleteUser = deleteUser;
const bcrypt_1 = __importDefault(require("bcrypt"));
const prisma_1 = require("../../config/prisma");
const error_middleware_1 = require("../../middleware/error.middleware");
const pagination_1 = require("../../utils/pagination");
async function listUsers(query) {
    const { page, limit, skip, search } = (0, pagination_1.getPagination)(query);
    const where = {
        ...(query.role ? { role: query.role } : {}),
        ...(search
            ? {
                OR: [
                    { fullName: { contains: search, mode: 'insensitive' } },
                    { email: { contains: search, mode: 'insensitive' } },
                ],
            }
            : {}),
    };
    const [items, total] = await Promise.all([
        prisma_1.prisma.user.findMany({
            where,
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                email: true,
                fullName: true,
                phone: true,
                role: true,
                isActive: true,
                lastLoginAt: true,
                createdAt: true,
            },
        }),
        prisma_1.prisma.user.count({ where }),
    ]);
    return (0, pagination_1.paginatedResponse)(items, total, page, limit);
}
async function createUser(data) {
    const passwordHash = await bcrypt_1.default.hash(data.password, 10);
    return prisma_1.prisma.user.create({
        data: {
            email: data.email.toLowerCase(),
            passwordHash,
            fullName: data.fullName,
            phone: data.phone,
            role: data.role,
        },
        select: {
            id: true,
            email: true,
            fullName: true,
            phone: true,
            role: true,
            isActive: true,
            createdAt: true,
        },
    });
}
async function toggleUserStatus(id, isActive) {
    const user = await prisma_1.prisma.user.findUnique({ where: { id } });
    if (!user)
        throw new error_middleware_1.AppError(404, 'User not found');
    return prisma_1.prisma.user.update({
        where: { id },
        data: { isActive },
        select: { id: true, email: true, fullName: true, role: true, isActive: true },
    });
}
async function updateUserRole(id, role) {
    return prisma_1.prisma.user.update({
        where: { id },
        data: { role },
        select: { id: true, email: true, fullName: true, role: true, isActive: true },
    });
}
async function updateUser(id, data) {
    return prisma_1.prisma.user.update({
        where: { id },
        data,
        select: { id: true, email: true, fullName: true, phone: true, role: true, isActive: true },
    });
}
async function deleteUser(id) {
    await prisma_1.prisma.user.delete({ where: { id } });
    return { deleted: true };
}
//# sourceMappingURL=users.service.js.map