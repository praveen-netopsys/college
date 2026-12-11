"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.listStudents = listStudents;
exports.getStudentById = getStudentById;
exports.createStudent = createStudent;
exports.updateStudent = updateStudent;
exports.deleteStudent = deleteStudent;
const bcrypt_1 = __importDefault(require("bcrypt"));
const client_1 = require("@prisma/client");
const prisma_1 = require("../../config/prisma");
const error_middleware_1 = require("../../middleware/error.middleware");
const pagination_1 = require("../../utils/pagination");
async function listStudents(query) {
    const { page, limit, skip, search } = (0, pagination_1.getPagination)(query);
    const where = {
        ...(query.departmentId ? { departmentId: query.departmentId } : {}),
        ...(query.programId ? { programId: query.programId } : {}),
        ...(query.academicYearId ? { academicYearId: query.academicYearId } : {}),
        ...(query.status ? { status: query.status } : {}),
        ...(search
            ? {
                OR: [
                    { rollNumber: { contains: search, mode: 'insensitive' } },
                    { admissionNumber: { contains: search, mode: 'insensitive' } },
                    { user: { fullName: { contains: search, mode: 'insensitive' } } },
                    { user: { email: { contains: search, mode: 'insensitive' } } },
                ],
            }
            : {}),
    };
    const [items, total] = await Promise.all([
        prisma_1.prisma.student.findMany({
            where,
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: {
                user: { select: { id: true, email: true, fullName: true, phone: true, isActive: true } },
                department: { select: { id: true, code: true, name: true } },
                program: { select: { id: true, code: true, name: true } },
                academicYear: { select: { id: true, name: true } },
            },
        }),
        prisma_1.prisma.student.count({ where }),
    ]);
    return (0, pagination_1.paginatedResponse)(items, total, page, limit);
}
async function getStudentById(id) {
    const student = await prisma_1.prisma.student.findUnique({
        where: { id },
        include: {
            user: { select: { id: true, email: true, fullName: true, phone: true, isActive: true } },
            department: true,
            program: true,
            academicYear: true,
            feeLedgers: { include: { feeStructure: true, transactions: true } },
            attendanceRecords: {
                take: 25,
                orderBy: { session: { date: 'desc' } },
                include: { session: { include: { course: true } } },
            },
            examMarks: {
                include: { examSchedule: { include: { exam: true, course: true } } },
            },
        },
    });
    if (!student)
        throw new error_middleware_1.AppError(404, 'Student not found');
    return student;
}
async function createStudent(input) {
    const passwordHash = await bcrypt_1.default.hash(input.password, 10);
    return prisma_1.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
            data: {
                email: input.email.toLowerCase(),
                passwordHash,
                fullName: input.fullName,
                phone: input.phone,
                role: client_1.Role.STUDENT,
            },
        });
        const student = await tx.student.create({
            data: {
                userId: user.id,
                rollNumber: input.rollNumber,
                admissionNumber: input.admissionNumber,
                programId: input.programId,
                departmentId: input.departmentId,
                academicYearId: input.academicYearId,
                currentSemester: input.currentSemester,
                section: input.section,
                batch: input.batch,
                gender: input.gender,
                guardianName: input.guardianName,
                guardianPhone: input.guardianPhone,
                address: input.address,
            },
            include: {
                user: { select: { id: true, email: true, fullName: true, phone: true } },
                department: true,
                program: true,
            },
        });
        // Auto-assign matching FeeStructure ledger if one exists
        const feeStructure = await tx.feeStructure.findFirst({
            where: {
                programId: input.programId,
                academicYearId: input.academicYearId,
                semesterNumber: input.currentSemester,
            },
        });
        if (feeStructure) {
            await tx.studentFeeLedger.create({
                data: {
                    studentId: student.id,
                    feeStructureId: feeStructure.id,
                    totalDue: feeStructure.totalAmount,
                    balance: feeStructure.totalAmount,
                    totalPaid: 0,
                    status: 'PENDING',
                },
            });
        }
        return student;
    });
}
async function updateStudent(id, input) {
    const existing = await prisma_1.prisma.student.findUnique({ where: { id } });
    if (!existing)
        throw new error_middleware_1.AppError(404, 'Student not found');
    const { fullName, phone, ...studentFields } = input;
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
        return tx.student.update({
            where: { id },
            data: studentFields,
            include: {
                user: { select: { id: true, email: true, fullName: true, phone: true } },
                department: true,
                program: true,
            },
        });
    });
}
async function deleteStudent(id) {
    const existing = await prisma_1.prisma.student.findUnique({ where: { id } });
    if (!existing)
        throw new error_middleware_1.AppError(404, 'Student not found');
    await prisma_1.prisma.user.delete({ where: { id: existing.userId } });
    return { deleted: true };
}
//# sourceMappingURL=students.service.js.map