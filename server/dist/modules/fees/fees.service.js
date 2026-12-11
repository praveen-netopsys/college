"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listFeeStructures = listFeeStructures;
exports.createFeeStructure = createFeeStructure;
exports.listLedgers = listLedgers;
exports.listTransactions = listTransactions;
exports.collectPayment = collectPayment;
exports.getTransactionReceiptPdf = getTransactionReceiptPdf;
exports.updateFeeStructure = updateFeeStructure;
exports.deleteFeeStructure = deleteFeeStructure;
exports.updateLedgerDiscount = updateLedgerDiscount;
const client_1 = require("@prisma/client");
const prisma_1 = require("../../config/prisma");
const error_middleware_1 = require("../../middleware/error.middleware");
const receipt_1 = require("../../utils/receipt");
const pagination_1 = require("../../utils/pagination");
async function listFeeStructures(academicYearId) {
    return prisma_1.prisma.feeStructure.findMany({
        where: academicYearId ? { academicYearId } : undefined,
        orderBy: [{ semesterNumber: 'asc' }, { createdAt: 'desc' }],
        include: {
            program: { select: { id: true, code: true, name: true } },
            academicYear: { select: { id: true, name: true } },
            _count: { select: { ledgers: true } },
        },
    });
}
async function createFeeStructure(input) {
    const totalAmount = input.tuitionFee + input.labFee + input.libraryFee + input.examFee + input.otherFee;
    return prisma_1.prisma.$transaction(async (tx) => {
        const fs = await tx.feeStructure.create({
            data: {
                ...input,
                totalAmount,
                dueDate: new Date(input.dueDate),
            },
            include: { program: true, academicYear: true },
        });
        // Provision ledgers for matching active students
        const matchingStudents = await tx.student.findMany({
            where: {
                programId: input.programId,
                academicYearId: input.academicYearId,
                currentSemester: input.semesterNumber,
                status: 'ACTIVE',
            },
        });
        for (const s of matchingStudents) {
            await tx.studentFeeLedger.upsert({
                where: { studentId_feeStructureId: { studentId: s.id, feeStructureId: fs.id } },
                update: {},
                create: {
                    studentId: s.id,
                    feeStructureId: fs.id,
                    totalDue: totalAmount,
                    totalPaid: 0,
                    balance: totalAmount,
                    status: client_1.FeeStatus.PENDING,
                },
            });
        }
        return fs;
    });
}
async function listLedgers(query) {
    const { page, limit, skip, search } = (0, pagination_1.getPagination)(query);
    const where = {
        ...(query.status ? { status: query.status } : {}),
        ...(query.programId ? { student: { programId: query.programId } } : {}),
        ...(query.studentUserId ? { student: { userId: query.studentUserId } } : {}),
        ...(search
            ? {
                student: {
                    OR: [
                        { rollNumber: { contains: search, mode: 'insensitive' } },
                        { user: { fullName: { contains: search, mode: 'insensitive' } } },
                    ],
                },
            }
            : {}),
    };
    const [items, total] = await Promise.all([
        prisma_1.prisma.studentFeeLedger.findMany({
            where,
            skip,
            take: limit,
            orderBy: { updatedAt: 'desc' },
            include: {
                student: {
                    include: {
                        user: { select: { fullName: true, email: true } },
                        program: { select: { code: true, name: true } },
                        department: { select: { code: true } },
                    },
                },
                feeStructure: { select: { id: true, name: true, semesterNumber: true, dueDate: true } },
            },
        }),
        prisma_1.prisma.studentFeeLedger.count({ where }),
    ]);
    return (0, pagination_1.paginatedResponse)(items, total, page, limit);
}
async function listTransactions(query) {
    const { page, limit, skip, search } = (0, pagination_1.getPagination)(query);
    const where = {
        ...(query.paymentMode ? { paymentMode: query.paymentMode } : {}),
        ...(query.studentUserId ? { student: { userId: query.studentUserId } } : {}),
        ...(search
            ? {
                OR: [
                    { receiptNumber: { contains: search, mode: 'insensitive' } },
                    { referenceNo: { contains: search, mode: 'insensitive' } },
                    { student: { rollNumber: { contains: search, mode: 'insensitive' } } },
                    { student: { user: { fullName: { contains: search, mode: 'insensitive' } } } },
                ],
            }
            : {}),
    };
    const [items, total] = await Promise.all([
        prisma_1.prisma.feeTransaction.findMany({
            where,
            skip,
            take: limit,
            orderBy: { paidAt: 'desc' },
            include: {
                student: {
                    include: {
                        user: { select: { fullName: true } },
                        program: { select: { code: true } },
                    },
                },
                ledger: { include: { feeStructure: { select: { name: true } } } },
                collectedBy: { select: { fullName: true } },
            },
        }),
        prisma_1.prisma.feeTransaction.count({ where }),
    ]);
    return (0, pagination_1.paginatedResponse)(items, total, page, limit);
}
async function collectPayment(input, collectedById) {
    return prisma_1.prisma.$transaction(async (tx) => {
        const ledger = await tx.studentFeeLedger.findUnique({
            where: { id: input.ledgerId },
        });
        if (!ledger)
            throw new error_middleware_1.AppError(404, 'Fee ledger not found');
        const currentBalance = Number(ledger.balance);
        if (input.amount > currentBalance) {
            throw new error_middleware_1.AppError(400, `Payment amount (${input.amount}) exceeds remaining balance (${currentBalance})`);
        }
        const newPaid = Number(ledger.totalPaid) + input.amount;
        const newBalance = Math.max(0, Number(ledger.totalDue) - Number(ledger.discount) - newPaid);
        const newStatus = newBalance <= 0 ? client_1.FeeStatus.PAID : client_1.FeeStatus.PARTIAL;
        const transaction = await tx.feeTransaction.create({
            data: {
                receiptNumber: (0, receipt_1.generateReceiptNumber)(),
                ledgerId: ledger.id,
                studentId: ledger.studentId,
                amount: input.amount,
                paymentMode: input.paymentMode,
                referenceNo: input.referenceNo,
                remarks: input.remarks,
                collectedById,
            },
            include: {
                student: { include: { user: { select: { fullName: true } } } },
                ledger: { include: { feeStructure: true } },
            },
        });
        await tx.studentFeeLedger.update({
            where: { id: ledger.id },
            data: {
                totalPaid: newPaid,
                balance: newBalance,
                status: newStatus,
            },
        });
        return transaction;
    });
}
async function getTransactionReceiptPdf(transactionId) {
    const tx = await prisma_1.prisma.feeTransaction.findUnique({
        where: { id: transactionId },
        include: {
            student: {
                include: {
                    user: { select: { fullName: true } },
                    program: { select: { name: true } },
                    department: { select: { name: true } },
                },
            },
            ledger: { include: { feeStructure: true } },
            collectedBy: { select: { fullName: true } },
        },
    });
    if (!tx)
        throw new error_middleware_1.AppError(404, 'Transaction not found');
    const pdfBuffer = await (0, receipt_1.generateReceiptPdfBuffer)({
        receiptNumber: tx.receiptNumber,
        paidAt: tx.paidAt,
        studentName: tx.student.user.fullName,
        rollNumber: tx.student.rollNumber,
        programName: tx.student.program.name,
        departmentName: tx.student.department.name,
        feeStructureName: tx.ledger.feeStructure.name,
        amount: Number(tx.amount),
        paymentMode: tx.paymentMode,
        referenceNo: tx.referenceNo,
        remarks: tx.remarks,
        balanceRemaining: Number(tx.ledger.balance),
        collectedBy: tx.collectedBy?.fullName,
    });
    return { pdfBuffer, receiptNumber: tx.receiptNumber };
}
async function updateFeeStructure(id, data) {
    const existing = await prisma_1.prisma.feeStructure.findUnique({ where: { id } });
    if (!existing)
        throw new error_middleware_1.AppError(404, 'Fee structure not found');
    const tuition = data.tuitionFee ?? Number(existing.tuitionFee);
    const lab = data.labFee ?? Number(existing.labFee);
    const lib = data.libraryFee ?? Number(existing.libraryFee);
    const exam = data.examFee ?? Number(existing.examFee);
    const other = data.otherFee ?? Number(existing.otherFee);
    return prisma_1.prisma.feeStructure.update({
        where: { id },
        data: { ...data, totalAmount: tuition + lab + lib + exam + other },
    });
}
async function deleteFeeStructure(id) {
    await prisma_1.prisma.feeStructure.delete({ where: { id } });
    return { deleted: true };
}
async function updateLedgerDiscount(id, discount) {
    const ledger = await prisma_1.prisma.studentFeeLedger.findUnique({ where: { id } });
    if (!ledger)
        throw new error_middleware_1.AppError(404, 'Ledger not found');
    const balance = Math.max(0, Number(ledger.totalDue) - discount - Number(ledger.totalPaid));
    const status = balance <= 0 ? client_1.FeeStatus.PAID : Number(ledger.totalPaid) > 0 ? client_1.FeeStatus.PARTIAL : client_1.FeeStatus.PENDING;
    return prisma_1.prisma.studentFeeLedger.update({
        where: { id },
        data: { discount, balance, status },
    });
}
//# sourceMappingURL=fees.service.js.map