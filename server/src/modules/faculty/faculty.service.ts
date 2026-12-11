import bcrypt from 'bcrypt';
import { Prisma, Role } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../middleware/error.middleware';
import { getPagination, paginatedResponse } from '../../utils/pagination';

export async function listFaculty(query: {
  page?: string;
  limit?: string;
  search?: string;
  departmentId?: string;
  status?: string;
}) {
  const { page, limit, skip, search } = getPagination(query);

  const where: Prisma.FacultyWhereInput = {
    ...(query.departmentId ? { departmentId: query.departmentId } : {}),
    ...(query.status ? { status: query.status as Prisma.EnumFacultyStatusFilter['equals'] } : {}),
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
    prisma.faculty.findMany({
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
    prisma.faculty.count({ where }),
  ]);

  return paginatedResponse(items, total, page, limit);
}

export async function getFacultyById(id: string) {
  const faculty = await prisma.faculty.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, email: true, fullName: true, phone: true, isActive: true } },
      department: true,
      courses: { include: { program: true, schedules: true } },
    },
  });
  if (!faculty) throw new AppError(404, 'Faculty member not found');
  return faculty;
}

export async function createFaculty(input: {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  employeeId: string;
  departmentId: string;
  designation: string;
  qualification: string;
  specialization?: string;
  salary: number;
}) {
  const passwordHash = await bcrypt.hash(input.password, 10);

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: input.email.toLowerCase(),
        passwordHash,
        fullName: input.fullName,
        phone: input.phone,
        role: Role.FACULTY,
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

export async function updateFaculty(id: string, input: Record<string, unknown>) {
  const existing = await prisma.faculty.findUnique({ where: { id } });
  if (!existing) throw new AppError(404, 'Faculty member not found');

  const { fullName, phone, ...facultyFields } = input;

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

    return tx.faculty.update({
      where: { id },
      data: facultyFields as Prisma.FacultyUpdateInput,
      include: {
        user: { select: { id: true, email: true, fullName: true, phone: true } },
        department: true,
      },
    });
  });
}

export async function deleteFaculty(id: string) {
  const existing = await prisma.faculty.findUnique({ where: { id } });
  if (!existing) throw new AppError(404, 'Faculty member not found');

  await prisma.user.delete({ where: { id: existing.userId } });
  return { deleted: true };
}
