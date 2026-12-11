"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listExams = listExams;
exports.createExam = createExam;
exports.createExamSchedule = createExamSchedule;
exports.getScheduleMarks = getScheduleMarks;
exports.saveMarks = saveMarks;
exports.getMyExamResults = getMyExamResults;
exports.updateExam = updateExam;
exports.deleteExam = deleteExam;
exports.deleteExamSchedule = deleteExamSchedule;
const client_1 = require("@prisma/client");
const prisma_1 = require("../../config/prisma");
const error_middleware_1 = require("../../middleware/error.middleware");
function computeGrade(marks, maxMarks, isAbsent) {
    if (isAbsent)
        return 'AB';
    const pct = (marks / maxMarks) * 100;
    if (pct >= 90)
        return 'A+';
    if (pct >= 80)
        return 'A';
    if (pct >= 70)
        return 'B+';
    if (pct >= 60)
        return 'B';
    if (pct >= 50)
        return 'C';
    if (pct >= 40)
        return 'D';
    return 'F';
}
async function listExams(academicYearId) {
    return prisma_1.prisma.exam.findMany({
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
async function createExam(data) {
    return prisma_1.prisma.exam.create({
        data: {
            ...data,
            startDate: new Date(data.startDate),
            endDate: new Date(data.endDate),
            status: data.status ?? client_1.ExamStatus.SCHEDULED,
        },
    });
}
async function createExamSchedule(data) {
    return prisma_1.prisma.examSchedule.create({
        data: {
            ...data,
            examDate: new Date(data.examDate),
        },
        include: { course: true, exam: true },
    });
}
async function getScheduleMarks(examScheduleId) {
    const schedule = await prisma_1.prisma.examSchedule.findUnique({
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
    if (!schedule)
        throw new error_middleware_1.AppError(404, 'Exam schedule not found');
    // Also fetch enrolled students for that course's program & semester
    const students = await prisma_1.prisma.student.findMany({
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
async function saveMarks(examScheduleId, entries, enteredById) {
    const schedule = await prisma_1.prisma.examSchedule.findUnique({ where: { id: examScheduleId } });
    if (!schedule)
        throw new error_middleware_1.AppError(404, 'Exam schedule not found');
    return prisma_1.prisma.$transaction(async (tx) => {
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
async function getMyExamResults(userId) {
    const student = await prisma_1.prisma.student.findUnique({ where: { userId } });
    if (!student)
        return [];
    return prisma_1.prisma.examMark.findMany({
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
async function updateExam(id, data) {
    return prisma_1.prisma.exam.update({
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
async function deleteExam(id) {
    await prisma_1.prisma.exam.delete({ where: { id } });
    return { deleted: true };
}
async function deleteExamSchedule(scheduleId) {
    await prisma_1.prisma.examSchedule.delete({ where: { id: scheduleId } });
    return { deleted: true };
}
//# sourceMappingURL=exams.service.js.map