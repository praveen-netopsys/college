import { FeeStatus, PaymentMode, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../middleware/error.middleware';
import { generateReceiptNumber, generateReceiptPdfBuffer } from '../../utils/receipt';
import { getPagination, paginatedResponse } from '../../utils/pagination';

export async function listFeeStructures(academicYearId?: string) {
  return prisma.feeStructure.findMany({
    where: academicYearId ? { academicYearId } : undefined,
    orderBy: [{ semesterNumber: 'asc' }, { createdAt: 'desc' }],
    include: {
      program: { select: { id: true, code: true, name: true } },
      academicYear: { select: { id: true, name: true } },
      _count: { select: { ledgers: true } },
    },
  });
}

export async function createFeeStructure(input: {
  name: string;
  programId: string;
  academicYearId: string;
  semesterNumber: number;
  tuitionFee: number;
  labFee: number;
  libraryFee: number;
  examFee: number;
  otherFee: number;
  dueDate: string;
}) {
  const totalAmount =
    input.tuitionFee + input.labFee + input.libraryFee + input.examFee + input.otherFee;

  return prisma.$transaction(async (tx) => {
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
          status: FeeStatus.PENDING,
        },
      });
    }

    return fs;
  });
}

export async function listLedgers(query: {
  page?: string;
  limit?: string;
  search?: string;
  status?: string;
  programId?: string;
  studentUserId?: string;
}) {
  const { page, limit, skip, search } = getPagination(query);

  const where: Prisma.StudentFeeLedgerWhereInput = {
    ...(query.status ? { status: query.status as FeeStatus } : {}),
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
    prisma.studentFeeLedger.findMany({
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
    prisma.studentFeeLedger.count({ where }),
  ]);

  return paginatedResponse(items, total, page, limit);
}

export async function listTransactions(query: {
  page?: string;
  limit?: string;
  search?: string;
  paymentMode?: string;
  studentUserId?: string;
}) {
  const { page, limit, skip, search } = getPagination(query);

  const where: Prisma.FeeTransactionWhereInput = {
    ...(query.paymentMode ? { paymentMode: query.paymentMode as PaymentMode } : {}),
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
    prisma.feeTransaction.findMany({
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
    prisma.feeTransaction.count({ where }),
  ]);

  return paginatedResponse(items, total, page, limit);
}

export async function collectPayment(
  input: {
    ledgerId: string;
    amount: number;
    paymentMode: PaymentMode;
    referenceNo?: string;
    remarks?: string;
  },
  collectedById: string
) {
  return prisma.$transaction(async (tx) => {
    const ledger = await tx.studentFeeLedger.findUnique({
      where: { id: input.ledgerId },
    });
    if (!ledger) throw new AppError(404, 'Fee ledger not found');

    const currentBalance = Number(ledger.balance);
    if (input.amount > currentBalance) {
      throw new AppError(
        400,
        `Payment amount (${input.amount}) exceeds remaining balance (${currentBalance})`
      );
    }

    const newPaid = Number(ledger.totalPaid) + input.amount;
    const newBalance = Math.max(0, Number(ledger.totalDue) - Number(ledger.discount) - newPaid);
    const newStatus = newBalance <= 0 ? FeeStatus.PAID : FeeStatus.PARTIAL;

    const transaction = await tx.feeTransaction.create({
      data: {
        receiptNumber: generateReceiptNumber(),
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

export async function getTransactionReceiptPdf(transactionId: string) {
  const tx = await prisma.feeTransaction.findUnique({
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

  if (!tx) throw new AppError(404, 'Transaction not found');

  const pdfBuffer = await generateReceiptPdfBuffer({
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

export async function updateFeeStructure(
  id: string,
  data: { name?: string; tuitionFee?: number; labFee?: number; libraryFee?: number; examFee?: number; otherFee?: number }
) {
  const existing = await prisma.feeStructure.findUnique({ where: { id } });
  if (!existing) throw new AppError(404, 'Fee structure not found');
  const tuition = data.tuitionFee ?? Number(existing.tuitionFee);
  const lab = data.labFee ?? Number(existing.labFee);
  const lib = data.libraryFee ?? Number(existing.libraryFee);
  const exam = data.examFee ?? Number(existing.examFee);
  const other = data.otherFee ?? Number(existing.otherFee);
  return prisma.feeStructure.update({
    where: { id },
    data: { ...data, totalAmount: tuition + lab + lib + exam + other },
  });
}

export async function deleteFeeStructure(id: string) {
  await prisma.feeStructure.delete({ where: { id } });
  return { deleted: true };
}

export async function updateLedgerDiscount(id: string, discount: number) {
  const ledger = await prisma.studentFeeLedger.findUnique({ where: { id } });
  if (!ledger) throw new AppError(404, 'Ledger not found');
  const balance = Math.max(0, Number(ledger.totalDue) - discount - Number(ledger.totalPaid));
  const status = balance <= 0 ? FeeStatus.PAID : Number(ledger.totalPaid) > 0 ? FeeStatus.PARTIAL : FeeStatus.PENDING;
  return prisma.studentFeeLedger.update({
    where: { id },
    data: { discount, balance, status },
  });
}
