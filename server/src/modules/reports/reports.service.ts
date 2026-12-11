import { prisma } from '../../config/prisma';

export async function getFeeCollectionReport(academicYearId?: string) {
  const ledgers = await prisma.studentFeeLedger.findMany({
    where: academicYearId ? { feeStructure: { academicYearId } } : undefined,
    include: {
      student: { include: { department: true, program: true } },
      feeStructure: true,
    },
  });

  const byDepartment = new Map<
    string,
    { department: string; totalDue: number; totalPaid: number; balance: number; studentCount: number }
  >();

  for (const l of ledgers) {
    const code = l.student.department.code;
    const entry = byDepartment.get(code) ?? {
      department: code,
      totalDue: 0,
      totalPaid: 0,
      balance: 0,
      studentCount: 0,
    };
    entry.totalDue += Number(l.totalDue);
    entry.totalPaid += Number(l.totalPaid);
    entry.balance += Number(l.balance);
    entry.studentCount++;
    byDepartment.set(code, entry);
  }

  return Array.from(byDepartment.values());
}

export async function getAttendanceReport() {
  const courses = await prisma.course.findMany({
    include: {
      department: { select: { code: true } },
      attendanceSessions: { include: { records: true } },
    },
  });

  return courses.map((c) => {
    let total = 0;
    let present = 0;
    for (const s of c.attendanceSessions) {
      for (const r of s.records) {
        total++;
        if (r.status === 'PRESENT' || r.status === 'LATE') present++;
      }
    }
    return {
      courseCode: c.code,
      courseTitle: c.title,
      department: c.department.code,
      sessionsHeld: c.attendanceSessions.length,
      attendanceRate: total > 0 ? Math.round((present / total) * 1000) / 10 : 0,
    };
  });
}

export async function getExamPerformanceReport() {
  const marks = await prisma.examMark.findMany({
    include: {
      examSchedule: { include: { course: true, exam: true } },
    },
  });

  const gradeDistribution = new Map<string, number>();
  for (const m of marks) {
    gradeDistribution.set(m.grade, (gradeDistribution.get(m.grade) ?? 0) + 1);
  }

  return Array.from(gradeDistribution.entries()).map(([grade, count]) => ({ grade, count }));
}
