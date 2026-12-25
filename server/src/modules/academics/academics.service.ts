import { prisma } from '../../config/prisma';

export async function listAcademicYears() {
  return prisma.academicYear.findMany({ orderBy: { startDate: 'desc' } });
}

export async function createAcademicYear(data: {
  name: string;
  startDate: string;
  endDate: string;
  isCurrent?: boolean;
}) {
  return prisma.$transaction(async (tx) => {
    if (data.isCurrent) {
      await tx.academicYear.updateMany({ data: { isCurrent: false } });
    }
    return tx.academicYear.create({
      data: {
        name: data.name,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        isCurrent: Boolean(data.isCurrent),
      },
    });
  });
}

export async function listDepartments() {
  return prisma.department.findMany({
    orderBy: { code: 'asc' },
    include: {
      _count: { select: { programs: true, courses: true, students: true, faculty: true } },
    },
  });
}

export async function createDepartment(data: { code: string; name: string; hodName?: string }) {
  return prisma.department.create({ data });
}

export async function listPrograms(departmentId?: string) {
  return prisma.program.findMany({
    where: departmentId ? { departmentId } : undefined,
    orderBy: { code: 'asc' },
    include: {
      department: { select: { id: true, code: true, name: true } },
      _count: { select: { courses: true, students: true } },
    },
  });
}

export async function createProgram(data: {
  code: string;
  name: string;
  degreeType: string;
  durationYears: number;
  totalSemesters: number;
  departmentId: string;
}) {
  return prisma.program.create({ data });
}

export async function listCourses(filters: {
  departmentId?: string;
  programId?: string;
  facultyId?: string;
}) {
  return prisma.course.findMany({
    where: {
      ...(filters.departmentId ? { departmentId: filters.departmentId } : {}),
      ...(filters.programId ? { programId: filters.programId } : {}),
      ...(filters.facultyId ? { facultyId: filters.facultyId } : {}),
    },
    orderBy: { code: 'asc' },
    include: {
      department: { select: { id: true, code: true, name: true } },
      program: { select: { id: true, code: true, name: true } },
      faculty: { include: { user: { select: { fullName: true } } } },
      schedules: true,
    },
  });
}

export async function createCourse(data: {
  code: string;
  title: string;
  credits: number;
  semesterNumber: number;
  programId: string;
  departmentId: string;
  facultyId?: string;
}) {
  return prisma.course.create({
    data,
    include: {
      department: true,
      program: true,
      faculty: { include: { user: { select: { fullName: true } } } },
    },
  });
}

export async function assignCourseFaculty(courseId: string, facultyId: string | null) {
  return prisma.course.update({
    where: { id: courseId },
    data: { facultyId },
    include: {
      faculty: { include: { user: { select: { fullName: true } } } },
    },
  });
}

export async function updateDepartment(id: string, data: { code?: string; name?: string; hodName?: string }) {
  return prisma.department.update({
    where: { id },
    data: {
      ...(data.code !== undefined ? { code: data.code } : {}),
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.hodName !== undefined ? { hodName: data.hodName || null } : {}),
    },
  });
}

export async function deleteDepartment(id: string) {
  await prisma.department.delete({ where: { id } });
  return { deleted: true };
}

export async function updateProgram(
  id: string,
  data: { code?: string; name?: string; degreeType?: string; durationYears?: number; totalSemesters?: number; departmentId?: string }
) {
  return prisma.program.update({
    where: { id },
    data: {
      ...(data.code !== undefined ? { code: data.code } : {}),
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.degreeType !== undefined ? { degreeType: data.degreeType } : {}),
      ...(data.durationYears !== undefined ? { durationYears: Number(data.durationYears) } : {}),
      ...(data.totalSemesters !== undefined ? { totalSemesters: Number(data.totalSemesters) } : {}),
      ...(data.departmentId ? { departmentId: data.departmentId } : {}),
    },
  });
}

export async function deleteProgram(id: string) {
  await prisma.program.delete({ where: { id } });
  return { deleted: true };
}

export async function updateCourse(
  id: string,
  data: { code?: string; title?: string; credits?: number; semesterNumber?: number; programId?: string; departmentId?: string; facultyId?: string | null }
) {
  return prisma.course.update({
    where: { id },
    data: {
      ...(data.code !== undefined ? { code: data.code } : {}),
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.credits !== undefined ? { credits: Number(data.credits) } : {}),
      ...(data.semesterNumber !== undefined ? { semesterNumber: Number(data.semesterNumber) } : {}),
      ...(data.programId ? { programId: data.programId } : {}),
      ...(data.departmentId ? { departmentId: data.departmentId } : {}),
      ...(data.facultyId !== undefined ? { facultyId: data.facultyId } : {}),
    },
  });
}

export async function deleteCourse(id: string) {
  await prisma.course.delete({ where: { id } });
  return { deleted: true };
}
