import { AnnouncementCategory, Role } from '@prisma/client';
import { prisma } from '../../config/prisma';

export async function listAnnouncements(filters: {
  role?: Role;
  category?: AnnouncementCategory;
}) {
  return prisma.announcement.findMany({
    where: {
      ...(filters.category ? { category: filters.category } : {}),
      ...(filters.role && filters.role !== Role.SUPER_ADMIN && filters.role !== Role.ADMIN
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

export async function createAnnouncement(
  data: {
    title: string;
    content: string;
    category: AnnouncementCategory;
    targetRole?: Role | null;
    departmentId?: string | null;
    isPinned?: boolean;
  },
  publishedById: string
) {
  return prisma.announcement.create({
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

export async function updateAnnouncement(
  id: string,
  data: { title?: string; content?: string; category?: AnnouncementCategory; isPinned?: boolean }
) {
  return prisma.announcement.update({
    where: { id },
    data,
    include: {
      department: { select: { code: true, name: true } },
      publishedBy: { select: { fullName: true, role: true } },
    },
  });
}

export async function deleteAnnouncement(id: string) {
  await prisma.announcement.delete({ where: { id } });
  return { deleted: true };
}
