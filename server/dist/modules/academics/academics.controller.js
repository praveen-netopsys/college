"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAcademicYears = getAcademicYears;
exports.createAcademicYear = createAcademicYear;
exports.getDepartments = getDepartments;
exports.createDepartment = createDepartment;
exports.getPrograms = getPrograms;
exports.createProgram = createProgram;
exports.getCourses = getCourses;
exports.createCourse = createCourse;
exports.assignFaculty = assignFaculty;
exports.updateDepartment = updateDepartment;
exports.deleteDepartment = deleteDepartment;
exports.updateProgram = updateProgram;
exports.deleteProgram = deleteProgram;
exports.updateCourse = updateCourse;
exports.deleteCourse = deleteCourse;
const academicsService = __importStar(require("./academics.service"));
async function getAcademicYears(_req, res, next) {
    try {
        const data = await academicsService.listAcademicYears();
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function createAcademicYear(req, res, next) {
    try {
        const data = await academicsService.createAcademicYear(req.body);
        res.status(201).json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function getDepartments(_req, res, next) {
    try {
        const data = await academicsService.listDepartments();
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function createDepartment(req, res, next) {
    try {
        const data = await academicsService.createDepartment(req.body);
        res.status(201).json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function getPrograms(req, res, next) {
    try {
        const data = await academicsService.listPrograms(req.query.departmentId);
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function createProgram(req, res, next) {
    try {
        const data = await academicsService.createProgram(req.body);
        res.status(201).json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function getCourses(req, res, next) {
    try {
        const data = await academicsService.listCourses({
            departmentId: req.query.departmentId,
            programId: req.query.programId,
            facultyId: req.query.facultyId,
        });
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function createCourse(req, res, next) {
    try {
        const data = await academicsService.createCourse(req.body);
        res.status(201).json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function assignFaculty(req, res, next) {
    try {
        const data = await academicsService.assignCourseFaculty(String(req.params.id), req.body.facultyId ?? null);
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function updateDepartment(req, res, next) {
    try {
        const data = await academicsService.updateDepartment(String(req.params.id), req.body);
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function deleteDepartment(req, res, next) {
    try {
        const data = await academicsService.deleteDepartment(String(req.params.id));
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function updateProgram(req, res, next) {
    try {
        const data = await academicsService.updateProgram(String(req.params.id), req.body);
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function deleteProgram(req, res, next) {
    try {
        const data = await academicsService.deleteProgram(String(req.params.id));
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function updateCourse(req, res, next) {
    try {
        const data = await academicsService.updateCourse(String(req.params.id), req.body);
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function deleteCourse(req, res, next) {
    try {
        const data = await academicsService.deleteCourse(String(req.params.id));
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
//# sourceMappingURL=academics.controller.js.map