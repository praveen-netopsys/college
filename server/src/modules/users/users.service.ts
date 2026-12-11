import bcrypt from 'bcrypt';
import { Role } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../middleware/error.middleware';
import { getPagination, paginatedResponse } from '../../utils/pagination';

export async function listUsers(query: { page?: string; limit?: string; search?: string; role?: string }) {
  const { page, limit, skip, search } = getPagination(query);

  const where = {
    ...(query.role ? { role: query.role as Role } : {}),
    ...(search
      ? {
          OR: [
            { fullName: { contains: search, mode: 'insensitive' as const } },
            { email: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.user.findMany({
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
    prisma.user.count({ where }),
  ]);

  return paginatedResponse(items, total, page, limit);
}

export async function createUser(data: {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  role: Role;
}) {
  const passwordHash = await bcrypt.hash(data.password, 10);
  return prisma.user.create({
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

export async function toggleUserStatus(id: string, isActive: boolean) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new AppError(404, 'User not found');

  return prisma.user.update({
    where: { id },
    data: { isActive },
    select: { id: true, email: true, fullName: true, role: true, isActive: true },
  });
}

export async function updateUserRole(id: string, role: Role) {
  return prisma.user.update({
    where: { id },
    data: { role },
    select: { id: true, email: true, fullName: true, role: true, isActive: true },
  });
}

export async function updateUser(
  id: string,
  data: { fullName?: string; phone?: string; role?: Role; isActive?: boolean }
) {
  return prisma.user.update({
    where: { id },
    data,
    select: { id: true, email: true, fullName: true, phone: true, role: true, isActive: true },
  });
}

export async function deleteUser(id: string) {
  await prisma.user.delete({ where: { id } });
  return { deleted: true };
}
