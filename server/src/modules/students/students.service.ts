import bcrypt from 'bcrypt';
import { Prisma, Role } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../middleware/error.middleware';
import { getPagination, paginatedResponse } from '../../utils/pagination';

export async function listStudents(query: {
  page?: string;
  limit?: string;
  search?: string;
  departmentId?: string;
  programId?: string;
  status?: string;
  academicYearId?: string;
}) {
  const { page, limit, skip, search } = getPagination(query);

  const where: Prisma.StudentWhereInput = {
    ...(query.departmentId ? { departmentId: query.departmentId } : {}),
    ...(query.programId ? { programId: query.programId } : {}),
    ...(query.academicYearId ? { academicYearId: query.academicYearId } : {}),
    ...(query.status ? { status: query.status as Prisma.EnumStudentStatusFilter['equals'] } : {}),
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
    prisma.student.findMany({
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
    prisma.student.count({ where }),
  ]);

  return paginatedResponse(items, total, page, limit);
}

export async function getStudentById(id: string) {
  const student = await prisma.student.findUnique({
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
  if (!student) throw new AppError(404, 'Student not found');
  return student;
}

export async function createStudent(input: {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  rollNumber: string;
  admissionNumber: string;
  programId: string;
  departmentId: string;
  academicYearId: string;
  currentSemester: number;
  section: string;
  batch: string;
  gender?: string;
  guardianName?: string;
  guardianPhone?: string;
  address?: string;
}) {
  const passwordHash = await bcrypt.hash(input.password, 10);

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: input.email.toLowerCase(),
        passwordHash,
        fullName: input.fullName,
        phone: input.phone,
        role: Role.STUDENT,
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

export async function updateStudent(
  id: string,
  input: Record<string, unknown>
) {
  const existing = await prisma.student.findUnique({ where: { id } });
  if (!existing) throw new AppError(404, 'Student not found');

  const { fullName, phone, ...studentFields } = input;

  return prisma.$transaction(async (tx) => {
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
      data: studentFields as Prisma.StudentUpdateInput,
      include: {
        user: { select: { id: true, email: true, fullName: true, phone: true } },
        department: true,
        program: true,
      },
    });
  });
}

export async function deleteStudent(id: string) {
  const existing = await prisma.student.findUnique({ where: { id } });
  if (!existing) throw new AppError(404, 'Student not found');

  await prisma.user.delete({ where: { id: existing.userId } });
  return { deleted: true };
}
