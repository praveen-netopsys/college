"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.invalidateDashboardCache = invalidateDashboardCache;
exports.getAdminDashboard = getAdminDashboard;
exports.getFacultyDashboard = getFacultyDashboard;
exports.getStudentDashboard = getStudentDashboard;
const prisma_1 = require("../../config/prisma");
const client_1 = require("@prisma/client");
const dashboardCache = new Map();
const CACHE_TTL_MS = 30_000;
function invalidateDashboardCache() {
    dashboardCache.clear();
}
async function getAdminDashboard(academicYearId) {
    const cacheKey = `admin:${academicYearId || 'all'}`;
    const cached = dashboardCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
        return cached.data;
    }
    const ayFilter = academicYearId ? { academicYearId } : {};
    const [totalStudents, activeFaculty, totalCourses, totalDepartments, ledgerAgg, feeHeadAgg, departments, transactions, attendanceRecords, upcomingExams, announcements, recentAuditLogs,] = await Promise.all([
        prisma_1.prisma.student.count({ where: { status: 'ACTIVE', ...ayFilter } }),
        prisma_1.prisma.faculty.count({ where: { status: 'ACTIVE' } }),
        prisma_1.prisma.course.count(),
        prisma_1.prisma.department.count(),
        prisma_1.prisma.studentFeeLedger.aggregate({
            _sum: { totalPaid: true, balance: true, totalDue: true },
        }),
        prisma_1.prisma.feeStructure.aggregate({
            _sum: { tuitionFee: true, labFee: true, libraryFee: true, examFee: true, otherFee: true },
        }),
        prisma_1.prisma.department.findMany({
            include: {
                _count: { select: { students: true, faculty: true, courses: true } },
            },
        }),
        prisma_1.prisma.feeTransaction.findMany({
            where: { status: 'SUCCESS' },
            orderBy: { paidAt: 'desc' },
            take: 40,
            include: {
                student: { include: { user: { select: { fullName: true } } } },
            },
        }),
        prisma_1.prisma.attendanceRecord.groupBy({
            by: ['status'],
            _count: { _all: true },
        }),
        prisma_1.prisma.examSchedule.findMany({
            orderBy: { examDate: 'asc' },
            take: 4,
            include: {
                exam: { select: { name: true, semesterNumber: true } },
                course: { select: { code: true, title: true, program: { select: { code: true } } } },
            },
        }),
        prisma_1.prisma.announcement.findMany({
            orderBy: [{ isPinned: 'desc' }, { publishedAt: 'desc' }],
            take: 4,
            include: { publishedBy: { select: { fullName: true } } },
        }),
        prisma_1.prisma.auditLog.findMany({
            orderBy: { createdAt: 'desc' },
            take: 5,
        }),
    ]);
    const totalCollected = Number(ledgerAgg._sum.totalPaid ?? 0);
    const totalPending = Number(ledgerAgg._sum.balance ?? 0);
    const totalDue = Number(ledgerAgg._sum.totalDue ?? 0);
    let totalAtt = 0;
    let presentCount = 0;
    for (const grp of attendanceRecords) {
        totalAtt += grp._count._all;
        if (grp.status === 'PRESENT' || grp.status === 'LATE') {
            presentCount += grp._count._all;
        }
    }
    const attendanceRate = totalAtt > 0 ? Math.round((presentCount / totalAtt) * 1000) / 10 : 0;
    // Monthly collection aggregation
    const monthlyMap = new Map();
    const modeMap = new Map();
    for (const tx of transactions) {
        const d = new Date(tx.paidAt);
        const monthKey = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
        monthlyMap.set(monthKey, (monthlyMap.get(monthKey) ?? 0) + Number(tx.amount));
        modeMap.set(tx.paymentMode, (modeMap.get(tx.paymentMode) ?? 0) + Number(tx.amount));
    }
    const monthlyRevenue = Array.from(monthlyMap.entries())
        .map(([month, amount]) => ({ month, amount }))
        .reverse();
    const paymentModeBreakdown = Array.from(modeMap.entries()).map(([mode, amount]) => ({
        mode,
        amount,
    }));
    const enrollmentByDepartment = departments.map((d) => ({
        department: d.code,
        name: d.name,
        students: d._count.students,
        faculty: d._count.faculty,
        courses: d._count.courses,
    }));
    const tuitionTotal = Number(feeHeadAgg._sum.tuitionFee ?? 0);
    const labLibTotal = Number(feeHeadAgg._sum.labFee ?? 0) + Number(feeHeadAgg._sum.libraryFee ?? 0);
    const examTotal = Number(feeHeadAgg._sum.examFee ?? 0);
    const otherTotal = Number(feeHeadAgg._sum.otherFee ?? 0);
    const feeHeadSum = tuitionTotal + labLibTotal + examTotal + otherTotal || 1;
    const feeHeadBreakdown = [
        {
            name: 'Tuition Fees',
            amount: tuitionTotal,
            percentage: Math.round((tuitionTotal / feeHeadSum) * 1000) / 10,
        },
        {
            name: 'Lab & Library',
            amount: labLibTotal,
            percentage: Math.round((labLibTotal / feeHeadSum) * 1000) / 10,
        },
        {
            name: 'Exam Fees',
            amount: examTotal,
            percentage: Math.round((examTotal / feeHeadSum) * 1000) / 10,
        },
        {
            name: 'Others',
            amount: otherTotal,
            percentage: Math.round((otherTotal / feeHeadSum) * 1000) / 10,
        },
    ];
    const payload = {
        kpis: {
            totalStudents,
            activeFaculty,
            totalCourses,
            totalDepartments,
            totalCollected,
            totalPending,
            collectionRate: totalDue > 0 ? Math.round((totalCollected / totalDue) * 1000) / 10 : 0,
            attendanceRate,
        },
        monthlyRevenue: monthlyRevenue.map((m) => ({
            ...m,
            target: Math.round(m.amount * 1.12),
        })),
        paymentModeBreakdown,
        feeHeadBreakdown,
        enrollmentByDepartment,
        recentTransactions: transactions.slice(0, 6).map((t) => ({
            id: t.id,
            receiptNumber: t.receiptNumber,
            studentName: t.student.user.fullName,
            rollNumber: t.student.rollNumber,
            amount: Number(t.amount),
            paymentMode: t.paymentMode,
            status: t.status,
            paidAt: t.paidAt,
        })),
        upcomingExams,
        announcements,
        recentActivity: recentAuditLogs,
    };
    dashboardCache.set(cacheKey, { data: payload, expiresAt: Date.now() + CACHE_TTL_MS });
    return payload;
}
async function getFacultyDashboard(userId) {
    const faculty = await prisma_1.prisma.faculty.findUnique({
        where: { userId },
        include: { department: true },
    });
    if (!faculty) {
        return { courses: [], sessionsCount: 0, attendanceRate: 0, upcomingExams: [], announcements: [] };
    }
    const [courses, sessions, upcomingExams, announcements] = await Promise.all([
        prisma_1.prisma.course.findMany({
            where: { facultyId: faculty.id },
            include: {
                program: true,
                schedules: true,
                _count: { select: { attendanceSessions: true } },
            },
        }),
        prisma_1.prisma.attendanceSession.findMany({
            where: { facultyId: faculty.id },
            include: { records: true },
            orderBy: { date: 'desc' },
            take: 20,
        }),
        prisma_1.prisma.examSchedule.findMany({
            where: { course: { facultyId: faculty.id } },
            include: { exam: true, course: true },
            orderBy: { examDate: 'asc' },
            take: 5,
        }),
        prisma_1.prisma.announcement.findMany({
            where: {
                OR: [{ targetRole: null }, { targetRole: client_1.Role.FACULTY }],
            },
            orderBy: [{ isPinned: 'desc' }, { publishedAt: 'desc' }],
            take: 5,
        }),
    ]);
    let totalRec = 0;
    let presentRec = 0;
    for (const s of sessions) {
        for (const r of s.records) {
            totalRec++;
            if (r.status === 'PRESENT' || r.status === 'LATE')
                presentRec++;
        }
    }
    return {
        faculty,
        courses,
        sessionsCount: sessions.length,
        attendanceRate: totalRec > 0 ? Math.round((presentRec / totalRec) * 1000) / 10 : 0,
        upcomingExams,
        announcements,
    };
}
async function getStudentDashboard(userId) {
    const student = await prisma_1.prisma.student.findUnique({
        where: { userId },
        include: {
            program: true,
            department: true,
            academicYear: true,
            feeLedgers: { include: { feeStructure: true } },
            attendanceRecords: { include: { session: { include: { course: true } } } },
            examMarks: { include: { examSchedule: { include: { course: true, exam: true } } } },
        },
    });
    if (!student) {
        return { student: null, announcements: [] };
    }
    const announcements = await prisma_1.prisma.announcement.findMany({
        where: {
            OR: [{ targetRole: null }, { targetRole: client_1.Role.STUDENT }],
        },
        orderBy: [{ isPinned: 'desc' }, { publishedAt: 'desc' }],
        take: 5,
    });
    const totalClasses = student.attendanceRecords.length;
    const attended = student.attendanceRecords.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
    return {
        student,
        attendanceSummary: {
            totalClasses,
            attended,
            percentage: totalClasses > 0 ? Math.round((attended / totalClasses) * 1000) / 10 : 0,
        },
        announcements,
    };
}
//# sourceMappingURL=dashboard.service.js.map