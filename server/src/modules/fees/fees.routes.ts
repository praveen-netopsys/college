import { Router } from 'express';
import { Role } from '@prisma/client';
import * as controller from './fees.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validate.middleware';
import { collectPaymentSchema, createFeeStructureSchema } from './fees.schema';

const router = Router();
router.use(authenticate);

router.get('/structures', controller.getStructures);
router.post(
  '/structures',
  authorize(Role.ADMIN, Role.FINANCE_OFFICER),
  validate(createFeeStructureSchema),
  controller.createStructure
);
router.patch('/structures/:id', authorize(Role.ADMIN, Role.FINANCE_OFFICER), controller.updateStructure);
router.delete('/structures/:id', authorize(Role.ADMIN, Role.FINANCE_OFFICER), controller.deleteStructure);

router.get('/ledgers', authorize(Role.ADMIN, Role.FINANCE_OFFICER, Role.STUDENT), controller.getLedgers);
router.patch('/ledgers/:id', authorize(Role.ADMIN, Role.FINANCE_OFFICER), controller.updateLedger);
router.get('/ledgers/export', authorize(Role.ADMIN, Role.FINANCE_OFFICER), controller.exportLedgers);

router.get('/transactions', authorize(Role.ADMIN, Role.FINANCE_OFFICER, Role.STUDENT), controller.getTransactions);
router.post(
  '/payments',
  authorize(Role.ADMIN, Role.FINANCE_OFFICER),
  validate(collectPaymentSchema),
  controller.collectPayment
);
router.get('/transactions/:id/receipt', controller.downloadReceipt);

export default router;
