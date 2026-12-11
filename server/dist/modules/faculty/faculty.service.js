"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.listFaculty = listFaculty;
exports.getFacultyById = getFacultyById;
exports.createFaculty = createFaculty;
exports.updateFaculty = updateFaculty;
exports.deleteFaculty = deleteFaculty;
const bcrypt_1 = __importDefault(require("bcrypt"));
const client_1 = require("@prisma/client");
const prisma_1 = require("../../config/prisma");
const error_middleware_1 = require("../../middleware/error.middleware");
const pagination_1 = require("../../utils/pagination");
async function listFaculty(query) {
    const { page, limit, skip, search } = (0, pagination_1.getPagination)(query);
    const where = {
        ...(query.departmentId ? { departmentId: query.departmentId } : {}),
        ...(query.status ? { status: query.status } : {}),
        ...(search
            ? {
                OR: [
                    { employeeId: { contains: search, mode: 'insensitive' } },
                    { designation: { contains: search, mode: 'insensitive' } },
                    { user: { fullName: { contains: search, mode: 'insensitive' } } },
                    { user: { email: { contains: search, mode: 'insensitive' } } },
                ],
            }
            : {}),
    };
    const [items, total] = await Promise.all([
        prisma_1.prisma.faculty.findMany({
            where,
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: {
                user: { select: { id: true, email: true, fullName: true, phone: true, isActive: true } },
                department: { select: { id: true, code: true, name: true } },
                courses: { select: { id: true, code: true, title: true } },
            },
        }),
        prisma_1.prisma.faculty.count({ where }),
    ]);
    return (0, pagination_1.paginatedResponse)(items, total, page, limit);
}
async function getFacultyById(id) {
    const faculty = await prisma_1.prisma.faculty.findUnique({
        where: { id },
        include: {
            user: { select: { id: true, email: true, fullName: true, phone: true, isActive: true } },
            department: true,
            courses: { include: { program: true, schedules: true } },
        },
    });
    if (!faculty)
        throw new error_middleware_1.AppError(404, 'Faculty member not found');
    return faculty;
}
async function createFaculty(input) {
    const passwordHash = await bcrypt_1.default.hash(input.password, 10);
    return prisma_1.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
            data: {
                email: input.email.toLowerCase(),
                passwordHash,
                fullName: input.fullName,
                phone: input.phone,
                role: client_1.Role.FACULTY,
            },
        });
        return tx.faculty.create({
            data: {
                userId: user.id,
                employeeId: input.employeeId,
                departmentId: input.departmentId,
                designation: input.designation,
                qualification: input.qualification,
                specialization: input.specialization,
                salary: input.salary,
            },
            include: {
                user: { select: { id: true, email: true, fullName: true, phone: true } },
                department: true,
            },
        });
    });
}
async function updateFaculty(id, input) {
    const existing = await prisma_1.prisma.faculty.findUnique({ where: { id } });
    if (!existing)
        throw new error_middleware_1.AppError(404, 'Faculty member not found');
    const { fullName, phone, ...facultyFields } = input;
    return prisma_1.prisma.$transaction(async (tx) => {
        if (fullName || phone !== undefined) {
            await tx.user.update({
                where: { id: existing.userId },
                data: {
                    ...(fullName ? { fullName: String(fullName) } : {}),
                    ...(phone !== undefined ? { phone: phone ? String(phone) : null } : {}),
                },
            });
        }
        return tx.faculty.update({
            where: { id },
            data: facultyFields,
            include: {
                user: { select: { id: true, email: true, fullName: true, phone: true } },
                department: true,
            },
        });
    });
}
async function deleteFaculty(id) {
    const existing = await prisma_1.prisma.faculty.findUnique({ where: { id } });
    if (!existing)
        throw new error_middleware_1.AppError(404, 'Faculty member not found');
    await prisma_1.prisma.user.delete({ where: { id: existing.userId } });
    return { deleted: true };
}
//# sourceMappingURL=faculty.service.js.map