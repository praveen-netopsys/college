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
exports.list = list;
exports.getOne = getOne;
exports.create = create;
exports.update = update;
exports.remove = remove;
exports.exportExcel = exportExcel;
const studentsService = __importStar(require("./students.service"));
const export_1 = require("../../utils/export");
async function list(req, res, next) {
    try {
        const result = await studentsService.listStudents(req.query);
        res.json({ success: true, data: result });
    }
    catch (err) {
        next(err);
    }
}
async function getOne(req, res, next) {
    try {
        const data = await studentsService.getStudentById(String(req.params.id));
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function create(req, res, next) {
    try {
        const data = await studentsService.createStudent(req.body);
        res.status(201).json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function update(req, res, next) {
    try {
        const data = await studentsService.updateStudent(String(req.params.id), req.body);
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function remove(req, res, next) {
    try {
        const data = await studentsService.deleteStudent(String(req.params.id));
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function exportExcel(req, res, next) {
    try {
        const { items } = await studentsService.listStudents({
            ...req.query,
            limit: '100',
        });
        const rows = items.map((s) => ({
            rollNumber: s.rollNumber,
            admissionNumber: s.admissionNumber,
            fullName: s.user.fullName,
            email: s.user.email,
            department: s.department.code,
            program: s.program.code,
            semester: s.currentSemester,
            section: s.section,
            batch: s.batch,
            status: s.status,
        }));
        const buffer = await (0, export_1.generateExcelBuffer)('Students', [
            { header: 'Roll Number', key: 'rollNumber', width: 16 },
            { header: 'Admission No', key: 'admissionNumber', width: 18 },
            { header: 'Full Name', key: 'fullName', width: 24 },
            { header: 'Email', key: 'email', width: 28 },
            { header: 'Department', key: 'department', width: 14 },
            { header: 'Program', key: 'program', width: 16 },
            { header: 'Semester', key: 'semester', width: 12 },
            { header: 'Section', key: 'section', width: 10 },
            { header: 'Batch', key: 'batch', width: 14 },
            { header: 'Status', key: 'status', width: 12 },
        ], rows);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename="students-directory.xlsx"');
        res.send(buffer);
    }
    catch (err) {
        next(err);
    }
}
//# sourceMappingURL=students.controller.js.map