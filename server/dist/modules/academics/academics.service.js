"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listAcademicYears = listAcademicYears;
exports.createAcademicYear = createAcademicYear;
exports.listDepartments = listDepartments;
exports.createDepartment = createDepartment;
exports.listPrograms = listPrograms;
exports.createProgram = createProgram;
exports.listCourses = listCourses;
exports.createCourse = createCourse;
exports.assignCourseFaculty = assignCourseFaculty;
exports.updateDepartment = updateDepartment;
exports.deleteDepartment = deleteDepartment;
exports.updateProgram = updateProgram;
exports.deleteProgram = deleteProgram;
exports.updateCourse = updateCourse;
exports.deleteCourse = deleteCourse;
const prisma_1 = require("../../config/prisma");
async function listAcademicYears() {
    return prisma_1.prisma.academicYear.findMany({ orderBy: { startDate: 'desc' } });
}
async function createAcademicYear(data) {
    return prisma_1.prisma.$transaction(async (tx) => {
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
async function listDepartments() {
    return prisma_1.prisma.department.findMany({
        orderBy: { code: 'asc' },
        include: {
            _count: { select: { programs: true, courses: true, students: true, faculty: true } },
        },
    });
}
async function createDepartment(data) {
    return prisma_1.prisma.department.create({ data });
}
async function listPrograms(departmentId) {
    return prisma_1.prisma.program.findMany({
        where: departmentId ? { departmentId } : undefined,
        orderBy: { code: 'asc' },
        include: {
            department: { select: { id: true, code: true, name: true } },
            _count: { select: { courses: true, students: true } },
        },
    });
}
async function createProgram(data) {
    return prisma_1.prisma.program.create({ data });
}
async function listCourses(filters) {
    return prisma_1.prisma.course.findMany({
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
async function createCourse(data) {
    return prisma_1.prisma.course.create({
        data,
        include: {
            department: true,
            program: true,
            faculty: { include: { user: { select: { fullName: true } } } },
        },
    });
}
async function assignCourseFaculty(courseId, facultyId) {
    return prisma_1.prisma.course.update({
        where: { id: courseId },
        data: { facultyId },
        include: {
            faculty: { include: { user: { select: { fullName: true } } } },
        },
    });
}
async function updateDepartment(id, data) {
    return prisma_1.prisma.department.update({
        where: { id },
        data: {
            ...(data.code !== undefined ? { code: data.code } : {}),
            ...(data.name !== undefined ? { name: data.name } : {}),
            ...(data.hodName !== undefined ? { hodName: data.hodName || null } : {}),
        },
    });
}
async function deleteDepartment(id) {
    await prisma_1.prisma.department.delete({ where: { id } });
    return { deleted: true };
}
async function updateProgram(id, data) {
    return prisma_1.prisma.program.update({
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
async function deleteProgram(id) {
    await prisma_1.prisma.program.delete({ where: { id } });
    return { deleted: true };
}
async function updateCourse(id, data) {
    return prisma_1.prisma.course.update({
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
async function deleteCourse(id) {
    await prisma_1.prisma.course.delete({ where: { id } });
    return { deleted: true };
}
//# sourceMappingURL=academics.service.js.map