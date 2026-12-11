"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listSessions = listSessions;
exports.getCourseRoster = getCourseRoster;
exports.markAttendance = markAttendance;
exports.getStudentAttendanceSummary = getStudentAttendanceSummary;
const prisma_1 = require("../../config/prisma");
const error_middleware_1 = require("../../middleware/error.middleware");
async function listSessions(filters) {
    return prisma_1.prisma.attendanceSession.findMany({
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
async function getCourseRoster(courseId) {
    const course = await prisma_1.prisma.course.findUnique({ where: { id: courseId } });
    if (!course)
        throw new error_middleware_1.AppError(404, 'Course not found');
    return prisma_1.prisma.student.findMany({
        where: {
            programId: course.programId,
            currentSemester: course.semesterNumber,
            status: 'ACTIVE',
        },
        orderBy: { rollNumber: 'asc' },
        include: { user: { select: { fullName: true } } },
    });
}
async function markAttendance(input, userId) {
    const course = await prisma_1.prisma.course.findUnique({ where: { id: input.courseId } });
    if (!course)
        throw new error_middleware_1.AppError(404, 'Course not found');
    let facultyId = course.facultyId;
    if (!facultyId) {
        const fac = await prisma_1.prisma.faculty.findUnique({ where: { userId } });
        if (fac)
            facultyId = fac.id;
        else {
            const anyFac = await prisma_1.prisma.faculty.findFirst();
            if (!anyFac)
                throw new error_middleware_1.AppError(400, 'No faculty record available to anchor session');
            facultyId = anyFac.id;
        }
    }
    const sessionDate = new Date(input.date);
    sessionDate.setHours(9, 0, 0, 0);
    return prisma_1.prisma.$transaction(async (tx) => {
        const session = await tx.attendanceSession.upsert({
            where: { courseId_date: { courseId: input.courseId, date: sessionDate } },
            update: { topic: input.topic },
            create: {
                courseId: input.courseId,
                facultyId: facultyId,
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
async function getStudentAttendanceSummary(userId) {
    const student = await prisma_1.prisma.student.findUnique({ where: { userId } });
    if (!student)
        return [];
    const records = await prisma_1.prisma.attendanceRecord.findMany({
        where: { studentId: student.id },
        include: { session: { include: { course: true } } },
        orderBy: { session: { date: 'desc' } },
    });
    const byCourse = new Map();
    for (const r of records) {
        const c = r.session.course;
        const entry = byCourse.get(c.id) ?? {
            courseCode: c.code,
            courseTitle: c.title,
            total: 0,
            present: 0,
        };
        entry.total++;
        if (r.status === 'PRESENT' || r.status === 'LATE')
            entry.present++;
        byCourse.set(c.id, entry);
    }
    return Array.from(byCourse.values()).map((e) => ({
        ...e,
        percentage: e.total > 0 ? Math.round((e.present / e.total) * 1000) / 10 : 0,
    }));
}
//# sourceMappingURL=attendance.service.js.map