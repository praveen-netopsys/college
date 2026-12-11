import { ExamType, ExamStatus } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../middleware/error.middleware';

function computeGrade(marks: number, maxMarks: number, isAbsent: boolean): string {
  if (isAbsent) return 'AB';
  const pct = (marks / maxMarks) * 100;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B+';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  if (pct >= 40) return 'D';
  return 'F';
}

export async function listExams(academicYearId?: string) {
  return prisma.exam.findMany({
    where: academicYearId ? { academicYearId } : undefined,
    orderBy: { startDate: 'desc' },
    include: {
      academicYear: { select: { name: true } },
      schedules: {
        include: {
          course: { select: { id: true, code: true, title: true } },
          _count: { select: { marks: true } },
        },
        orderBy: { examDate: 'asc' },
      },
    },
  });
}

export async function createExam(data: {
  name: string;
  examType: ExamType;
  academicYearId: string;
  semesterNumber: number;
  startDate: string;
  endDate: string;
  status?: ExamStatus;
}) {
  return prisma.exam.create({
    data: {
      ...data,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      status: data.status ?? ExamStatus.SCHEDULED,
    },
  });
}

export async function createExamSchedule(data: {
  examId: string;
  courseId: string;
  examDate: string;
  startTime: string;
  endTime: string;
  room: string;
  maxMarks: number;
  passingMarks: number;
}) {
  return prisma.examSchedule.create({
    data: {
      ...data,
      examDate: new Date(data.examDate),
    },
    include: { course: true, exam: true },
  });
}

export async function getScheduleMarks(examScheduleId: string) {
  const schedule = await prisma.examSchedule.findUnique({
    where: { id: examScheduleId },
    include: {
      exam: true,
      course: true,
      marks: {
        include: {
          student: { include: { user: { select: { fullName: true } } } },
        },
      },
    },
  });
  if (!schedule) throw new AppError(404, 'Exam schedule not found');

  // Also fetch enrolled students for that course's program & semester
  const students = await prisma.student.findMany({
    where: {
      programId: schedule.course.programId,
      currentSemester: schedule.course.semesterNumber,
      status: 'ACTIVE',
    },
    include: { user: { select: { fullName: true } } },
    orderBy: { rollNumber: 'asc' },
  });

  return { schedule, students };
}

export async function saveMarks(
  examScheduleId: string,
  entries: { studentId: string; marksObtained: number; isAbsent: boolean; remarks?: string }[],
  enteredById: string
) {
  const schedule = await prisma.examSchedule.findUnique({ where: { id: examScheduleId } });
  if (!schedule) throw new AppError(404, 'Exam schedule not found');

  return prisma.$transaction(async (tx) => {
    const saved = [];
    for (const e of entries) {
      const grade = computeGrade(e.marksObtained, schedule.maxMarks, e.isAbsent);
      const record = await tx.examMark.upsert({
        where: {
          examScheduleId_studentId: { examScheduleId, studentId: e.studentId },
        },
        update: {
          marksObtained: e.isAbsent ? 0 : e.marksObtained,
          isAbsent: e.isAbsent,
          grade,
          remarks: e.remarks,
          enteredById,
        },
        create: {
          examScheduleId,
          studentId: e.studentId,
          marksObtained: e.isAbsent ? 0 : e.marksObtained,
          isAbsent: e.isAbsent,
          grade,
          remarks: e.remarks,
          enteredById,
        },
      });
      saved.push(record);
    }
    return saved;
  });
}

export async function getMyExamResults(userId: string) {
  const student = await prisma.student.findUnique({ where: { userId } });
  if (!student) return [];

  return prisma.examMark.findMany({
    where: { studentId: student.id },
    include: {
      examSchedule: {
        include: {
          exam: true,
          course: true,
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });
}

export async function updateExam(
  id: string,
  data: { name?: string; examType?: ExamType; semesterNumber?: number; status?: ExamStatus; startDate?: string; endDate?: string }
) {
  return prisma.exam.update({
    where: { id },
    data: {
      ...(data.name ? { name: data.name } : {}),
      ...(data.examType ? { examType: data.examType } : {}),
      ...(data.semesterNumber ? { semesterNumber: data.semesterNumber } : {}),
      ...(data.status ? { status: data.status } : {}),
      ...(data.startDate ? { startDate: new Date(data.startDate) } : {}),
      ...(data.endDate ? { endDate: new Date(data.endDate) } : {}),
    },
  });
}

export async function deleteExam(id: string) {
  await prisma.exam.delete({ where: { id } });
  return { deleted: true };
}

export async function deleteExamSchedule(scheduleId: string) {
  await prisma.examSchedule.delete({ where: { id: scheduleId } });
  return { deleted: true };
}
