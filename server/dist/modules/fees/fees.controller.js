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
exports.getStructures = getStructures;
exports.createStructure = createStructure;
exports.getLedgers = getLedgers;
exports.getTransactions = getTransactions;
exports.collectPayment = collectPayment;
exports.downloadReceipt = downloadReceipt;
exports.exportLedgers = exportLedgers;
exports.updateStructure = updateStructure;
exports.deleteStructure = deleteStructure;
exports.updateLedger = updateLedger;
const client_1 = require("@prisma/client");
const feesService = __importStar(require("./fees.service"));
const export_1 = require("../../utils/export");
async function getStructures(req, res, next) {
    try {
        const data = await feesService.listFeeStructures(req.query.academicYearId);
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function createStructure(req, res, next) {
    try {
        const data = await feesService.createFeeStructure(req.body);
        res.status(201).json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function getLedgers(req, res, next) {
    try {
        const query = { ...req.query };
        if (req.user?.role === client_1.Role.STUDENT) {
            query.studentUserId = req.user.id;
        }
        const data = await feesService.listLedgers(query);
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function getTransactions(req, res, next) {
    try {
        const query = { ...req.query };
        if (req.user?.role === client_1.Role.STUDENT) {
            query.studentUserId = req.user.id;
        }
        const data = await feesService.listTransactions(query);
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function collectPayment(req, res, next) {
    try {
        const data = await feesService.collectPayment(req.body, req.user.id);
        res.status(201).json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function downloadReceipt(req, res, next) {
    try {
        const { pdfBuffer, receiptNumber } = await feesService.getTransactionReceiptPdf(String(req.params.id));
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${receiptNumber}.pdf"`);
        res.send(pdfBuffer);
    }
    catch (err) {
        next(err);
    }
}
async function exportLedgers(req, res, next) {
    try {
        const { items } = await feesService.listLedgers({
            ...req.query,
            limit: '100',
        });
        const rows = items.map((l) => ({
            rollNumber: l.student.rollNumber,
            studentName: l.student.user.fullName,
            program: l.student.program.code,
            feeHead: l.feeStructure.name,
            totalDue: Number(l.totalDue),
            totalPaid: Number(l.totalPaid),
            balance: Number(l.balance),
            status: l.status,
        }));
        const buffer = await (0, export_1.generateExcelBuffer)('Fee Ledgers', [
            { header: 'Roll No', key: 'rollNumber', width: 15 },
            { header: 'Student Name', key: 'studentName', width: 24 },
            { header: 'Program', key: 'program', width: 14 },
            { header: 'Fee Structure', key: 'feeHead', width: 30 },
            { header: 'Total Due', key: 'totalDue', width: 14 },
            { header: 'Total Paid', key: 'totalPaid', width: 14 },
            { header: 'Balance', key: 'balance', width: 14 },
            { header: 'Status', key: 'status', width: 12 },
        ], rows);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename="fee-ledgers.xlsx"');
        res.send(buffer);
    }
    catch (err) {
        next(err);
    }
}
async function updateStructure(req, res, next) {
    try {
        const data = await feesService.updateFeeStructure(String(req.params.id), req.body);
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function deleteStructure(req, res, next) {
    try {
        const data = await feesService.deleteFeeStructure(String(req.params.id));
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function updateLedger(req, res, next) {
    try {
        const data = await feesService.updateLedgerDiscount(String(req.params.id), Number(req.body.discount ?? 0));
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
//# sourceMappingURL=fees.controller.js.map