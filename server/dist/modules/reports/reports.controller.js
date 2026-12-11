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
exports.getOverview = getOverview;
exports.exportFeeReport = exportFeeReport;
const reportsService = __importStar(require("./reports.service"));
const export_1 = require("../../utils/export");
async function getOverview(req, res, next) {
    try {
        const academicYearId = req.query.academicYearId;
        const [feeByDepartment, attendanceByCourse, gradeDistribution] = await Promise.all([
            reportsService.getFeeCollectionReport(academicYearId),
            reportsService.getAttendanceReport(),
            reportsService.getExamPerformanceReport(),
        ]);
        res.json({
            success: true,
            data: { feeByDepartment, attendanceByCourse, gradeDistribution },
        });
    }
    catch (err) {
        next(err);
    }
}
async function exportFeeReport(req, res, next) {
    try {
        const rows = await reportsService.getFeeCollectionReport(req.query.academicYearId);
        const buffer = await (0, export_1.generateExcelBuffer)('Fee Collection Report', [
            { header: 'Department', key: 'department', width: 16 },
            { header: 'Students', key: 'studentCount', width: 12 },
            { header: 'Total Due', key: 'totalDue', width: 16 },
            { header: 'Total Paid', key: 'totalPaid', width: 16 },
            { header: 'Pending Balance', key: 'balance', width: 16 },
        ], rows);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename="department-fee-report.xlsx"');
        res.send(buffer);
    }
    catch (err) {
        next(err);
    }
}
//# sourceMappingURL=reports.controller.js.map