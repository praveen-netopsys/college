import { AttendanceStatus } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../middleware/error.middleware';

export async function listSessions(filters: {
  courseId?: string;
  facultyId?: string;
  academicYearId?: string;
}) {
  return prisma.attendanceSession.findMany({
    where: {
      ...(filters.courseId ? { courseId: filters.courseId } : {}),
      ...(filters.facultyId ? { facultyId: filters.facultyId } : {}),
      ...(filters.academicYearId ? { academicYearId: filters.academicYearId } : {}),
    },
    orderBy: { date: 'desc' },
    include: {
      course: { select: { id: true, code: true, title: true } },
      faculty: { include: { user: { select: { fullName: true } } } },
      records: {
        include: {
          student: { include: { user: { select: { fullName: true } } } },
        },
      },
    },
  });
}

export async function getCourseRoster(courseId: string) {
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) throw new AppError(404, 'Course not found');

  return prisma.student.findMany({
    where: {
      programId: course.programId,
      currentSemester: course.semesterNumber,
      status: 'ACTIVE',
    },
    orderBy: { rollNumber: 'asc' },
    include: { user: { select: { fullName: true } } },
  });
}

export async function markAttendance(
  input: {
    courseId: string;
    academicYearId: string;
    date: string;
    topic?: string;
    records: { studentId: string; status: AttendanceStatus; remarks?: string }[];
  },
  userId: string
) {
  const course = await prisma.course.findUnique({ where: { id: input.courseId } });
  if (!course) throw new AppError(404, 'Course not found');

  let facultyId = course.facultyId;
  if (!facultyId) {
    const fac = await prisma.faculty.findUnique({ where: { userId } });
    if (fac) facultyId = fac.id;
    else {
      const anyFac = await prisma.faculty.findFirst();
      if (!anyFac) throw new AppError(400, 'No faculty record available to anchor session');
      facultyId = anyFac.id;
    }
  }

  const sessionDate = new Date(input.date);
  sessionDate.setHours(9, 0, 0, 0);

  return prisma.$transaction(async (tx) => {
    const session = await tx.attendanceSession.upsert({
      where: { courseId_date: { courseId: input.courseId, date: sessionDate } },
      update: { topic: input.topic },
      create: {
        courseId: input.courseId,
        facultyId: facultyId!,
        academicYearId: input.academicYearId,
        date: sessionDate,
        topic: input.topic,
      },
    });

    for (const r of input.records) {
      await tx.attendanceRecord.upsert({
        where: { sessionId_studentId: { sessionId: session.id, studentId: r.studentId } },
        update: { status: r.status, remarks: r.remarks },
        create: {
          sessionId: session.id,
          studentId: r.studentId,
          status: r.status,
          remarks: r.remarks,
        },
      });
    }

    return tx.attendanceSession.findUnique({
      where: { id: session.id },
      include: {
        course: true,
        records: { include: { student: { include: { user: { select: { fullName: true } } } } } },
      },
    });
  });
}

export async function getStudentAttendanceSummary(userId: string) {
  const student = await prisma.student.findUnique({ where: { userId } });
  if (!student) return [];

  const records = await prisma.attendanceRecord.findMany({
    where: { studentId: student.id },
    include: { session: { include: { course: true } } },
    orderBy: { session: { date: 'desc' } },
  });

  const byCourse = new Map<
    string,
    { courseCode: string; courseTitle: string; total: number; present: number }
  >();

  for (const r of records) {
    const c = r.session.course;
    const entry = byCourse.get(c.id) ?? {
      courseCode: c.code,
      courseTitle: c.title,
      total: 0,
      present: 0,
    };
    entry.total++;
    if (r.status === 'PRESENT' || r.status === 'LATE') entry.present++;
    byCourse.set(c.id, entry);
  }

  return Array.from(byCourse.values()).map((e) => ({
    ...e,
    percentage: e.total > 0 ? Math.round((e.present / e.total) * 1000) / 10 : 0,
  }));
}
