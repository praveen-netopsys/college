import { NextFunction, Request, Response } from 'express';
import { Role } from '@prisma/client';
import * as feesService from './fees.service';
import { generateExcelBuffer } from '../../utils/export';

export async function getStructures(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await feesService.listFeeStructures(req.query.academicYearId as string | undefined);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createStructure(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await feesService.createFeeStructure(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getLedgers(req: Request, res: Response, next: NextFunction) {
  try {
    const query = { ...(req.query as Record<string, string>) };
    if (req.user?.role === Role.STUDENT) {
      query.studentUserId = req.user.id;
    }
    const data = await feesService.listLedgers(query);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getTransactions(req: Request, res: Response, next: NextFunction) {
  try {
    const query = { ...(req.query as Record<string, string>) };
    if (req.user?.role === Role.STUDENT) {
      query.studentUserId = req.user.id;
    }
    const data = await feesService.listTransactions(query);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function collectPayment(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await feesService.collectPayment(req.body, req.user!.id);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function downloadReceipt(req: Request, res: Response, next: NextFunction) {
  try {
    const { pdfBuffer, receiptNumber } = await feesService.getTransactionReceiptPdf(String(req.params.id));
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${receiptNumber}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
}

export async function exportLedgers(req: Request, res: Response, next: NextFunction) {
  try {
    const { items } = await feesService.listLedgers({
      ...(req.query as Record<string, string>),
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

    const buffer = await generateExcelBuffer(
      'Fee Ledgers',
      [
        { header: 'Roll No', key: 'rollNumber', width: 15 },
        { header: 'Student Name', key: 'studentName', width: 24 },
        { header: 'Program', key: 'program', width: 14 },
        { header: 'Fee Structure', key: 'feeHead', width: 30 },
        { header: 'Total Due', key: 'totalDue', width: 14 },
        { header: 'Total Paid', key: 'totalPaid', width: 14 },
        { header: 'Balance', key: 'balance', width: 14 },
        { header: 'Status', key: 'status', width: 12 },
      ],
      rows
    );

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename="fee-ledgers.xlsx"');
    res.send(buffer);
  } catch (err) {
    next(err);
  }
}

export async function updateStructure(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await feesService.updateFeeStructure(String(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function deleteStructure(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await feesService.deleteFeeStructure(String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateLedger(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await feesService.updateLedgerDiscount(
      String(req.params.id),
      Number(req.body.discount ?? 0)
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
